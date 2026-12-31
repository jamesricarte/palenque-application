\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE
    buyer uuid := gen_random_uuid();
    vendor_account uuid := gen_random_uuid();
    online_rider uuid := gen_random_uuid();
    offline_rider uuid := gen_random_uuid();
    installation uuid := gen_random_uuid();
    installation_two uuid := gen_random_uuid();
    proof uuid := gen_random_uuid();
    project_id uuid := gen_random_uuid();
    test_market bigint;
    test_vendor bigint;
    test_order bigint;
    test_vendor_order bigint;
    test_delivery bigint;
    application_id bigint;
    offer_job bigint;
    first_job record;
    retry_job record;
    offer_attempt record;
    crashed_attempt record;
    reclaimed_attempt record;
BEGIN
    INSERT INTO auth.users (id, aud, role, phone, phone_confirmed_at)
    VALUES (buyer, 'authenticated', 'authenticated', '639990006971', now()),
        (vendor_account, 'authenticated', 'authenticated', '639990006972', now()),
        (online_rider, 'authenticated', 'authenticated', '639990006973', now()),
        (offline_rider, 'authenticated', 'authenticated', '639990006974', now());

    INSERT INTO public.users (user_id, phone, first_name, last_name)
    VALUES (buyer, '+639990006971', 'Test', 'Shopper'), (vendor_account, '+639990006972', 'Test', 'Store');

    INSERT INTO public.user_roles (user_id, role_id)
    SELECT buyer, id FROM public.roles WHERE name = 'consumer'
    UNION ALL
    SELECT vendor_account, id FROM public.roles WHERE name = 'vendor';

    PERFORM public.register_rider(online_rider, 'Test', 'Available');
    PERFORM public.register_rider(offline_rider, 'Test', 'Unavailable');
    PERFORM public.delivery_workflow(offline_rider, 'availability', NULL, false);

    IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE user_id = buyer AND type = 'account_welcome')
        OR EXISTS (SELECT 1 FROM palenque_private.mobile_push_deliveries AS job
            JOIN public.notifications AS notification ON notification.id = job.notification_id
            WHERE notification.user_id = buyer) THEN
        RAISE EXCEPTION 'Welcome should be recorded without a push job before opt-in';
    END IF;

    BEGIN
        UPDATE public.notifications
        SET type = 'unsupported_notification_type'
        WHERE user_id = buyer AND type = 'account_welcome';
        RAISE EXCEPTION 'Notification type accepted an unsupported value';
    EXCEPTION WHEN invalid_text_representation THEN
        NULL;
    END;

    PERFORM set_config('request.jwt.claim.sub', buyer::text, true);
    SET LOCAL ROLE authenticated;
    PERFORM public.register_mobile_push_device(installation, proof,
        'ExpoPushToken[buyer-installation-one]', 'mobile', project_id);
    PERFORM public.register_mobile_push_device(installation_two, proof,
        'ExpoPushToken[buyer-installation-two]', 'mobile', project_id);
    RESET ROLE;

    PERFORM set_config('request.jwt.claim.sub', vendor_account::text, true);
    SET LOCAL ROLE authenticated;
    BEGIN
        PERFORM public.register_mobile_push_device(installation, gen_random_uuid(),
            'ExpoPushToken[buyer-installation-one]', 'mobile', project_id);
        RAISE EXCEPTION 'Another account could take over an active installation';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;
    BEGIN
        PERFORM public.register_mobile_push_device(gen_random_uuid(), proof,
            'ExpoPushToken[buyer-installation-one]', 'mobile', project_id);
        RAISE EXCEPTION 'Another installation could reuse a registered token';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;
    RESET ROLE;

    PERFORM set_config('request.jwt.claim.sub', online_rider::text, true);
    SET LOCAL ROLE authenticated;
    PERFORM public.register_mobile_push_device(gen_random_uuid(), proof,
        'ExpoPushToken[rider-installation-one]', 'rider', project_id);
    RESET ROLE;

    UPDATE auth.users
    SET encrypted_password = 'test-' || gen_random_uuid()::text,
        email = 'mobile-notifications@example.test', email_confirmed_at = now(),
        phone = '639990006975', recovery_sent_at = now()
    WHERE id = buyer;

    IF (SELECT count(*) FROM public.notifications WHERE user_id = buyer AND type IN (
        'account_password_changed', 'account_email_changed', 'account_phone_changed', 'account_password_reset_requested'
    )) <> 4 THEN
        RAISE EXCEPTION 'The supported Auth changes did not create private history';
    END IF;

    INSERT INTO public.markets (name, coordinates, status)
    VALUES ('Notification test market', '{}', 'open') RETURNING id INTO test_market;
    INSERT INTO public.vendors (user_id, market_id, vendor_status)
    VALUES (vendor_account, test_market, 'approved') RETURNING id INTO test_vendor;

    PERFORM set_config('request.jwt.claim.sub', buyer::text, true);
    INSERT INTO public.vendor_applications (user_id, market_id)
    VALUES (buyer, test_market) RETURNING id INTO application_id;
    UPDATE public.vendor_applications SET status = 'rejected' WHERE id = application_id;
    UPDATE public.vendor_applications SET status = 'rejected' WHERE id = application_id;

    INSERT INTO public.orders (
        user_id, order_number, status, total_amount, payment_method, payment_status, fulfillment, delivery_address_snapshot
    )
    VALUES (buyer, 'TEST-NOTIFICATIONS', 'pending_payment', 120, 'cash_on_delivery', 'pending', 'delivery',
        '{"streetAddress":"test"}') RETURNING id INTO test_order;

    INSERT INTO public.vendor_orders (order_id, vendor_id, status, subtotal)
    VALUES (test_order, test_vendor, 'pending', 70) RETURNING id INTO test_vendor_order;

    PERFORM public.delivery_workflow(vendor_account, 'vendor_status', test_vendor_order, NULL, false, 'confirmed');
    PERFORM public.delivery_workflow(vendor_account, 'vendor_status', test_vendor_order, NULL, false, 'preparing');
    PERFORM public.delivery_workflow(vendor_account, 'vendor_status', test_vendor_order, NULL, false, 'ready');

    SELECT id INTO STRICT test_delivery FROM public.deliveries WHERE vendor_order_id = test_vendor_order;
    SELECT job.id INTO STRICT offer_job
        FROM palenque_private.mobile_push_deliveries AS job
        JOIN public.notifications AS notification ON notification.id = job.notification_id
        WHERE notification.entity_id = test_delivery AND notification.user_id = online_rider
          AND notification.type = 'rider_delivery_offer';
    IF EXISTS (SELECT 1 FROM public.notifications WHERE user_id = offline_rider) THEN
        RAISE EXCEPTION 'An offline rider received an offer';
    END IF;

    UPDATE palenque_private.mobile_push_deliveries AS job
    SET next_attempt_at = statement_timestamp() - interval '1 second'
    FROM public.notifications AS notification
    WHERE job.notification_id = notification.id AND notification.user_id IN (buyer, online_rider);

    CREATE TEMP TABLE mobile_notification_test_batch ON COMMIT DROP AS
    SELECT * FROM public.claim_mobile_push_deliveries(50);
    SELECT * INTO STRICT offer_attempt FROM mobile_notification_test_batch WHERE delivery_id = offer_job;
    SELECT * INTO STRICT first_job FROM mobile_notification_test_batch AS claim
    JOIN public.notifications AS notification ON notification.id = claim.notification_id
    WHERE claim.mode = 'send' AND notification.user_id = buyer
      AND claim.expo_push_token = 'ExpoPushToken[buyer-installation-one]'
    ORDER BY claim.delivery_id LIMIT 1;

    IF NOT public.verify_mobile_push_delivery(offer_attempt.delivery_id, offer_attempt.lease_token)
        OR NOT public.verify_mobile_push_delivery(first_job.delivery_id, first_job.lease_token)
        OR public.finish_mobile_push_delivery(first_job.delivery_id, gen_random_uuid(), 'accepted') THEN
        RAISE EXCEPTION 'The worker lease did not verify correctly';
    END IF;

    PERFORM public.finish_mobile_push_delivery(first_job.delivery_id, first_job.lease_token, 'receipt_pending',
        statement_timestamp(), 'sample-expo-ticket');
    SELECT * INTO STRICT retry_job FROM public.claim_mobile_push_deliveries(50)
    WHERE delivery_id = first_job.delivery_id;
    IF retry_job.attempts <> 1 OR retry_job.mode <> 'receipt' OR retry_job.expo_ticket_id <> 'sample-expo-ticket' THEN
        RAISE EXCEPTION 'Receipt claim lost the send ticket or incremented send attempts';
    END IF;
    PERFORM public.finish_mobile_push_delivery(first_job.delivery_id, retry_job.lease_token, 'receipt_pending',
        statement_timestamp());
    SELECT * INTO STRICT retry_job FROM public.claim_mobile_push_deliveries(50)
    WHERE delivery_id = first_job.delivery_id;
    IF retry_job.expo_ticket_id <> 'sample-expo-ticket' OR retry_job.expo_ticket_at IS NULL THEN
        RAISE EXCEPTION 'Rescheduling a receipt lost the send ticket';
    END IF;

    SELECT * INTO STRICT crashed_attempt FROM mobile_notification_test_batch
    WHERE mode = 'send' AND expo_push_token = 'ExpoPushToken[buyer-installation-two]'
    ORDER BY delivery_id LIMIT 1;

    UPDATE palenque_private.mobile_push_deliveries AS job
    SET lease_until = statement_timestamp() - interval '1 second'
    WHERE job.id = crashed_attempt.delivery_id;

    SELECT * INTO STRICT reclaimed_attempt FROM public.claim_mobile_push_deliveries(50)
    WHERE delivery_id = crashed_attempt.delivery_id;

    IF reclaimed_attempt.attempts <> 2 OR reclaimed_attempt.lease_token = crashed_attempt.lease_token
        OR public.finish_mobile_push_delivery(crashed_attempt.delivery_id, crashed_attempt.lease_token, 'accepted') THEN
        RAISE EXCEPTION 'A crash did not release the job safely after its lease expired';
    END IF;
    PERFORM public.finish_mobile_push_delivery(reclaimed_attempt.delivery_id, reclaimed_attempt.lease_token,
        'pending', statement_timestamp() + interval '1 minute', NULL, 'RetryableTestError');
    IF NOT EXISTS (SELECT 1 FROM palenque_private.mobile_push_deliveries AS job
        WHERE job.id = reclaimed_attempt.delivery_id AND job.status = 'pending' AND job.claim_token IS NULL
          AND job.next_attempt_at > statement_timestamp() AND job.last_error = 'RetryableTestError') THEN
        RAISE EXCEPTION 'A temporary failure was not released for a delayed retry';
    END IF;

    PERFORM set_config('request.jwt.claim.sub', buyer::text, true);
    SET LOCAL ROLE authenticated;
    PERFORM public.register_mobile_push_device(installation, proof,
        'ExpoPushToken[buyer-rotated-registration]', 'mobile', project_id);
    RESET ROLE;

    PERFORM public.finish_mobile_push_delivery(retry_job.delivery_id, retry_job.lease_token, 'invalid_device');
    IF NOT EXISTS (SELECT 1 FROM palenque_private.mobile_push_devices
        WHERE installation_id = installation AND active
          AND expo_push_token = 'ExpoPushToken[buyer-rotated-registration]') THEN
        RAISE EXCEPTION 'An outdated Expo receipt invalidated a newer registration';
    END IF;

    PERFORM public.delivery_workflow(online_rider, 'accept', test_delivery);
    IF public.verify_mobile_push_delivery(offer_attempt.delivery_id, offer_attempt.lease_token) THEN
        RAISE EXCEPTION 'An already accepted rider offer remained eligible for sending';
    END IF;
    PERFORM public.finish_mobile_push_delivery(offer_attempt.delivery_id, offer_attempt.lease_token, 'cancelled');

    PERFORM public.delivery_workflow(online_rider, 'pickup', test_delivery);
    PERFORM public.delivery_workflow(online_rider, 'complete', test_delivery, NULL, true);

    IF (SELECT count(*) FROM public.notifications WHERE user_id = vendor_account AND entity_id = test_vendor_order
        AND type IN ('vendor_new_order', 'vendor_delivery_assigned', 'vendor_delivery_delivered')) <> 3
        OR (SELECT count(*) FROM public.notifications WHERE user_id = buyer AND entity_id = test_order
            AND type = 'order_status') <> 8
        OR (SELECT count(*) FROM public.notifications WHERE user_id = buyer AND entity_id = application_id
            AND type = 'vendor_application_status') <> 2 THEN
        RAISE EXCEPTION 'An order or application event was missing or duplicated';
    END IF;

    PERFORM set_config('request.jwt.claim.sub', buyer::text, true);
    SET LOCAL ROLE authenticated;
    IF EXISTS (SELECT 1 FROM public.notifications WHERE user_id <> buyer) THEN
        RAISE EXCEPTION 'Another recipient’s notification is visible';
    END IF;

    UPDATE public.notifications SET read_at = now() WHERE user_id = vendor_account;
    IF FOUND THEN
        RAISE EXCEPTION 'Another recipient’s notification can be marked read';
    END IF;

    UPDATE public.notifications SET read_at = now() WHERE user_id = buyer AND type = 'account_welcome';
    IF NOT FOUND THEN
        RAISE EXCEPTION 'The recipient could not mark their notification read';
    END IF;

    BEGIN
        UPDATE public.notifications SET title = 'Tampered' WHERE user_id = buyer;
        RAISE EXCEPTION 'The recipient could edit notification contents';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;
    BEGIN
        PERFORM public.claim_mobile_push_deliveries(10);
        RAISE EXCEPTION 'An authenticated app could claim delivery jobs';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    PERFORM public.unregister_mobile_push_device(installation, proof, 'mobile');
    RESET ROLE;

    IF EXISTS (SELECT 1 FROM palenque_private.mobile_push_devices WHERE installation_id = installation AND active)
        OR NOT EXISTS (SELECT 1 FROM palenque_private.mobile_push_devices WHERE installation_id = installation_two AND active)
        OR EXISTS (SELECT 1 FROM palenque_private.mobile_push_deliveries AS job
            JOIN palenque_private.mobile_push_devices AS device ON device.id = job.device_id
            WHERE device.installation_id = installation AND job.status = 'pending') THEN
        RAISE EXCEPTION 'Logout failed to cancel only the current installation’s unsent jobs';
    END IF;
END;
$$;

ROLLBACK;
