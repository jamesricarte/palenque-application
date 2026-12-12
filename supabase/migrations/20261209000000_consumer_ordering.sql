alter table public.products
    add column description text check (char_length(description) <= 1000),
    add column allows_portions boolean not null default false,
    alter column stock type numeric(22, 3);

alter table public.cart_items
    add column portion_grams integer not null default 0 check (portion_grams >= 0);

with canonical_carts as (
    select id, max(id) over (partition by user_id) as target_id
    from public.carts
)
update public.cart_items as item
set cart_id = canonical.target_id
from canonical_carts as canonical
where item.cart_id = canonical.id and canonical.id <> canonical.target_id;

with item_groups as (
    select min(id) as retained_id, sum(quantity) as quantity,
           min(added_at) as added_at, max(updated_at) as updated_at
    from public.cart_items
    group by cart_id, product_id
    having count(*) > 1
)
update public.cart_items as item
set quantity = item_groups.quantity,
    added_at = item_groups.added_at,
    updated_at = item_groups.updated_at
from item_groups
where item.id = item_groups.retained_id;

delete from public.cart_items as duplicate
using public.cart_items as retained
where duplicate.cart_id = retained.cart_id
  and duplicate.product_id = retained.product_id
  and duplicate.id > retained.id;

delete from public.carts as duplicate
using public.carts as retained
where duplicate.user_id = retained.user_id and duplicate.id < retained.id;

alter table public.carts add constraint carts_one_per_user unique (user_id);
alter table public.cart_items
    add constraint cart_items_portion_key unique (cart_id, product_id, portion_grams),
    add constraint cart_items_positive_quantity check (quantity > 0);

alter type public.payment_method_enum add value 'cash_on_pickup';

alter table public.orders
    alter column shipping_address_id drop not null,
    add column fulfillment text not null default 'delivery'
        check (fulfillment in ('pickup', 'delivery')),
    add column delivery_fee numeric not null default 0 check (delivery_fee >= 0),
    add column delivery_address_snapshot jsonb,
    add column pickup_market_name text,
    add column vendor_name_snapshot text,
    add column checkout_key uuid;

alter table public.order_items
    add column portion_grams integer not null default 0 check (portion_grams >= 0);

create unique index orders_consumer_checkout_key
    on public.orders (user_id, checkout_key) where checkout_key is not null;

create schema ordering_private;
revoke all on schema ordering_private from public;
grant usage on schema ordering_private to authenticated, service_role;

create function ordering_private.address_snapshot(address public.addresses)
returns jsonb
language sql
immutable
set search_path = ''
as $$
    select jsonb_build_object(
        'street_address', address.street_address,
        'barangay', address.barangay,
        'city', address.city,
        'province', address.province,
        'postal_code', address.postal_code
    );
$$;

update public.orders as existing
set delivery_address_snapshot = ordering_private.address_snapshot(address)
from public.addresses as address
where address.id = existing.shipping_address_id;

with vendor_totals as (
    select order_id, sum(subtotal::numeric) as subtotal
    from public.vendor_orders
    group by order_id
)
update public.orders as existing
set delivery_fee = greatest(0, round(existing.total_amount::numeric - totals.subtotal, 2))
from vendor_totals as totals
where totals.order_id = existing.id;

alter table public.orders
    drop constraint orders_shipping_address_id_fkey,
    add constraint orders_shipping_address_id_fkey
        foreign key (shipping_address_id) references public.addresses(id) on delete set null,
    add constraint orders_fulfillment_address check (
        (fulfillment = 'pickup' and shipping_address_id is null and delivery_address_snapshot is null)
        or (fulfillment = 'delivery' and (shipping_address_id is not null or delivery_address_snapshot is not null))
    );

