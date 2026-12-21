ALTER TYPE public.vendor_orders_status_enum ADD VALUE IF NOT EXISTS 'picked_up';

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.roles WHERE name = 'rider') THEN
        PERFORM setval(
            'public.roles_id_seq',
            GREATEST(3, (SELECT max(id) FROM public.roles), (SELECT last_value FROM public.roles_id_seq)),
            true
        );
        INSERT INTO public.roles(name) VALUES ('rider');
    END IF;
END
$$;

CREATE TABLE public.rider_profiles (
    user_id uuid PRIMARY KEY REFERENCES public.users(user_id) ON DELETE CASCADE,
    online boolean NOT NULL DEFAULT false,
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.deliveries (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    vendor_order_id bigint NOT NULL UNIQUE REFERENCES public.vendor_orders(id),
    rider_id uuid REFERENCES public.rider_profiles(user_id),
    status text NOT NULL DEFAULT 'offered' CHECK(status IN ('offered', 'assigned', 'picked_up', 'delivered')),
    created_at timestamptz NOT NULL DEFAULT now(),
    accepted_at timestamptz,
    picked_up_at timestamptz,
    delivered_at timestamptz
);

CREATE TABLE public.delivery_declines (
    delivery_id bigint REFERENCES public.deliveries(id) ON DELETE CASCADE,
    rider_id uuid REFERENCES public.rider_profiles(user_id) ON DELETE CASCADE,
    PRIMARY KEY(delivery_id, rider_id)
);

ALTER TABLE public.rider_profiles ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.delivery_declines ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.rider_profiles, public.deliveries, public.delivery_declines
    FROM PUBLIC, anon, authenticated;

GRANT ALL ON public.rider_profiles, public.deliveries, public.delivery_declines TO service_role;

GRANT USAGE, SELECT ON SEQUENCE public.deliveries_id_seq TO service_role;

CREATE FUNCTION public.create_ready_delivery()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = '' AS $$
BEGIN
    IF NEW.status = 'ready'
        AND EXISTS(SELECT 1
        FROM public.orders
        WHERE id = NEW.order_id
        AND fulfillment = 'delivery') THEN
        INSERT INTO public.deliveries(vendor_order_id)
            VALUES(NEW.id)
            ON CONFLICT DO NOTHING;

    END IF;

    RETURN NEW;

END
$$;

CREATE TRIGGER create_ready_delivery AFTER INSERT
    OR UPDATE OF status ON public.vendor_orders FOR EACH ROW EXECUTE FUNCTION public.create_ready_delivery();

REVOKE ALL ON FUNCTION public.create_ready_delivery()
    FROM PUBLIC, anon, authenticated;

INSERT INTO public.deliveries(vendor_order_id) SELECT vo.id
    FROM public.vendor_orders vo
    JOIN public.orders o ON o.id = vo.order_id
    WHERE vo.status = 'ready'
    AND o.fulfillment = 'delivery'
    ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.enforce_vendor_order_status_transition()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = '' AS $$
DECLARE
    fulfillment text;
BEGIN
    IF OLD.status IS NOT DISTINCT FROM NEW.status THEN
        RETURN NEW;
    END IF;
    IF (SELECT auth.role()) = 'service_role'
        OR current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
        RETURN NEW;
    END IF;
    SELECT o.fulfillment INTO fulfillment
        FROM public.orders o
        WHERE o.id = OLD.order_id;
    IF NOT ( (OLD.status = 'pending'
        AND NEW.status IN ('confirmed', 'cancelled'))
        OR (OLD.status = 'confirmed'
        AND NEW.status = 'preparing')
        OR (OLD.status = 'preparing'
        AND NEW.status = 'ready') ) THEN
        RAISE EXCEPTION 'Use the order workflow endpoint for this transition'
            USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
END
$$;

CREATE FUNCTION public.delivery_workflow(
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
                OR vendor_order.status = 'cancelled' THEN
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
                AND vendor_order.status IN ('pending', 'confirmed', 'preparing', 'ready')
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

REVOKE ALL ON FUNCTION public.delivery_workflow(uuid, text, bigint, boolean, boolean, text)
    FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.delivery_workflow(uuid,
    text,
    bigint,
    boolean,
    boolean,
    text) TO service_role;

CREATE FUNCTION public.register_rider(p_actor uuid, p_first text, p_last text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = '' AS $$
DECLARE
    phone text;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtextextended(p_actor::text, 0));
    SELECT a.phone INTO phone
        FROM auth.users a
        WHERE a.id = p_actor
        AND a.phone_confirmed_at IS NOT NULL
        AND a.deleted_at IS NULL;
    IF phone IS NULL
        OR length(trim(p_first)) = 0
        OR length(trim(p_last)) = 0
        OR length(p_first) > 100
        OR length(p_last) > 100 THEN
        RAISE EXCEPTION 'Verified phone and name required';
    END IF;
    INSERT INTO public.users(user_id, phone, first_name, last_name)
        VALUES(p_actor, phone, trim(p_first), trim(p_last))
        ON CONFLICT(user_id) DO NOTHING;
    IF NOT EXISTS(SELECT 1
        FROM public.users
        WHERE user_id = p_actor
        AND status = 'active') THEN
        RAISE EXCEPTION 'Account unavailable';
    END IF;
    INSERT INTO public.user_roles(user_id, role_id) SELECT p_actor, id
        FROM public.roles
        WHERE name = 'rider'
        AND NOT EXISTS(SELECT 1
        FROM public.user_roles ur
        WHERE ur.user_id = p_actor
        AND ur.role_id = roles.id);
    INSERT INTO public.rider_profiles(user_id)
        VALUES(p_actor)
        ON CONFLICT DO NOTHING;
END
$$;

REVOKE ALL ON FUNCTION public.register_rider(uuid, text, text)
    FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.register_rider(uuid, text, text) TO service_role;
