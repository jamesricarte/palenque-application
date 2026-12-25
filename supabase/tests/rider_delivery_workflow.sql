BEGIN;

DO $$
DECLARE
    buyer uuid;
    vendor bigint;
    vendor_actor uuid;
    order_id bigint;
    vendor_order bigint;
    delivery_id bigint;
    actual_pickup_time timestamptz := clock_timestamp();
    rider_one uuid := gen_random_uuid();
    rider_two uuid := gen_random_uuid();
    BEGIN SELECT user_id INTO buyer
        FROM public.users
        WHERE status = 'active' LIMIT 1;
    SELECT vendors.id, vendors.user_id INTO vendor, vendor_actor
        FROM public.vendors
        JOIN public.users ON users.user_id = vendors.user_id
        WHERE vendor_status = 'approved' AND users.status = 'active'
          AND NOT EXISTS (
              SELECT 1 FROM public.user_roles
              JOIN public.roles ON roles.id = user_roles.role_id
              WHERE user_roles.user_id = vendors.user_id AND roles.name = 'admin'
          )
        LIMIT 1;
    IF vendor IS NULL
        OR buyer IS NULL THEN
        RAISE EXCEPTION 'Existing vendor and buyer fixtures required';
    END IF;
    INSERT INTO public.user_roles (user_id, role_id)
    SELECT vendor_actor, id FROM public.roles
    WHERE name = 'vendor' AND NOT EXISTS (
        SELECT 1 FROM public.user_roles WHERE user_id = vendor_actor AND role_id = roles.id
    );
    INSERT INTO auth.users(id, phone, phone_confirmed_at)
        VALUES(rider_one, '639999900001', now()), (rider_two, '639999900002', now());
    PERFORM public.register_rider(rider_one, 'Test', 'Rider');
    PERFORM public.register_rider(rider_two, 'Other', 'Rider');
    PERFORM public.register_rider(rider_one, 'Test', 'Rider');
    IF NOT (SELECT online FROM public.rider_profiles WHERE user_id = rider_one) THEN
        RAISE EXCEPTION 'New riders must start online';
    END IF;
    IF (SELECT count(*)
        FROM public.user_roles ur
        JOIN public.roles r ON r.id = ur.role_id
        WHERE ur.user_id = rider_one
        AND r.name = 'rider') <> 1 THEN
        RAISE EXCEPTION 'Duplicate role';
    END IF;
    PERFORM public.delivery_workflow(rider_one, 'availability', NULL, true);
    PERFORM public.delivery_workflow(rider_two, 'availability', NULL, true);
    INSERT INTO public.orders(user_id,
        order_number,
        status,
        total_amount,
        payment_method,
        payment_status,
        fulfillment,
        delivery_address_snapshot)
        VALUES(buyer,
            'TEST-RIDER',
            'pending_payment',
            150,
            'cash_on_delivery',
            'pending',
            'delivery',
            '{"streetAddress":"test"}')
        RETURNING id INTO order_id;
    INSERT INTO public.vendor_orders(order_id, vendor_id, status, subtotal)
        VALUES(order_id, vendor, 'ready', 100)
        RETURNING id INTO vendor_order;
    SELECT id INTO delivery_id
        FROM public.deliveries
        WHERE vendor_order_id = vendor_order;
