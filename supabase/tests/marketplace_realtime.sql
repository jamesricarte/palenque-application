\set ON_ERROR_STOP on

BEGIN;

CREATE FUNCTION pg_temp.marketplace_signal_count(recipient_topic text, application_payload jsonb DEFAULT NULL)
RETURNS bigint
LANGUAGE sql
AS $$
    SELECT count(*) FROM realtime.messages
    WHERE topic = recipient_topic AND event = 'changed'
      AND private AND extension = 'broadcast'
      AND payload - ARRAY['id', 'detailIds', 'pendingCountChanged', 'allDetails'] = '{}'::jsonb
      AND (application_payload IS NULL OR payload - 'id' = application_payload);
$$;

GRANT EXECUTE ON FUNCTION pg_temp.marketplace_signal_count(text, jsonb) TO authenticated;

DO $$
DECLARE
    buyer uuid := gen_random_uuid();
    vendor_account uuid := gen_random_uuid();
    other_vendor_account uuid := gen_random_uuid();
    accepting_rider uuid := gen_random_uuid();
    waiting_rider uuid := gen_random_uuid();
    declining_rider uuid := gen_random_uuid();
    buyer_topic text := 'marketplace:consumer:' || buyer::text;
    vendor_topic text := 'marketplace:vendor:' || vendor_account::text;
    other_vendor_topic text := 'marketplace:vendor:' || other_vendor_account::text;
    accepting_topic text := 'marketplace:rider:' || accepting_rider::text;
    waiting_topic text := 'marketplace:rider:' || waiting_rider::text;
    declining_topic text := 'marketplace:rider:' || declining_rider::text;
    market_id bigint;
    store_id bigint;
    other_store_id bigint;
    product_category bigint;
    product_unit bigint;
    test_product bigint;
    test_order bigint;
    test_vendor_order bigint;
    other_vendor_order bigint;
    test_delivery bigint;
    buyer_signals bigint;
    vendor_signals bigint;
    vendor_badge_signals bigint;
    other_vendor_signals bigint;
    accepting_signals bigint;
    waiting_signals bigint;
    declining_signals bigint;
