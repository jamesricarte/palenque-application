create function public.get_home_popular_products(
    consumer_latitude double precision default null,
    consumer_longitude double precision default null,
    page_cursor text default null,
    result_limit integer default 13
)
returns table (
    id bigint,
    name text,
    price double precision,
    unit text,
    image_path text,
    vendor_first_name text,
    vendor_last_name text,
    vendor_profile_image_path text,
    cursor text
)
language sql
stable
security definer
set search_path = ''
as $$
    with request as (
        select page_cursor::bigint as anchor_id,
               consumer_latitude between -90 and 90
                   and consumer_longitude between -180 and 180 as has_coordinates
    ), market_coordinates as (
        select market.id,
               case when json_typeof(market.coordinates -> 'latitude') = 'number'
                    then (market.coordinates ->> 'latitude')::numeric end as latitude,
               case when json_typeof(market.coordinates -> 'longitude') = 'number'
                    then (market.coordinates ->> 'longitude')::numeric end as longitude
        from public.markets as market
    ), market_proximity as (
        select market.id,
               case when request.has_coordinates
                         and market.latitude between -90 and 90
                         and market.longitude between -180 and 180
                    then -(
                        power(sin(radians((market.latitude::double precision - consumer_latitude) / 2)), 2)
                        + cos(radians(consumer_latitude)) * cos(radians(market.latitude::double precision))
                          * power(sin(radians((market.longitude::double precision - consumer_longitude) / 2)), 2)
                    )
                    else '-Infinity'::double precision end as proximity
        from market_coordinates as market
        cross join request
    ), eligible_listings as (
        select product.id, product.name, product.price, product.image_path, product.created_at,
               product.status = 'active' and vendor.vendor_status = 'approved'
                   and product.stock > 0 as available,
               unit.name as unit, vendor.id as vendor_id,
               profile.first_name, profile.last_name, profile.profile_image_path, market.proximity
        from public.products as product
        join public.vendors as vendor on vendor.id = product.vendor_id
        join public.users as profile on profile.user_id = vendor.user_id
        join public.units as unit on unit.id = product.unit
        join market_proximity as market on market.id = vendor.market_id
        cross join request
        where (product.status = 'active' and vendor.vendor_status = 'approved' and product.stock > 0)
           or product.id = request.anchor_id
    ), sales as (
        select item.product_id,
               sum(coalesce(
                   ordering_private.stock_used(
                       item.portion_grams, ordering_private.unit_grams(item.unit), item.quantity
                   ), item.quantity::numeric
               )) as bought_units,
               count(distinct purchase.id) as purchase_count
        from public.order_items as item
        join eligible_listings as listing on listing.id = item.product_id
        join public.vendor_orders as vendor_order
            on vendor_order.id = item.vendor_order_id and vendor_order.vendor_id = listing.vendor_id
        join public.orders as purchase on purchase.id = vendor_order.order_id
        where item.quantity > 0
          and vendor_order.status = 'completed'
          and (
              (purchase.status = 'completed' and purchase.payment_status in ('paid', 'pending'))
              or (purchase.status = 'paid' and purchase.payment_status = 'paid')
              or (purchase.status = 'pending_payment' and purchase.payment_status = 'pending'
                  and purchase.payment_method in ('cash_on_pickup', 'cash_on_delivery'))
          )
        group by item.product_id
    ), ranked as (
        select listing.*,
               coalesce(sales.bought_units, 0) as bought_units,
               coalesce(sales.purchase_count, 0) as purchase_count
        from eligible_listings as listing
        left join sales on sales.product_id = listing.id
    )
    select listing.id, listing.name, listing.price, listing.unit, listing.image_path,
           listing.first_name, listing.last_name, listing.profile_image_path, listing.id::text
    from ranked as listing
    left join ranked as anchor on anchor.id = page_cursor::bigint
    where listing.available
      and (page_cursor is null or (
          listing.bought_units, listing.purchase_count, listing.proximity, listing.created_at, listing.id
      ) < (
          anchor.bought_units, anchor.purchase_count, anchor.proximity, anchor.created_at, anchor.id
      ))
    order by listing.bought_units desc, listing.purchase_count desc, listing.proximity desc,
             listing.created_at desc, listing.id desc
    limit greatest(1, least(coalesce(result_limit, 13), 51));
$$;

revoke all on function public.get_home_popular_products(double precision, double precision, text, integer)
    from public;
grant execute on function public.get_home_popular_products(double precision, double precision, text, integer)
    to anon, authenticated, service_role;
