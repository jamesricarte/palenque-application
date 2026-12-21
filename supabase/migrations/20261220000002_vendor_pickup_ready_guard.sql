CREATE OR REPLACE FUNCTION public.delivery_workflow(
    p_actor uuid,
    p_action text,
    p_id bigint DEFAULT NULL,
    p_online boolean DEFAULT NULL,
    p_paid boolean DEFAULT false,
    p_status text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = '' AS $$
DECLARE
    delivery public.deliveries;
    vendor_order public.vendor_orders;
    parent_order public.orders;
BEGIN
    IF NOT EXISTS(SELECT 1
        FROM public.users u
        JOIN auth.users a ON a.id = u.user_id
        WHERE u.user_id = p_actor
        AND u.status = 'active'
        AND a.deleted_at IS NULL
        AND (a.banned_until IS NULL
        OR a.banned_until < now())) THEN
        RAISE EXCEPTION 'Account unavailable';
    END IF;
    IF p_action LIKE 'vendor_%' THEN
        SELECT vo.* INTO vendor_order
            FROM public.vendor_orders vo
            JOIN public.vendors v ON v.id = vo.vendor_id
            WHERE vo.id = p_id
            AND v.user_id = p_actor
            AND v.vendor_status = 'approved'
            FOR UPDATE OF vo;
        IF NOT FOUND THEN
            RAISE EXCEPTION 'Order unavailable';
        END IF;
        SELECT * INTO parent_order
            FROM public.orders
            WHERE id = vendor_order.order_id
            FOR UPDATE;
        IF p_action = 'vendor_paid'
            OR p_paid THEN
            IF parent_order.fulfillment <> 'pickup'
                OR parent_order.payment_method <> 'cash_on_pickup'
                OR vendor_order.status <> 'ready' THEN
                RAISE EXCEPTION 'Payment unavailable';
            END IF;
            UPDATE public.orders SET payment_status = 'paid'
                WHERE id = parent_order.id;
            parent_order.payment_status:= 'paid';
        END IF;
        IF p_action = 'vendor_status' THEN
            IF NOT ((vendor_order.status = 'pending'
                AND p_status IN ('confirmed', 'cancelled'))
                OR (vendor_order.status = 'confirmed'
                AND p_status = 'preparing')
                OR (vendor_order.status = 'preparing'
                AND p_status = 'ready')
                OR (parent_order.fulfillment = 'pickup'
                AND vendor_order.status = 'ready'
                AND p_status = 'completed'
                AND parent_order.payment_status = 'paid')) THEN
                RAISE EXCEPTION 'Order transition unavailable';
            END IF;
            UPDATE public.vendor_orders SET status = p_status::public.vendor_orders_status_enum
                WHERE id = p_id;
            IF p_status = 'completed' THEN
                UPDATE public.orders SET status = 'completed'
                    WHERE id = parent_order.id
                    AND NOT EXISTS(SELECT 1
                    FROM public.vendor_orders
                    WHERE order_id = parent_order.id
                    AND status <> 'completed');
            END IF;
        END IF;
        RETURN '{}'::jsonb;
    END IF;
    IF NOT EXISTS(SELECT 1
        FROM public.rider_profiles rp
        JOIN public.user_roles ur ON ur.user_id = rp.user_id
        JOIN public.roles r ON r.id = ur.role_id
        WHERE rp.user_id = p_actor
        AND r.name = 'rider') THEN
        RAISE EXCEPTION 'Rider account required';
    END IF;
    IF p_action = 'availability' THEN
        UPDATE public.rider_profiles SET online = p_online, updated_at = now()
            WHERE user_id = p_actor;
        RETURN '{}'::jsonb;
    END IF;
    SELECT * INTO delivery
        FROM public.deliveries
        WHERE id = p_id
        FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Delivery unavailable';
    END IF;
    SELECT * INTO vendor_order
        FROM public.vendor_orders
        WHERE id = delivery.vendor_order_id
        FOR UPDATE;
    SELECT * INTO parent_order
        FROM public.orders
        WHERE id = vendor_order.order_id
        FOR UPDATE;
    IF vendor_order.status IN ('cancelled', 'completed') THEN
        RAISE EXCEPTION 'Delivery is no longer available';
    END IF;
    IF p_action IN ('accept', 'decline') THEN
        IF delivery.rider_id IS NOT NULL
            OR delivery.status <> 'offered' THEN
            RAISE EXCEPTION 'This delivery is already accepted by another rider';
        END IF;
        IF NOT EXISTS(SELECT 1
            FROM public.rider_profiles
            WHERE user_id = p_actor
            AND online) THEN
            RAISE EXCEPTION 'Go online to accept deliveries';
        END IF;
        IF EXISTS(SELECT 1
            FROM public.delivery_declines
            WHERE delivery_id = p_id
            AND rider_id = p_actor) THEN
            RAISE EXCEPTION 'Delivery declined';
        END IF;
        IF p_action = 'accept' THEN
            UPDATE public.deliveries SET rider_id = p_actor, status = 'assigned', accepted_at = now()
                WHERE id = p_id;
        ELSE INSERT INTO public.delivery_declines
            VALUES(p_id, p_actor)
            ON CONFLICT DO NOTHING;
    END IF;
    ELSE IF delivery.rider_id IS DISTINCT
        FROM p_actor THEN
        RAISE EXCEPTION 'Delivery unavailable';
    END IF;
    IF p_action = 'paid'
        OR p_paid THEN
        IF parent_order.payment_method <> 'cash_on_delivery' THEN
            RAISE EXCEPTION 'Only cash payments can be recorded by a rider';
        END IF;
        UPDATE public.orders SET payment_status = 'paid'
            WHERE id = parent_order.id;
        parent_order.payment_status:= 'paid';
    END IF;
    IF p_action = 'pickup'
        AND delivery.status = 'assigned' THEN
        UPDATE public.deliveries SET status = 'picked_up', picked_up_at = now()
            WHERE id = p_id;
        UPDATE public.vendor_orders SET status = 'picked_up'
            WHERE id = vendor_order.id;
    ELSIF p_action = 'complete'
        AND delivery.status = 'picked_up'
        AND parent_order.payment_status = 'paid' THEN
        UPDATE public.deliveries SET status = 'delivered', delivered_at = now()
            WHERE id = p_id;
        UPDATE public.vendor_orders SET status = 'completed'
            WHERE id = vendor_order.id;
        UPDATE public.orders SET status = 'completed'
            WHERE id = parent_order.id
            AND NOT EXISTS(SELECT 1
            FROM public.vendor_orders
            WHERE order_id = parent_order.id
            AND status <> 'completed');
    ELSIF p_action <> 'paid' THEN
        RAISE EXCEPTION 'Delivery transition unavailable';
    END IF;
    END IF;
    RETURN '{}'::jsonb;
END
$$;