BEGIN
    INSERT INTO auth.users (id, aud, role, phone, phone_confirmed_at)
    VALUES (buyer, 'authenticated', 'authenticated', '639990006981', now()),
        (vendor_account, 'authenticated', 'authenticated', '639990006982', now()),
        (other_vendor_account, 'authenticated', 'authenticated', '639990006986', now()),
        (accepting_rider, 'authenticated', 'authenticated', '639990006983', now()),
        (waiting_rider, 'authenticated', 'authenticated', '639990006984', now()),
        (declining_rider, 'authenticated', 'authenticated', '639990006985', now());

    INSERT INTO public.users (user_id, phone, first_name, last_name)
    VALUES (buyer, '+639990006981', 'Test', 'Shopper'),
        (vendor_account, '+639990006982', 'Test', 'Store'),
        (other_vendor_account, '+639990006986', 'Test', 'Other Store');

    INSERT INTO public.user_roles (user_id, role_id)
    SELECT buyer, id FROM public.roles WHERE name = 'consumer'
    UNION ALL
    SELECT vendor_account, id FROM public.roles WHERE name = 'vendor'
    UNION ALL
    SELECT other_vendor_account, id FROM public.roles WHERE name = 'vendor';

    PERFORM public.register_rider(accepting_rider, 'Test', 'Accepting Rider');
    PERFORM public.register_rider(waiting_rider, 'Test', 'Waiting Rider');
    PERFORM public.register_rider(declining_rider, 'Test', 'Declining Rider');
    PERFORM public.delivery_workflow(declining_rider, 'availability', NULL, false);
    declining_signals := pg_temp.marketplace_signal_count(declining_topic);
    IF declining_signals <> 1
        OR pg_temp.marketplace_signal_count(declining_topic, '{"allDetails":true}') <> 1 THEN
        RAISE EXCEPTION 'Availability changes must notify the affected rider';
    END IF;

    INSERT INTO public.markets (name, coordinates, status)
    VALUES ('Marketplace broadcast test', '{}', 'open') RETURNING id INTO market_id;
    INSERT INTO public.vendors (user_id, market_id, vendor_status)
    VALUES (vendor_account, market_id, 'approved') RETURNING id INTO store_id;
    INSERT INTO public.vendors (user_id, market_id, vendor_status)
    VALUES (other_vendor_account, market_id, 'approved') RETURNING id INTO other_store_id;
    INSERT INTO public.categories (name) VALUES ('Broadcast test category')
    RETURNING id INTO product_category;
    INSERT INTO public.units (name) VALUES ('Broadcast test unit')
    RETURNING id INTO product_unit;
    INSERT INTO public.products (vendor_id, name, unit, category, price, stock)
    VALUES (store_id, 'Broadcast test product', product_unit, product_category, 70, 10)
    RETURNING id INTO test_product;

    INSERT INTO public.orders (
        user_id, order_number, status, total_amount, payment_method, payment_status,
        fulfillment, delivery_address_snapshot
    )
    VALUES (buyer, 'TEST-MARKETPLACE-BROADCAST', 'pending_payment', 120, 'cash_on_delivery',
        'pending', 'delivery', '{"streetAddress":"test"}')
    RETURNING id INTO test_order;

    INSERT INTO public.vendor_orders (order_id, vendor_id, status, subtotal)
    VALUES (test_order, store_id, 'pending', 70) RETURNING id INTO test_vendor_order;
    INSERT INTO public.vendor_orders (order_id, vendor_id, status, subtotal)
    VALUES (test_order, other_store_id, 'pending', 50) RETURNING id INTO other_vendor_order;

    buyer_signals := pg_temp.marketplace_signal_count(buyer_topic);
    vendor_signals := pg_temp.marketplace_signal_count(vendor_topic);
    vendor_badge_signals := pg_temp.marketplace_signal_count(vendor_topic,
        jsonb_build_object('detailIds', ARRAY[test_vendor_order], 'pendingCountChanged', true));
    IF buyer_signals = 0 OR vendor_signals = 0 OR vendor_badge_signals <> 1 THEN
        RAISE EXCEPTION 'Checkout must notify the buyer and store';
    END IF;

    INSERT INTO public.order_items (
        vendor_order_id, product_id, product_name, quantity, unit, unit_price
    ) VALUES (test_vendor_order, test_product, 'Broadcast test product', 1, 'piece', 70);

    IF pg_temp.marketplace_signal_count(buyer_topic) <= buyer_signals
        OR pg_temp.marketplace_signal_count(vendor_topic) <= vendor_signals
        OR pg_temp.marketplace_signal_count(vendor_topic,
            jsonb_build_object('detailIds', ARRAY[test_vendor_order], 'pendingCountChanged', true)) <> vendor_badge_signals THEN
        RAISE EXCEPTION 'Order line changes must notify the buyer and store';
    END IF;

    PERFORM public.delivery_workflow(vendor_account, 'vendor_status', test_vendor_order, NULL, false, 'confirmed');
    IF pg_temp.marketplace_signal_count(vendor_topic,
        jsonb_build_object('detailIds', ARRAY[test_vendor_order], 'pendingCountChanged', true)) <> vendor_badge_signals + 1 THEN
        RAISE EXCEPTION 'Removing an order from pending must refresh the store badge';
    END IF;
    PERFORM public.delivery_workflow(vendor_account, 'vendor_status', test_vendor_order, NULL, false, 'preparing');
    PERFORM public.delivery_workflow(vendor_account, 'vendor_status', test_vendor_order, NULL, false, 'ready');

    SELECT id INTO STRICT test_delivery FROM public.deliveries WHERE vendor_order_id = test_vendor_order;
    accepting_signals := pg_temp.marketplace_signal_count(accepting_topic);
    waiting_signals := pg_temp.marketplace_signal_count(waiting_topic);
    IF accepting_signals = 0 OR waiting_signals = 0
        OR pg_temp.marketplace_signal_count(waiting_topic,
            jsonb_build_object('detailIds', ARRAY[test_delivery])) = 0
        OR pg_temp.marketplace_signal_count(declining_topic) <> declining_signals THEN
        RAISE EXCEPTION 'Offers must notify eligible online riders only';
    END IF;

    PERFORM public.delivery_workflow(declining_rider, 'availability', NULL, true);
    declining_signals := pg_temp.marketplace_signal_count(declining_topic);
    PERFORM public.delivery_workflow(declining_rider, 'decline', test_delivery);
    IF pg_temp.marketplace_signal_count(declining_topic) <> declining_signals + 1
        OR pg_temp.marketplace_signal_count(declining_topic,
            jsonb_build_object('detailIds', ARRAY[test_delivery])) <> 1
        OR pg_temp.marketplace_signal_count(waiting_topic) <> waiting_signals THEN
        RAISE EXCEPTION 'A decline must notify only the rider who declined';
    END IF;

    buyer_signals := pg_temp.marketplace_signal_count(buyer_topic);
    vendor_signals := pg_temp.marketplace_signal_count(vendor_topic);
    declining_signals := pg_temp.marketplace_signal_count(declining_topic);
    PERFORM public.delivery_workflow(accepting_rider, 'accept', test_delivery);
    IF pg_temp.marketplace_signal_count(accepting_topic) <= accepting_signals
        OR pg_temp.marketplace_signal_count(waiting_topic) <= waiting_signals
        OR pg_temp.marketplace_signal_count(declining_topic) <> declining_signals
        OR pg_temp.marketplace_signal_count(buyer_topic) <= buyer_signals
        OR pg_temp.marketplace_signal_count(vendor_topic) <= vendor_signals THEN
        RAISE EXCEPTION 'Acceptance must notify the parties and withdraw the offer for other eligible riders';
    END IF;

    accepting_signals := pg_temp.marketplace_signal_count(accepting_topic);
    waiting_signals := pg_temp.marketplace_signal_count(waiting_topic);
    buyer_signals := pg_temp.marketplace_signal_count(buyer_topic);
    vendor_signals := pg_temp.marketplace_signal_count(vendor_topic);
    other_vendor_signals := pg_temp.marketplace_signal_count(other_vendor_topic,
        jsonb_build_object('detailIds', ARRAY[other_vendor_order]));
    PERFORM public.delivery_workflow(accepting_rider, 'paid', test_delivery);
    IF pg_temp.marketplace_signal_count(accepting_topic) <= accepting_signals
        OR pg_temp.marketplace_signal_count(buyer_topic) <= buyer_signals
        OR pg_temp.marketplace_signal_count(vendor_topic) <= vendor_signals
        OR pg_temp.marketplace_signal_count(waiting_topic) <> waiting_signals
        OR pg_temp.marketplace_signal_count(other_vendor_topic,
            jsonb_build_object('detailIds', ARRAY[other_vendor_order])) <= other_vendor_signals
        OR EXISTS (
            SELECT 1 FROM realtime.messages
            WHERE (topic = vendor_topic AND (payload->'detailIds') @> to_jsonb(ARRAY[other_vendor_order]))
               OR (topic = other_vendor_topic AND (payload->'detailIds') @> to_jsonb(ARRAY[test_vendor_order]))
        ) THEN
        RAISE EXCEPTION 'Payment changes must notify only the parties to the assigned order';
    END IF;

    PERFORM set_config('request.jwt.claim.sub', buyer::text, true);
    PERFORM set_config('realtime.topic', buyer_topic, true);
    SET LOCAL ROLE authenticated;
    IF pg_temp.marketplace_signal_count(buyer_topic) = 0
        OR pg_temp.marketplace_signal_count(vendor_topic) <> 0 THEN
        RAISE EXCEPTION 'Buyers must only receive their own marketplace messages';
    END IF;

    PERFORM set_config('realtime.topic', vendor_topic, true);
    IF pg_temp.marketplace_signal_count(vendor_topic) <> 0 THEN
        RAISE EXCEPTION 'A buyer may not subscribe to the vendor marketplace topic';
    END IF;
    RESET ROLE;

    PERFORM set_config('request.jwt.claim.sub', vendor_account::text, true);
    SET LOCAL ROLE authenticated;
    IF pg_temp.marketplace_signal_count(vendor_topic) = 0 THEN
        RAISE EXCEPTION 'The approved vendor must be able to receive its marketplace messages';
    END IF;
    RESET ROLE;

    UPDATE public.vendors SET vendor_status = 'suspended' WHERE id = store_id;
    SET LOCAL ROLE authenticated;
    IF pg_temp.marketplace_signal_count(vendor_topic) <> 0 THEN
        RAISE EXCEPTION 'Marketplace vendor topics require an approved store';
    END IF;
    RESET ROLE;

    PERFORM set_config('request.jwt.claim.sub', waiting_rider::text, true);
    PERFORM set_config('realtime.topic', waiting_topic, true);
    SET LOCAL ROLE authenticated;
    IF pg_temp.marketplace_signal_count(waiting_topic) = 0
        OR pg_temp.marketplace_signal_count(accepting_topic) <> 0 THEN
        RAISE EXCEPTION 'Riders must only receive their own marketplace messages';
    END IF;
    RESET ROLE;
END;
$$;

ROLLBACK;
