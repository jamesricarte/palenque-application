\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE
    shopper uuid := gen_random_uuid();
    vendor_actor uuid := gen_random_uuid();
    rider_actor uuid := gen_random_uuid();
    admin_actor uuid := gen_random_uuid();
    market_id bigint;
    vendor_id bigint;
    order_id bigint;
    address_id bigint;
BEGIN
    INSERT INTO auth.users (id, aud, role, phone, phone_confirmed_at)
    VALUES
        (shopper, 'authenticated', 'authenticated', '639990006901', now()),
        (vendor_actor, 'authenticated', 'authenticated', '639990006902', now()),
        (rider_actor, 'authenticated', 'authenticated', '639990006903', now()),
        (admin_actor, 'authenticated', 'authenticated', '639990006904', now());

    INSERT INTO public.users (user_id, phone, first_name, last_name)
    VALUES
        (shopper, '+639990006901', 'Test', 'Consumer'),
        (vendor_actor, '+639990006902', 'Test', 'Vendor'),
        (admin_actor, '+639990006904', 'Test', 'Admin');

    INSERT INTO public.user_roles (user_id, role_id)
    SELECT admin_actor, id FROM public.roles WHERE name IN ('admin', 'consumer', 'vendor', 'rider');

    INSERT INTO public.markets (name, coordinates, status)
    VALUES ('Role authorization test market', '{}', 'open') RETURNING id INTO market_id;

    INSERT INTO public.vendors (user_id, market_id, vendor_status)
    VALUES (vendor_actor, market_id, 'approved') RETURNING id INTO vendor_id;

    INSERT INTO public.carts (user_id) VALUES (shopper);

    INSERT INTO public.addresses (owner_type, owner_id, address_type_id, street_address, barangay, city, province, coordinates)
    VALUES (
        'user', shopper, (SELECT min(id) FROM public.address_types WHERE applicable_to IN ('user', 'both')),
        'Market Lane', 'Centro', 'Daraga', 'Albay', '{}'
    ) RETURNING id INTO address_id;

    INSERT INTO public.orders (user_id, order_number, status, total_amount, payment_method, payment_status, fulfillment, delivery_fee)
    VALUES (shopper, 'TEST-MOBILE-ROLES', 'pending_payment', 50, 'cash_on_pickup', 'pending', 'pickup', 0)
    RETURNING id INTO order_id;

    INSERT INTO public.vendor_orders (order_id, vendor_id, status, subtotal)
    VALUES (order_id, vendor_id, 'pending', 50);

    IF public.has_mobile_role(shopper, 'consumer') OR public.has_mobile_role(vendor_actor, 'vendor') THEN
        RAISE EXCEPTION 'An active profile or approved vendor row conferred access without a role';
    END IF;

    BEGIN
        PERFORM public.change_consumer_cart(shopper, 1);
        RAISE EXCEPTION 'The basket RPC accepted a roleless account';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    PERFORM set_config('request.jwt.claim.sub', shopper::text, true);
    SET LOCAL ROLE authenticated;

    IF public.get_my_roles() <> '{}'::text[] OR EXISTS (SELECT 1 FROM public.carts WHERE user_id = shopper)
        OR EXISTS (SELECT 1 FROM public.orders AS purchase WHERE purchase.id = order_id)
        OR EXISTS (SELECT 1 FROM public.addresses AS address WHERE address.id = address_id) THEN
        RAISE EXCEPTION 'A roleless consumer could read private dashboard data';
    END IF;

    BEGIN
        PERFORM public.save_consumer_address('{}');
        RAISE EXCEPTION 'A roleless consumer could save an address';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    PERFORM public.register_consumer();
    PERFORM public.register_consumer();

    IF public.get_my_roles() <> ARRAY['consumer'] OR NOT EXISTS (SELECT 1 FROM public.carts WHERE user_id = shopper)
        OR NOT EXISTS (SELECT 1 FROM public.orders AS purchase WHERE purchase.id = order_id)
        OR NOT EXISTS (SELECT 1 FROM public.addresses AS address WHERE address.id = address_id) THEN
        RAISE EXCEPTION 'Consumer enrollment did not unlock owned data';
    END IF;

    RESET ROLE;
    PERFORM set_config('request.jwt.claim.sub', vendor_actor::text, true);
    SET LOCAL ROLE authenticated;

    IF EXISTS (SELECT 1 FROM public.orders AS purchase WHERE purchase.id = order_id) THEN
        RAISE EXCEPTION 'An approved vendor without the role could read order data';
    END IF;

    RESET ROLE;
    INSERT INTO public.vendor_applications (user_id, market_id) VALUES (vendor_actor, market_id);
    UPDATE public.vendor_applications SET status = 'approved' WHERE user_id = vendor_actor;

    SET LOCAL ROLE authenticated;
    IF public.get_my_roles() <> ARRAY['vendor']
        OR NOT EXISTS (SELECT 1 FROM public.orders AS purchase WHERE purchase.id = order_id) THEN
        RAISE EXCEPTION 'Vendor approval did not assign the role and unlock owned orders';
    END IF;

    RESET ROLE;
    PERFORM public.register_rider(rider_actor, 'Test', 'Rider');

    IF NOT public.has_mobile_role(rider_actor, 'rider') OR public.has_mobile_role(rider_actor, 'consumer') THEN
        RAISE EXCEPTION 'Rider enrollment assigned incorrect mobile access';
    END IF;

    IF public.has_mobile_role(admin_actor, 'consumer') OR public.has_mobile_role(admin_actor, 'vendor')
        OR public.has_mobile_role(admin_actor, 'rider') THEN
        RAISE EXCEPTION 'Admin access took precedence over the mobile restriction';
    END IF;

    BEGIN
        PERFORM public.register_rider(admin_actor, 'Test', 'Admin');
        RAISE EXCEPTION 'An admin account could enroll as a rider';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    BEGIN
        PERFORM public.delivery_workflow(admin_actor, 'availability', NULL, true);
        RAISE EXCEPTION 'An admin account could change rider availability';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    PERFORM set_config('request.jwt.claim.sub', admin_actor::text, true);
    SET LOCAL ROLE authenticated;

    BEGIN
        PERFORM public.register_consumer();
        RAISE EXCEPTION 'An admin account could enroll as a consumer';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    BEGIN
        PERFORM public.complete_phone_profile('Test', 'Admin');
        RAISE EXCEPTION 'An admin account could enroll through profile completion';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    RESET ROLE;
    SET LOCAL ROLE palenque_phone_pending;

    IF NOT ('admin' = ANY (public.get_my_roles())) OR has_function_privilege(
        'palenque_phone_pending', 'public.register_consumer()', 'EXECUTE'
    ) THEN
        RAISE EXCEPTION 'Phone verification pending has incorrect role discovery or enrollment access';
    END IF;

    RESET ROLE;
    IF has_function_privilege('anon', 'public.get_my_roles()', 'EXECUTE')
        OR has_function_privilege('service_role', 'public.get_my_roles()', 'EXECUTE')
        OR has_function_privilege('anon', 'public.register_consumer()', 'EXECUTE')
        OR has_function_privilege('service_role', 'public.register_consumer()', 'EXECUTE')
        OR has_function_privilege('authenticated', 'public.has_mobile_role(uuid,text)', 'EXECUTE')
        OR has_function_privilege('anon', 'public.has_mobile_role(uuid,text)', 'EXECUTE')
        OR has_function_privilege('palenque_phone_pending', 'public.has_mobile_role(uuid,text)', 'EXECUTE')
        OR NOT has_function_privilege('service_role', 'public.has_mobile_role(uuid,text)', 'EXECUTE') THEN
        RAISE EXCEPTION 'Role lookup permits cross-account access';
    END IF;

    IF EXISTS (
        SELECT 1 FROM (VALUES ('rider_profiles'), ('deliveries'), ('delivery_declines')) AS fixtures(name)
        WHERE has_table_privilege('authenticated', 'public.' || name, 'SELECT,INSERT,UPDATE,DELETE')
            OR has_table_privilege('anon', 'public.' || name, 'SELECT,INSERT,UPDATE,DELETE')
            OR NOT (SELECT relrowsecurity FROM pg_class WHERE oid = to_regclass('public.' || name))
    ) THEN
        RAISE EXCEPTION 'Rider tables exposed access outside the trusted workflow';
    END IF;
END;
$$;

ROLLBACK;