drop policy "Enable insert for authenticated users only" on public.carts;
drop policy "Enable select for authenticated users only" on public.carts;
drop policy "Enable update for authenticated users only" on public.carts;
drop policy "Enable delete for authenticated users only" on public.cart_items;
drop policy "Enable insert for authenticated users only" on public.cart_items;
drop policy "Enable select for authenticated users only" on public.cart_items;
drop policy "Enable update for authenticated users only" on public.cart_items;

create policy "Consumers can read their own cart" on public.carts
    for select to authenticated using (user_id = (select auth.uid()));
create policy "Consumers can read their own cart items" on public.cart_items
    for select to authenticated using (
        exists (select 1 from public.carts where id = cart_id and user_id = (select auth.uid()))
    );

drop policy "Enable insert for authenticated users only" on public.orders;
drop policy "Enable select for authenticated users only" on public.orders;
drop policy "Enable update for authenticated users only" on public.orders;
drop policy "Enable insert for authenticated users only" on public.vendor_orders;
drop policy "Enable select for authenticated users only" on public.vendor_orders;
drop policy "Enable update for authenticated users only" on public.vendor_orders;
drop policy "Enable insert for authenticated users only" on public.order_items;
drop policy "Enable select for authenticated users only" on public.order_items;

create function ordering_private.is_order_vendor(target_order_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1 from public.vendor_orders as vendor_order
        join public.vendors as vendor on vendor.id = vendor_order.vendor_id
        where vendor_order.order_id = target_order_id and vendor.user_id = (select auth.uid())
    );
$$;

create policy "Buyers and vendors can read their orders" on public.orders
    for select to authenticated using (
        user_id = (select auth.uid()) or ordering_private.is_order_vendor(id)
    );
create policy "Buyers and vendors can read their vendor orders" on public.vendor_orders
    for select to authenticated using (
        exists (select 1 from public.orders where id = order_id and user_id = (select auth.uid()))
        or exists (select 1 from public.vendors where id = vendor_id and user_id = (select auth.uid()))
    );
create policy "Approved vendors can update their order status" on public.vendor_orders
    for update to authenticated
    using (
        exists (
            select 1 from public.vendors
            where id = vendor_id and user_id = (select auth.uid()) and vendor_status = 'approved'
        )
    )
    with check (
        exists (
            select 1 from public.vendors
            where id = vendor_id and user_id = (select auth.uid()) and vendor_status = 'approved'
        )
    );
create policy "Buyers and vendors can read their order items" on public.order_items
    for select to authenticated using (
        exists (select 1 from public.vendor_orders where id = vendor_order_id)
    );

drop policy "Enable delete for authenticated users only" on public.addresses;
drop policy "Enable insert for authenticated users only" on public.addresses;
drop policy "Enable read access for all users" on public.addresses;
drop policy "Enable update for authenticated users only" on public.addresses;

create policy "Account owners can manage their addresses" on public.addresses
    for all to authenticated
    using (
        owner_id = (select auth.uid()) and (
            owner_type = 'user' or exists (
                select 1 from public.vendors where user_id = (select auth.uid()) and vendor_status = 'approved'
            )
        )
    )
    with check (
        owner_id = (select auth.uid()) and (
            owner_type = 'user' or exists (
                select 1 from public.vendors where user_id = (select auth.uid()) and vendor_status = 'approved'
            )
        )
    );

drop policy "Enable delete for authenticated users only" on public.products;
drop policy "Enable insert for authenticated users only" on public.products;
drop policy "Enable update for authenticated users only" on public.products;
drop policy if exists "Enable update for authenticated users only" on public.vendors;

revoke all on public.carts, public.cart_items, public.orders, public.order_items,
    public.vendor_orders, public.addresses, public.products, public.vendors from anon, authenticated;
grant select on public.carts, public.cart_items, public.orders, public.order_items,
    public.vendor_orders to authenticated;
grant select, insert, update, delete on public.addresses to authenticated;
grant update (status) on public.vendor_orders to authenticated;
grant select on public.products, public.vendors to anon, authenticated;
create policy "Guests can read product units" on public.units for select to anon using (true);

