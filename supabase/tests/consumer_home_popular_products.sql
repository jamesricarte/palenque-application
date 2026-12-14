\set ON_ERROR_STOP on

begin;

do $$
declare
    buyer_id uuid := gen_random_uuid();
    nearby_vendor_user_id uuid := gen_random_uuid();
    distant_vendor_user_id uuid := gen_random_uuid();
    unlocated_vendor_user_id uuid := gen_random_uuid();
    unapproved_vendor_user_id uuid := gen_random_uuid();
    nearby_market_id bigint;
    distant_market_id bigint;
    unlocated_market_id bigint;
    nearby_vendor_id bigint;
    distant_vendor_id bigint;
    unlocated_vendor_id bigint;
    unapproved_vendor_id bigint;
    category_id integer;
    kilogram_unit_id integer;
    half_kilogram_unit_id integer;
    highest_sales_id constant bigint := -20261214001;
    repeat_sales_id constant bigint := -20261214002;
    single_sale_id constant bigint := -20261214003;
    nearby_latest_id constant bigint := -20261214004;
    nearby_tied_id constant bigint := -20261214005;
    nearby_older_id constant bigint := -20261214006;
    distant_latest_id constant bigint := -20261214007;
    unknown_location_id constant bigint := -20261214008;
    unavailable_id constant bigint := -20261214009;
    disabled_id constant bigint := -20261214010;
    unapproved_id constant bigint := -20261214011;
    expected_ids bigint[] := array[
        highest_sales_id, repeat_sales_id, single_sale_id, nearby_latest_id,
        nearby_tied_id, nearby_older_id, distant_latest_id, unknown_location_id
    ];
    ids_without_location bigint[] := array[
        highest_sales_id, repeat_sales_id, single_sale_id, unknown_location_id,
        distant_latest_id, nearby_latest_id, nearby_tied_id, nearby_older_id
    ];
    received_ids bigint[];
    page_ids bigint[];
    complete_page_ids bigint[];
    next_cursor text;
