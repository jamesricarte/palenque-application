\set ON_ERROR_STOP on

begin;

do $$
declare
    buyer_id uuid := gen_random_uuid();
    other_buyer_id uuid := gen_random_uuid();
    vendor_user_id uuid := gen_random_uuid();
    other_vendor_user_id uuid := gen_random_uuid();
    market_ref bigint;
    vendor_ref bigint;
    other_vendor_ref bigint;
    portion_product bigint;
    whole_product bigint;
    other_product bigint;
    category_ref integer;
    category_label text;
    weighted_unit integer;
    whole_unit integer;
    address_type_ref bigint;
    address_ref bigint;
    other_address_ref bigint;
    checkout_ref uuid := gen_random_uuid();
    delivery_checkout_ref uuid := gen_random_uuid();
    quarter_line bigint;
    quote jsonb;
    placed jsonb;
    delivered jsonb;
    retry jsonb;
    affected bigint;
begin
    insert into auth.users (id, aud, role, raw_app_meta_data, raw_user_meta_data)
    select id, 'authenticated', 'authenticated', '{}', '{}'
    from unnest(array[buyer_id, other_buyer_id, vendor_user_id, other_vendor_user_id]) as accounts(id);

    insert into public.users (user_id, phone, first_name, last_name)
    values
        (buyer_id, '+639990008901', 'Portion', 'Buyer'),
        (other_buyer_id, '+639990008902', 'Other', 'Buyer'),
        (vendor_user_id, '+639990008903', 'Test', 'Vendor'),
        (other_vendor_user_id, '+639990008904', 'Other', 'Vendor');

    insert into public.user_roles (user_id, role_id)
    select account.user_id, role.id
    from (values
        (buyer_id, 'consumer'),
        (other_buyer_id, 'consumer'),
        (vendor_user_id, 'vendor'),
        (other_vendor_user_id, 'vendor')
    ) as account(user_id, role_name)
    join public.roles as role on role.name = account.role_name;

    insert into public.markets (name, coordinates, status)
    values ('Portion Test Market', '{}', 'open') returning id into market_ref;

    insert into public.vendors (user_id, market_id, vendor_status)
    values (vendor_user_id, market_ref, 'approved') returning id into vendor_ref;

    insert into public.vendors (user_id, market_id, vendor_status)
    values (other_vendor_user_id, market_ref, 'approved') returning id into other_vendor_ref;

    select id into strict weighted_unit from public.units where name = '1kg';
    select id into strict whole_unit from public.units where name = '1pc';
    select id, name into strict category_ref, category_label
    from public.categories order by id limit 1;
    select min(id) into address_type_ref from public.address_types where applicable_to in ('user', 'both');

    insert into public.products (vendor_id, name, unit, category, price, stock, allows_portions)
    values (vendor_ref, 'Portion fish', weighted_unit, category_ref, 100, 2, true)
    returning id into portion_product;

    insert into public.products (vendor_id, name, unit, category, price, stock)
    values (vendor_ref, 'Whole fish', whole_unit, category_ref, 10, 1)
    returning id into whole_product;

    insert into public.products (vendor_id, name, unit, category, price, stock)
    values (other_vendor_ref, 'Other fish', whole_unit, category_ref, 30, 2)
    returning id into other_product;

    insert into public.addresses (
        owner_type, owner_id, address_type_id, street_address, barangay, city, province, coordinates
    ) values ('user', buyer_id, address_type_ref, '12 Market Lane', 'Test', 'Test City', 'Test Province', '{}')
    returning id into address_ref;

    insert into public.addresses (
        owner_type, owner_id, address_type_id, street_address, barangay, city, province, coordinates
    ) values ('user', other_buyer_id, address_type_ref, '29 Market Lane', 'Test', 'Test City', 'Test Province', '{}')
    returning id into other_address_ref;

    set local role service_role;

    quarter_line := (public.change_consumer_cart(buyer_id, 1, portion_product, 250) ->> 'cartItemId')::bigint;
    if (public.change_consumer_cart(buyer_id, 1, portion_product, 250) ->> 'cartItemId')::bigint <> quarter_line then
        raise exception 'Identical portions should merge into a single cart line';
    end if;

    perform public.change_consumer_cart(buyer_id, 1, portion_product, 1000);
    perform public.change_consumer_cart(buyer_id, 1, whole_product);
    perform public.change_consumer_cart(buyer_id, 1, other_product);

    begin
        perform public.change_consumer_cart(buyer_id, 1, portion_product, 600);
        raise check_violation using message = 'Mixed portions must share stock';
    exception when raise_exception then
        null;
    end;

    begin
        perform public.change_consumer_cart(buyer_id, 1, whole_product, 250);
        raise check_violation using message = 'Whole products cannot be split';
    exception when raise_exception then
        null;
    end;

    begin
        perform public.change_consumer_cart(other_buyer_id, 0, requested_cart_item_id => quarter_line);
        raise check_violation using message = 'A buyer cannot remove someone else''s cart item';
    exception when raise_exception then
        null;
    end;

    quote := public.quote_consumer_order(buyer_id, vendor_ref, 'pickup');
    if (quote ->> 'subtotal')::numeric <> 160 or (quote ->> 'total')::numeric <> 160
       or not (quote -> 'items' @> '[{"portionGrams":250,"unitPrice":25,"quantity":2}]') then
        raise exception 'Unexpected pickup quote %', quote;
    end if;

    update public.products set price = 120 where id = portion_product;
    begin
        perform public.place_consumer_order(
            buyer_id, vendor_ref, 'pickup', null, checkout_ref, quote ->> 'quoteKey'
        );
        raise check_violation using message = 'Checkout must reject a stale price';
    exception when raise_exception then
        null;
    end;

    if (select stock from public.products where id = portion_product) <> 2
        or exists (select 1 from public.orders where user_id = buyer_id) then
        raise exception 'A failed checkout changed inventory or created an order';
    end if;

    update public.products set price = 100 where id = portion_product;
    placed := public.place_consumer_order(
        buyer_id, vendor_ref, 'pickup', null, checkout_ref, quote ->> 'quoteKey',
        null, null, 0, (now() at time zone 'Asia/Manila')::date, '09:00-12:00'
    );
    retry := public.place_consumer_order(
        buyer_id, vendor_ref, 'pickup', null, checkout_ref, quote ->> 'quoteKey',
        null, null, 0, (now() at time zone 'Asia/Manila')::date, '09:00-12:00'
    );
    if not exists (
        select 1 from public.orders where id = (placed ->> 'orderId')::bigint
        and pickup_date = (now() at time zone 'Asia/Manila')::date
        and pickup_window = '09:00-12:00'
    ) then
        raise exception 'Pickup schedule must be saved with the order';
    end if;

    if placed is distinct from retry
        or (select stock from public.products where id = portion_product) <> 0.5
        or (select stock from public.products where id = whole_product) <> 0
        or (select count(*) from public.orders where user_id = buyer_id) <> 1
        or (select count(*) from public.cart_items line join public.carts cart on cart.id = line.cart_id
            where cart.user_id = buyer_id and line.product_id = other_product) <> 1
        or not exists (
            select 1 from public.orders
            where id = (placed ->> 'orderId')::bigint and shipping_address_id is null
              and fulfillment = 'pickup' and payment_method = 'cash_on_pickup'
        )
        or not exists (
            select 1 from public.order_items as line join public.vendor_orders as vendor_order
                on vendor_order.id = line.vendor_order_id
            where vendor_order.order_id = (placed ->> 'orderId')::bigint
              and line.portion_grams = 250 and line.unit_price = 25
        ) then
        raise exception 'Pickup did not preserve an idempotent, single-vendor order and its portions';
    end if;

    quote := public.quote_consumer_order(buyer_id, other_vendor_ref, 'delivery', other_product, 1);
    if (quote ->> 'total')::numeric <> 80 then
        raise exception 'Unexpected delivery quote %', quote;
    end if;

    begin
        perform public.place_consumer_order(
            buyer_id, other_vendor_ref, 'delivery', null, delivery_checkout_ref,
            quote ->> 'quoteKey', other_product, 1
        );
        raise check_violation using message = 'Delivery must require an address';
    exception when raise_exception then
        null;
    end;

    begin
        perform public.place_consumer_order(
            buyer_id, other_vendor_ref, 'delivery', other_address_ref, delivery_checkout_ref,
            quote ->> 'quoteKey', other_product, 1
        );
        raise check_violation using message = 'Delivery must require an owned address';
    exception when raise_exception then
        null;
    end;

    delivered := public.place_consumer_order(
        buyer_id, other_vendor_ref, 'delivery', address_ref, delivery_checkout_ref,
        quote ->> 'quoteKey', other_product, 1
    );

    if (select count(*) from public.cart_items line join public.carts cart on cart.id = line.cart_id
        where cart.user_id = buyer_id and line.product_id = other_product) <> 1 then
        raise exception 'Buy Now must leave the cart unchanged';
    end if;

    delete from public.addresses where id = address_ref;
    if not exists (
        select 1 from public.orders where id = (delivered ->> 'orderId')::bigint
          and shipping_address_id is null and delivery_fee = 50
          and delivery_address_snapshot ->> 'street_address' = '12 Market Lane'
    ) then
        raise exception 'Deleting an address must preserve the receipt';
    end if;

    update public.orders set status = 'completed' where id = (placed ->> 'orderId')::bigint;

    reset role;
    perform set_config('request.jwt.claim.sub', other_buyer_id::text, true);
    set local role authenticated;

    if exists (select 1 from public.orders where user_id = buyer_id)
       or exists (select 1 from public.carts where user_id = buyer_id)
       or exists (select 1 from public.order_items where product_id = portion_product)
       or not exists (select 1 from public.addresses where id = other_address_ref)
       or has_function_privilege('authenticated', 'public.change_consumer_cart(uuid,integer,bigint,integer,bigint)', 'execute')
       or has_table_privilege('authenticated', 'public.products', 'update')
       or has_table_privilege('authenticated', 'public.vendors', 'update') then
        raise exception 'Consumer write or ownership isolation failed';
    end if;

    if not exists (
        select 1 from public.get_top_products_by_category(category_label, 1000)
        where id = portion_product and total_quantity = 3
    ) or not exists (
        select 1 from public.get_top_products_by_market(market_ref)
        where id = portion_product and total_quantity = 3
    ) or not exists (
        select 1 from public.get_top_vendors_by_category(category_label, 1000)
        where vendor_id = vendor_ref and total_quantity = 3
    ) or not exists (
        select 1 from public.get_top_vendors_by_market(market_ref)
        where vendor_id = vendor_ref and total_quantity = 3
    ) then
        raise exception 'Marketplace ratings must retain aggregate sales without exposing private orders';
    end if;

    reset role;
    perform set_config('request.jwt.claim.sub', vendor_user_id::text, true);
    set local role authenticated;

    if not exists (select 1 from public.orders where id = (placed ->> 'orderId')::bigint)
       or exists (select 1 from public.orders where id = (delivered ->> 'orderId')::bigint)
       or exists (select 1 from public.addresses where id = other_address_ref) then
        raise exception 'Vendor orders must be isolated by vendor ownership';
    end if;

    update public.vendor_orders set status = 'confirmed' where order_id = (placed ->> 'orderId')::bigint;
    get diagnostics affected = row_count;
    if affected <> 1 then
        raise exception 'Vendor cannot confirm its own order';
    end if;

    update public.vendor_orders set status = 'preparing' where order_id = (placed ->> 'orderId')::bigint;
    get diagnostics affected = row_count;
    if affected <> 1 then
        raise exception 'Vendor cannot mark its own order as preparing';
    end if;

    update public.vendor_orders set status = 'ready' where order_id = (placed ->> 'orderId')::bigint;
    get diagnostics affected = row_count;
    if affected <> 1 then
        raise exception 'Vendor cannot mark its own order as ready';
    end if;

    begin
        update public.vendor_orders set status = 'completed' where order_id = (placed ->> 'orderId')::bigint;
        raise exception 'Pickup completion must use the trusted workflow';
    exception when check_violation then
        null;
    end;

    reset role;
end;
$$;

rollback;