BEGIN
    PERFORM public.delivery_workflow(vendor_actor, 'vendor_status', vendor_order, NULL, false, 'completed');
    RAISE EXCEPTION 'Vendor delivery completion allowed';
    EXCEPTION WHEN raise_exception THEN
        IF SQLERRM = 'Vendor delivery completion allowed' THEN
            RAISE;
        END IF;
        END;
        PERFORM public.delivery_workflow(rider_one, 'accept', delivery_id);
        BEGIN
            PERFORM public.delivery_workflow(rider_two, 'accept', delivery_id);
            RAISE EXCEPTION 'Double acceptance allowed';
        EXCEPTION WHEN raise_exception THEN
            IF SQLERRM = 'Double acceptance allowed' THEN
                RAISE;
            END IF;
            END;
            PERFORM public.delivery_workflow(rider_one, 'pickup', delivery_id);
            BEGIN
                PERFORM public.delivery_workflow(rider_one, 'complete', delivery_id);
                RAISE EXCEPTION 'Unpaid completion allowed';
            EXCEPTION WHEN raise_exception THEN
                IF SQLERRM = 'Unpaid completion allowed' THEN
                    RAISE;
                END IF;
                END;
                PERFORM public.delivery_workflow(rider_one, 'complete', delivery_id, NULL, true);
                IF NOT EXISTS(SELECT 1
                    FROM public.orders
                    WHERE id = order_id
                    AND status = 'completed'
                    AND payment_status = 'paid') THEN
                    RAISE EXCEPTION 'Parent order not completed';
                END IF;
                INSERT INTO public.orders(user_id,
                    order_number,
                    status,
                    total_amount,
                    payment_method,
                    payment_status,
                    fulfillment)
                    VALUES(buyer,
                        'TEST-PICKUP',
                        'pending_payment',
                        100,
                        'cash_on_pickup',
                        'pending',
                        'pickup')
                    RETURNING id INTO order_id;
                INSERT INTO public.vendor_orders(order_id, vendor_id, status, subtotal)
                    VALUES(order_id, vendor, 'pending', 100)
                    RETURNING id INTO vendor_order;
                BEGIN
                    PERFORM public.delivery_workflow(vendor_actor,
                        'vendor_paid', vendor_order);
                    RAISE EXCEPTION 'Early pickup payment allowed';
                EXCEPTION WHEN raise_exception THEN
                    IF SQLERRM = 'Early pickup payment allowed' THEN
                        RAISE;
                    END IF;
                    END;
                BEGIN
                    PERFORM public.delivery_workflow(vendor_actor,
                        'vendor_status', vendor_order, NULL, true, 'completed');
                    RAISE EXCEPTION 'Early paid pickup completion allowed';
                EXCEPTION WHEN raise_exception THEN
                    IF SQLERRM = 'Early paid pickup completion allowed' THEN
                        RAISE;
                    END IF;
                    END;
                    PERFORM public.delivery_workflow(vendor_actor,
                        'vendor_status', vendor_order, NULL, false, 'confirmed');
                    PERFORM public.delivery_workflow(vendor_actor,
                        'vendor_status', vendor_order, NULL, false, 'preparing');
                    PERFORM public.delivery_workflow(vendor_actor,
                        'vendor_status', vendor_order, NULL, false, 'ready');
                BEGIN
                    PERFORM public.delivery_workflow(vendor_actor,
                        'vendor_status',
                        vendor_order,
                        NULL,
                        false,
                        'completed',
                        actual_pickup_time);
                    RAISE EXCEPTION 'Unpaid pickup completion allowed';
                EXCEPTION WHEN raise_exception THEN
                    IF SQLERRM = 'Unpaid pickup completion allowed' THEN
                        RAISE;
                    END IF;
                    END;
                    BEGIN
                        PERFORM public.delivery_workflow(vendor_actor,
                            'vendor_status', vendor_order, NULL, true, 'completed');
                        RAISE check_violation USING MESSAGE = 'Pickup completion allowed without a timestamp';
                    EXCEPTION WHEN raise_exception THEN
                        IF SQLERRM <> 'Select a valid pickup date and time' THEN
                            RAISE;
                        END IF;
                    END;
                    BEGIN
                        PERFORM public.delivery_workflow(vendor_actor,
                            'vendor_status', vendor_order, NULL, true, 'completed', now() + interval '1 day');
                        RAISE check_violation USING MESSAGE = 'Future pickup timestamp allowed';
                    EXCEPTION WHEN raise_exception THEN
                        IF SQLERRM <> 'Select a valid pickup date and time' THEN
                            RAISE;
                        END IF;
                    END;
                    IF EXISTS (SELECT 1 FROM public.orders WHERE id = order_id AND payment_status = 'paid') THEN
                        RAISE EXCEPTION 'Failed pickup completion recorded payment';
                    END IF;
                    PERFORM public.delivery_workflow(vendor_actor,
                        'vendor_status',
                        vendor_order,
                        NULL,
                        true,
                        'completed',
                        actual_pickup_time);
                    IF NOT EXISTS(SELECT 1
                        FROM public.orders
                        WHERE id = order_id
                        AND status = 'completed'
                        AND payment_status = 'paid') THEN
                        RAISE EXCEPTION 'Pickup not complete';
                    END IF;
                    IF (SELECT actual_pickup_at FROM public.vendor_orders WHERE id = vendor_order)
                        IS DISTINCT FROM actual_pickup_time THEN
                        RAISE EXCEPTION 'Actual pickup timestamp not preserved';
                    END IF;
END
$$;

SET LOCAL ROLE authenticated;

DO $$
BEGIN
    IF has_column_privilege(current_user, 'public.orders', 'payment_status', 'UPDATE')
        OR has_column_privilege(current_user, 'public.orders', 'status', 'UPDATE')
        OR has_column_privilege(current_user, 'public.vendor_orders', 'actual_pickup_at', 'UPDATE')
        OR has_table_privilege(current_user, 'public.deliveries', 'UPDATE')
        OR has_function_privilege(current_user,
            'public.delivery_workflow(uuid,text,bigint,boolean,boolean,text,timestamptz)',
            'EXECUTE') THEN
        RAISE EXCEPTION 'Client can bypass trusted workflow';

    END IF;

END
$$;

DO $$
BEGIN
    BEGIN
        UPDATE public.orders SET payment_status = 'paid' WHERE id = -1;
        RAISE EXCEPTION 'Direct payment update allowed';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;
END
$$;

ROLLBACK;