begin
    insert into auth.users (id, aud, role, raw_app_meta_data, raw_user_meta_data)
    select account_id, 'authenticated', 'authenticated', '{}', '{}'
    from unnest(array[
        buyer_id, nearby_vendor_user_id, distant_vendor_user_id,
        unlocated_vendor_user_id, unapproved_vendor_user_id
    ]) as accounts(account_id);

    insert into public.users (user_id, phone, first_name, last_name)
    values (buyer_id, '+639990008961', 'Test', 'Buyer'),
           (nearby_vendor_user_id, '+639990008962', 'Nearby', 'Vendor'),
           (distant_vendor_user_id, '+639990008963', 'Distant', 'Vendor'),
           (unlocated_vendor_user_id, '+639990008964', 'Unknown', 'Vendor'),
           (unapproved_vendor_user_id, '+639990008965', 'Pending', 'Vendor');

    insert into public.markets (name, coordinates, status)
    values ('Nearby Test Market', '{"latitude":35,"longitude":140}', 'open')
    returning id into nearby_market_id;
    insert into public.markets (name, coordinates, status)
    values ('Distant Test Market', '{"latitude":32,"longitude":120}', 'open')
    returning id into distant_market_id;
    insert into public.markets (name, coordinates, status)
    values ('Unmapped Test Market', '{"latitude":"invalid","longitude":141}', 'open')
    returning id into unlocated_market_id;

    insert into public.vendors (user_id, market_id, vendor_status)
    values (nearby_vendor_user_id, nearby_market_id, 'approved') returning id into nearby_vendor_id;
    insert into public.vendors (user_id, market_id, vendor_status)
    values (distant_vendor_user_id, distant_market_id, 'approved') returning id into distant_vendor_id;
    insert into public.vendors (user_id, market_id, vendor_status)
    values (unlocated_vendor_user_id, unlocated_market_id, 'approved') returning id into unlocated_vendor_id;
    insert into public.vendors (user_id, market_id, vendor_status)
    values (unapproved_vendor_user_id, nearby_market_id, 'pending') returning id into unapproved_vendor_id;

    select id into strict kilogram_unit_id from public.units where name = '1kg';
    select id into strict half_kilogram_unit_id
    from public.units where replace(name, ' ', '') = '500g';
    select id into strict category_id from public.categories order by id limit 1;

    insert into public.products (id, vendor_id, name, unit, category, price, stock, status, created_at)
    values (highest_sales_id, distant_vendor_id, 'Highest sales', kilogram_unit_id, category_id, 10, 5, 'active', '2090-01-01'),
           (repeat_sales_id, distant_vendor_id, 'Repeat sales', kilogram_unit_id, category_id, 10, 5, 'active', '2090-01-01'),
           (single_sale_id, nearby_vendor_id, 'Single sale', half_kilogram_unit_id, category_id, 10, 5, 'active', '2090-01-02'),
           (nearby_latest_id, nearby_vendor_id, 'Nearby latest', kilogram_unit_id, category_id, 10, 5, 'active', '2090-02-20'),
           (nearby_tied_id, nearby_vendor_id, 'Nearby tie', kilogram_unit_id, category_id, 10, 5, 'active', '2090-02-20'),
           (nearby_older_id, nearby_vendor_id, 'Nearby older', kilogram_unit_id, category_id, 10, 5, 'active', '2090-02-19'),
           (distant_latest_id, distant_vendor_id, 'Distant newer', kilogram_unit_id, category_id, 10, 5, 'active', '2090-03-01'),
           (unknown_location_id, unlocated_vendor_id, 'Unknown location', kilogram_unit_id, category_id, 10, 5, 'active', '2090-05-01'),
           (unavailable_id, nearby_vendor_id, 'Out of stock', kilogram_unit_id, category_id, 10, 0, 'active', '2090-05-01'),
           (disabled_id, nearby_vendor_id, 'Disabled', kilogram_unit_id, category_id, 10, 5, 'disabled', '2090-05-01'),
           (unapproved_id, unapproved_vendor_id, 'Unapproved vendor', kilogram_unit_id, category_id, 10, 5, 'active', '2090-05-01');

    with examples(order_key, status, payment_status, payment_method, vendor_id, vendor_status) as (
        values ('cash', 'pending_payment'::public.orders_status_enum, 'pending'::public.payment_status_enum,
                'cash_on_pickup'::public.payment_method_enum, distant_vendor_id, 'completed'::public.vendor_orders_status_enum),
               ('settled', 'completed', 'paid', 'cash_on_pickup', distant_vendor_id, 'completed'),
               ('paid', 'paid', 'paid', 'e_payment', nearby_vendor_id, 'completed'),
               ('refunded', 'completed', 'refunded', 'e_payment', distant_vendor_id, 'completed'),
               ('cancelled', 'cancelled', 'paid', 'e_payment', distant_vendor_id, 'completed'),
               ('unpaid', 'pending_payment', 'pending', 'e_payment', distant_vendor_id, 'completed'),
               ('failed', 'completed', 'failed', 'e_payment', distant_vendor_id, 'completed'),
               ('pending', 'completed', 'paid', 'e_payment', distant_vendor_id, 'pending')
    ), saved_orders as (
        insert into public.orders (user_id, order_number, status, total_amount, payment_method, payment_status, fulfillment)
        select buyer_id, buyer_id::text || order_key, status, 10, payment_method, payment_status, 'pickup'
        from examples
        returning id, order_number
    ), saved_vendor_orders as (
        insert into public.vendor_orders (order_id, vendor_id, status, subtotal)
        select purchase.id, examples.vendor_id, examples.vendor_status, 10
        from saved_orders as purchase
        join examples on purchase.order_number = buyer_id::text || examples.order_key
        returning id, order_id
    ), sales(order_key, product_id, quantity, unit, portion_grams) as (
        values ('cash', highest_sales_id, 4, '1kg', 250),
               ('cash', highest_sales_id, 2, '1kg', 0),
               ('cash', repeat_sales_id, 1, '1kg', 0),
               ('settled', repeat_sales_id, 1, '1kg', 0),
               ('paid', single_sale_id, 2, '500g', 250),
               ('paid', single_sale_id, 2, '500g', 250),
               ('refunded', distant_latest_id, 5000, '1kg', 0),
               ('cancelled', distant_latest_id, 5000, '1kg', 0),
               ('unpaid', distant_latest_id, 5000, '1kg', 0),
               ('failed', distant_latest_id, 5000, '1kg', 0),
               ('pending', distant_latest_id, 5000, '1kg', 0)
    )
    insert into public.order_items (vendor_order_id, product_id, product_name, unit_price, quantity, unit, portion_grams)
    select vendor_order.id, sales.product_id, product.name, 10, sales.quantity, sales.unit, sales.portion_grams
    from saved_vendor_orders as vendor_order
    join saved_orders as purchase on purchase.id = vendor_order.order_id
    join sales on purchase.order_number = buyer_id::text || sales.order_key
    join public.products as product on product.id = sales.product_id;

    set local role anon;

    select array_agg(ranked.id order by ranked.ordinality) into received_ids
    from public.get_home_popular_products(35, 140, result_limit => 51) with ordinality as ranked
    where ranked.id between unapproved_id and highest_sales_id;

    if received_ids is distinct from expected_ids then
        raise exception 'Unexpected popular product order. Expected %, got %', expected_ids, received_ids;
    end if;

    select array_agg(ranked.id order by ranked.ordinality) into received_ids
    from public.get_home_popular_products(result_limit => 51) with ordinality as ranked
    where ranked.id between unapproved_id and highest_sales_id;

    if received_ids is distinct from ids_without_location then
        raise exception 'Unexpected popular product order without location. Expected %, got %', ids_without_location, received_ids;
    end if;

    select array_agg(ranked.id order by ranked.ordinality) into received_ids
    from public.get_home_popular_products(91, 140, result_limit => 51) with ordinality as ranked
    where ranked.id between unapproved_id and highest_sales_id;

    if received_ids is distinct from ids_without_location then
        raise exception 'An out-of-range consumer coordinate affected popularity';
    end if;

    select array_agg(ranked.id order by ranked.ordinality) into complete_page_ids
    from public.get_home_popular_products(35, 140, result_limit => 4) with ordinality as ranked;

    select (array_agg(ranked.cursor order by ranked.ordinality))[2] into next_cursor
    from public.get_home_popular_products(35, 140, result_limit => 2) with ordinality as ranked;

    select array_agg(ranked.id order by ranked.ordinality) into page_ids
    from public.get_home_popular_products(35, 140, next_cursor, 2) with ordinality as ranked;

    if page_ids is distinct from complete_page_ids[3:4] then
        raise exception 'The cursor skipped or repeated products between pages';
    end if;

    if has_table_privilege('anon', 'public.order_items', 'select') then
        raise exception 'Ranking should not open up direct access to order data';
    end if;

    reset role;

    update public.products set stock = 0 where id = next_cursor::bigint;

    set local role authenticated;

    select array_agg(ranked.id order by ranked.ordinality) into page_ids
    from public.get_home_popular_products(35, 140, next_cursor, 2) with ordinality as ranked;

    if page_ids is distinct from complete_page_ids[3:4] then
        raise exception 'The cursor should still work when the preceding product sells out';
    end if;

    reset role;

    update public.products set status = 'deleted' where id = next_cursor::bigint;

    set local role anon;

    select array_agg(ranked.id order by ranked.ordinality) into page_ids
    from public.get_home_popular_products(35, 140, next_cursor, 2) with ordinality as ranked;

    if page_ids is distinct from complete_page_ids[3:4] then
        raise exception 'The cursor should still work when the preceding product is soft-deleted';
    end if;
end;
$$;

rollback;
