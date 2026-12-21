CREATE TYPE public.deliveries_status_enum AS ENUM ('offered', 'assigned', 'picked_up', 'delivered');
CREATE TYPE public.orders_fulfillment_enum AS ENUM ('pickup', 'delivery');

ALTER TABLE public.deliveries
    DROP CONSTRAINT deliveries_status_check,
    ALTER COLUMN status DROP DEFAULT,
    ALTER COLUMN status TYPE public.deliveries_status_enum USING status::public.deliveries_status_enum,
    ALTER COLUMN status SET DEFAULT 'offered';

ALTER TABLE public.orders
    DROP CONSTRAINT orders_fulfillment_check,
    DROP CONSTRAINT orders_fulfillment_address,
    DROP CONSTRAINT orders_pickup_date_fulfillment,
    DROP CONSTRAINT orders_pickup_window_valid,
    ALTER COLUMN fulfillment DROP DEFAULT,
    ALTER COLUMN fulfillment TYPE public.orders_fulfillment_enum USING fulfillment::public.orders_fulfillment_enum,
    ALTER COLUMN fulfillment SET DEFAULT 'delivery';

ALTER TABLE public.orders
    ADD CONSTRAINT orders_fulfillment_address CHECK (
        (fulfillment = 'pickup' AND shipping_address_id IS NULL AND delivery_address_snapshot IS NULL)
        OR (fulfillment = 'delivery' AND (shipping_address_id IS NOT NULL OR delivery_address_snapshot IS NOT NULL))
    ),
    ADD CONSTRAINT orders_pickup_date_fulfillment CHECK (pickup_date IS NULL OR fulfillment = 'pickup'),
    ADD CONSTRAINT orders_pickup_window_valid CHECK (
        pickup_window IS NULL OR (
            fulfillment = 'pickup' AND pickup_window IN ('06:00-09:00', '09:00-12:00', '13:00-15:00')
        )
    );

ALTER TABLE public.vendor_orders
    ADD COLUMN actual_pickup_at timestamptz,
    ADD CONSTRAINT vendor_orders_actual_pickup_completed CHECK (actual_pickup_at IS NULL OR status = 'completed');

create or replace function public.place_consumer_order(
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
        'pending', requested_address_id, requested_fulfillment::public.orders_fulfillment_enum, (order_quote ->> 'deliveryFee')::numeric,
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

DROP FUNCTION public.delivery_workflow(uuid, text, bigint, boolean, boolean, text);

CREATE FUNCTION public.delivery_workflow(
    p_actor uuid,
    p_action text,
    p_id bigint DEFAULT NULL,
    p_online boolean DEFAULT NULL,
    p_paid boolean DEFAULT false,
    p_status text DEFAULT NULL,
    p_picked_up_at timestamptz DEFAULT NULL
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
            IF p_status = 'completed' AND (
                p_picked_up_at IS NULL
                OR NOT isfinite(p_picked_up_at)
                OR p_picked_up_at < date_trunc('minute', parent_order.created_at) AT TIME ZONE 'UTC'
                OR p_picked_up_at > clock_timestamp() + interval '5 minutes'
            ) THEN
                RAISE EXCEPTION 'Select a valid pickup date and time';
            END IF;
            UPDATE public.vendor_orders
                SET status = p_status::public.vendor_orders_status_enum,
                    actual_pickup_at = CASE WHEN p_status = 'completed' THEN p_picked_up_at END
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

REVOKE ALL ON FUNCTION public.delivery_workflow(uuid, text, bigint, boolean, boolean, text, timestamptz)
    FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.delivery_workflow(uuid, text, bigint, boolean, boolean, text, timestamptz)
    TO service_role;

NOTIFY pgrst, 'reload schema';