create function ordering_private.unit_grams(unit_name text)
returns integer
language sql
immutable
set search_path = ''
as $$
    select case regexp_replace(lower(unit_name), '[[:space:]]', '', 'g')
        when 'kg' then 1000
        when '1kg' then 1000
        when '500g' then 500
        else null
    end;
$$;

create function ordering_private.portion_price(price numeric, portion_grams integer, base_grams integer)
returns numeric
language sql
immutable
set search_path = ''
as $$
    select round(
        case when portion_grams = 0 then price else round(price, 2) * portion_grams / base_grams end,
        2
    );
$$;

create function ordering_private.stock_used(portion_grams integer, base_grams integer, quantity bigint)
returns numeric
language sql
immutable
set search_path = ''
as $$
    select case when portion_grams = 0 then quantity::numeric
        else quantity::numeric * portion_grams / base_grams end;
$$;

create function public.change_consumer_cart(
    shopper_id uuid,
    requested_quantity integer,
    requested_product_id bigint default null,
    requested_grams integer default 0,
    requested_cart_item_id bigint default null
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
    cart_ref bigint;
    item public.cart_items%rowtype;
    product public.products%rowtype;
    base_grams integer;
    portion_price numeric;
    other_stock_used numeric;
    next_quantity bigint;
begin
    perform pg_advisory_xact_lock(hashtextextended(shopper_id::text, 0));

    if requested_quantity is null or requested_quantity < 0 then
        raise exception 'Choose a valid quantity.';
    end if;

    if requested_cart_item_id is not null then
        select line.* into item
        from public.cart_items as line join public.carts as cart on cart.id = line.cart_id
        where line.id = requested_cart_item_id and cart.user_id = shopper_id;

        if not found then
            raise exception 'This item is no longer in your cart.';
        end if;

        if requested_quantity = 0 then
            delete from public.cart_items where id = item.id;
            return jsonb_build_object('cartItemId', item.id);
        end if;

        if requested_quantity <= item.quantity then
            update public.cart_items set quantity = requested_quantity, updated_at = now()
            where id = item.id;
            return jsonb_build_object('cartItemId', item.id);
        end if;

        cart_ref := item.cart_id;
        requested_product_id := item.product_id;
        requested_grams := item.portion_grams;
        next_quantity := requested_quantity;
    else
        if requested_quantity = 0 or requested_product_id is null or requested_grams is null
           or requested_grams < 0 then
            raise exception 'Choose a valid product and quantity.';
        end if;
        if not exists (select 1 from public.users where user_id = shopper_id) then
            raise exception 'Complete your profile before adding products to your cart.';
        end if;

        insert into public.carts (user_id) values (shopper_id) on conflict (user_id) do nothing;
        select id into cart_ref from public.carts where user_id = shopper_id;

        select * into item from public.cart_items
        where cart_id = cart_ref and product_id = requested_product_id and portion_grams = requested_grams;
        next_quantity := coalesce(item.quantity, 0) + requested_quantity;
    end if;

    select * into product from public.products where id = requested_product_id for share;
    if not found or product.status <> 'active'
        or not exists (select 1 from public.vendors where id = product.vendor_id and vendor_status = 'approved') then
        raise exception 'This product is no longer available.';
    end if;

    select ordering_private.unit_grams(name) into base_grams from public.units where id = product.unit;
    if requested_grams > 0 and (not product.allows_portions or base_grams is null) then
        raise exception 'This product is no longer available by portion.';
    end if;
    portion_price := ordering_private.portion_price(product.price::numeric, requested_grams, base_grams);
    if portion_price is null or portion_price <= 0 then
        raise exception 'Choose a larger portion or contact the vendor about the price.';
    end if;

    if base_grams is null and exists (
        select 1 from public.cart_items as line
        where line.cart_id = cart_ref and line.product_id = requested_product_id and line.portion_grams > 0
    ) then
        raise exception 'Remove the unavailable portion from your cart first.';
    end if;

    select coalesce(sum(ordering_private.stock_used(line.portion_grams, base_grams, line.quantity)), 0)
    into other_stock_used
    from public.cart_items as line
    where line.cart_id = cart_ref and line.product_id = requested_product_id and line.id is distinct from item.id;

    if next_quantity > 2147483647
       or other_stock_used + ordering_private.stock_used(requested_grams, base_grams, next_quantity) > product.stock then
        raise exception 'There is not enough stock for this quantity in your cart.';
    end if;

    insert into public.cart_items (cart_id, product_id, quantity, unit_price, portion_grams)
    values (cart_ref, requested_product_id, next_quantity, portion_price, requested_grams)
    on conflict (cart_id, product_id, portion_grams) do update
        set quantity = excluded.quantity, unit_price = excluded.unit_price, updated_at = now()
    returning id into item.id;

    return jsonb_build_object('cartItemId', item.id);
end;
$$;

create function public.quote_consumer_order(
    shopper_id uuid,
    requested_vendor_id bigint,
    requested_fulfillment text,
    direct_product_id bigint default null,
    direct_quantity integer default null,
    direct_grams integer default 0
)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
    vendor_name text;
    market_name text;
    order_lines jsonb;
    product_subtotal numeric;
    fee numeric;
    has_unavailable_items boolean;
    has_invalid_portions boolean;
    has_insufficient_stock boolean;
    quote jsonb;
begin
    if requested_fulfillment is null or requested_fulfillment not in ('pickup', 'delivery') then
        raise exception 'Choose pickup or delivery.';
    end if;

    if direct_product_id is not null and
       (direct_quantity is null or direct_quantity <= 0 or direct_grams is null or direct_grams < 0) then
        raise exception 'Choose a valid product quantity and portion.';
    end if;

    select concat_ws(' ', nullif(profile.first_name, ''), nullif(profile.last_name, '')), market.name
    into vendor_name, market_name
    from public.vendors as vendor
    join public.users as profile on vendor.user_id = profile.user_id
    join public.markets as market on vendor.market_id = market.id
    where vendor.id = requested_vendor_id and vendor.vendor_status = 'approved';

    if not found then
        raise exception 'This vendor is no longer taking orders.';
    end if;

    with requested_lines as (
        select line.id, line.product_id, line.quantity, line.portion_grams
        from public.cart_items as line
        join public.carts as cart on cart.id = line.cart_id
        join public.products as listing on listing.id = line.product_id
        where direct_product_id is null and cart.user_id = shopper_id
          and listing.vendor_id = requested_vendor_id
        union all
        select null::bigint, direct_product_id, direct_quantity, direct_grams
        where direct_product_id is not null
    ),
    line_products as (
        select line.*, product.name, product.image_path, product.stock,
               product.price::numeric as base_price, product.status,
               product.allows_portions, coalesce(unit.name, 'unit') as unit_name,
               ordering_private.unit_grams(unit.name) as base_grams
        from requested_lines as line
        left join public.products as product
            on product.id = line.product_id and product.vendor_id = requested_vendor_id
        left join public.units as unit on unit.id = product.unit
    ),
    priced_lines as (
        select line.*,
               ordering_private.portion_price(base_price, portion_grams, base_grams) as line_price,
               sum(ordering_private.stock_used(portion_grams, base_grams, quantity))
                   over (partition by product_id) as total_stock_used
        from line_products as line
    )
    select
        jsonb_agg(jsonb_build_object(
            'productId', product_id,
            'productName', name,
            'imagePath', image_path,
            'quantity', quantity,
            'portionGrams', portion_grams,
            'unit', unit_name,
            'unitPrice', line_price,
            'basePrice', round(base_price, 2),
            'subtotal', quantity * line_price
        ) order by product_id, portion_grams, id),
        sum(quantity * line_price),
        bool_or(status is distinct from 'active' or quantity > 2147483647),
        bool_or((portion_grams > 0 and (base_grams is null or not allows_portions))
                or line_price is null or line_price <= 0),
        bool_or(total_stock_used > stock)
    into order_lines, product_subtotal, has_unavailable_items, has_invalid_portions, has_insufficient_stock
    from priced_lines;

    if order_lines is null then
        raise exception 'This vendor has no items in your cart.';
    end if;
    if has_unavailable_items then
        raise exception 'An item is no longer available. Review the items before checking out.';
    end if;
    if has_invalid_portions then
        raise exception 'A portion is no longer available. Review the items before checking out.';
    end if;
    if has_insufficient_stock then
        raise exception 'There is not enough stock for these quantities. Review the items before checking out.';
    end if;

    fee := case when requested_fulfillment = 'delivery' then 50 else 0 end;
    quote := jsonb_build_object(
        'vendorId', requested_vendor_id,
        'vendorName', coalesce(nullif(vendor_name, ''), 'Vendor'),
        'marketName', market_name,
        'items', order_lines,
        'subtotal', product_subtotal,
        'deliveryFee', fee,
        'total', product_subtotal + fee
    );

    return quote || jsonb_build_object(
        'quoteKey', encode(sha256(convert_to(
            (quote || jsonb_build_object('fulfillment', requested_fulfillment))::text, 'UTF8'
        )), 'hex')
    );
end;
$$;

create function public.place_consumer_order(
    shopper_id uuid,
    requested_vendor_id bigint,
    requested_fulfillment text,
    requested_address_id bigint,
    requested_checkout_key uuid,
    expected_quote_key text,
    direct_product_id bigint default null,
    direct_quantity integer default null,
    direct_grams integer default 0
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
    prior_order public.orders%rowtype;
    address_data jsonb;
    order_quote jsonb;
    order_ref bigint;
    order_code text;
    vendor_order_ref bigint;
begin
    if requested_checkout_key is null then
        raise exception 'Reopen checkout and try again.';
    end if;

    perform pg_advisory_xact_lock(hashtextextended(shopper_id::text, 0));

    select * into prior_order from public.orders
    where user_id = shopper_id and checkout_key = requested_checkout_key;

    if found then
        return jsonb_build_object(
            'orderId', prior_order.id,
            'orderNumber', prior_order.order_number,
            'vendorName', prior_order.vendor_name_snapshot,
            'marketName', prior_order.pickup_market_name,
            'fulfillment', prior_order.fulfillment,
            'total', prior_order.total_amount
        );
    end if;

    if not exists (select 1 from public.users where user_id = shopper_id) then
        raise exception 'Complete your profile before placing an order.';
    end if;

    if requested_fulfillment = 'delivery' then
        select ordering_private.address_snapshot(address) into address_data
        from public.addresses as address
        where address.id = requested_address_id
          and address.owner_id = shopper_id and address.owner_type = 'user'
          and btrim(address.street_address) <> '' and btrim(address.barangay) <> ''
          and btrim(address.city) <> '' and btrim(address.province) <> ''
        for share;

        if not found then
            raise exception 'Select a saved delivery address to place your order.';
        end if;
    elsif requested_fulfillment = 'pickup' then
        requested_address_id := null;
    end if;

    perform id from public.vendors where id = requested_vendor_id for share;
    perform product.id from public.products as product
    where product.vendor_id = requested_vendor_id and (
        product.id = direct_product_id or (
            direct_product_id is null and exists (
                select 1 from public.cart_items as line
                join public.carts as cart on cart.id = line.cart_id
                where line.product_id = product.id and cart.user_id = shopper_id
            )
        )
    )
    order by product.id for update;

    order_quote := public.quote_consumer_order(
        shopper_id, requested_vendor_id, requested_fulfillment,
        direct_product_id, direct_quantity, direct_grams
    );

    if expected_quote_key is distinct from (order_quote ->> 'quoteKey') then
        raise exception 'Your order details changed. Review your updated order before placing it.';
    end if;

    order_ref := nextval(pg_get_serial_sequence('public.orders', 'id'));
    order_code := 'ORD-' || lpad(order_ref::text, greatest(6, length(order_ref::text)), '0');

    insert into public.orders (
        id, user_id, order_number, status, total_amount, payment_method, payment_status,
        shipping_address_id, fulfillment, delivery_fee, delivery_address_snapshot,
        pickup_market_name, vendor_name_snapshot, checkout_key
    ) values (
        order_ref, shopper_id, order_code, 'pending_payment', (order_quote ->> 'total')::numeric,
        case requested_fulfillment
            when 'pickup' then 'cash_on_pickup'::public.payment_method_enum
            else 'cash_on_delivery'::public.payment_method_enum
        end,
        'pending', requested_address_id, requested_fulfillment, (order_quote ->> 'deliveryFee')::numeric,
        address_data, order_quote ->> 'marketName', order_quote ->> 'vendorName', requested_checkout_key
    );

    insert into public.vendor_orders (order_id, vendor_id, status, subtotal)
    values (order_ref, requested_vendor_id, 'pending', (order_quote ->> 'subtotal')::numeric)
    returning id into vendor_order_ref;

    insert into public.order_items (
        vendor_order_id, product_id, product_name, unit_price, quantity, category, unit, portion_grams
    )
    select vendor_order_ref, line."productId", line."productName", line."unitPrice",
           line.quantity, coalesce(category.name, 'Others'), line.unit, line."portionGrams"
    from jsonb_to_recordset(order_quote -> 'items') as line(
        "productId" bigint, "productName" text, "unitPrice" numeric,
        quantity bigint, unit text, "portionGrams" integer
    )
    join public.products as product on product.id = line."productId"
    left join public.categories as category on category.id = product.category;

    with stock_deductions as (
        select line."productId" as product_id,
               sum(ordering_private.stock_used(
                   line."portionGrams", ordering_private.unit_grams(line.unit), line.quantity
               )) as quantity
        from jsonb_to_recordset(order_quote -> 'items') as line(
            "productId" bigint, quantity bigint, unit text, "portionGrams" integer
        )
        group by line."productId"
    )
    update public.products as product
    set stock = product.stock - deductions.quantity
    from stock_deductions as deductions
    where product.id = deductions.product_id;

    if direct_product_id is null then
        delete from public.cart_items as line
        using public.carts as cart, public.products as product
        where line.cart_id = cart.id and cart.user_id = shopper_id
          and line.product_id = product.id and product.vendor_id = requested_vendor_id;
    end if;

    return jsonb_build_object(
        'orderId', order_ref,
        'orderNumber', order_code,
        'vendorName', order_quote ->> 'vendorName',
        'marketName', order_quote ->> 'marketName',
        'fulfillment', requested_fulfillment,
        'total', (order_quote ->> 'total')::numeric
    );
end;
$$;

revoke all on all functions in schema ordering_private from public, anon, authenticated;
grant execute on all functions in schema ordering_private to service_role;
grant execute on function ordering_private.is_order_vendor(bigint) to authenticated;

revoke all on function public.change_consumer_cart(uuid, integer, bigint, integer, bigint),
    public.quote_consumer_order(uuid, bigint, text, bigint, integer, integer),
    public.place_consumer_order(uuid, bigint, text, bigint, uuid, text, bigint, integer, integer)
    from public, anon, authenticated;

grant execute on function public.change_consumer_cart(uuid, integer, bigint, integer, bigint),
    public.quote_consumer_order(uuid, bigint, text, bigint, integer, integer),
    public.place_consumer_order(uuid, bigint, text, bigint, uuid, text, bigint, integer, integer)
    to service_role;
