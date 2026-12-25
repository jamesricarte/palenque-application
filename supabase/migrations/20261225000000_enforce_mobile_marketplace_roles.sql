INSERT INTO public.roles (id, name)
SELECT expected.id, expected.name
FROM (VALUES (1, 'consumer'), (2, 'vendor'), (3, 'admin')) AS expected(id, name)
WHERE NOT EXISTS (SELECT 1 FROM public.roles WHERE name = expected.name)
ON CONFLICT (id) DO NOTHING;

SELECT setval(
    'public.roles_id_seq',
    GREATEST((SELECT max(id) FROM public.roles), (SELECT last_value FROM public.roles_id_seq)),
    true
);

INSERT INTO public.roles (name)
SELECT expected.name
FROM (VALUES ('consumer'), ('vendor'), ('admin')) AS expected(name)
WHERE NOT EXISTS (SELECT 1 FROM public.roles WHERE name = expected.name);

CREATE INDEX user_roles_user_id_idx ON public.user_roles (user_id);

CREATE FUNCTION palenque_private.account_roles(actor_id uuid)
RETURNS text[]
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
    SELECT ARRAY(
        SELECT DISTINCT role.name
        FROM public.user_roles AS assignment
        JOIN public.roles AS role ON role.id = assignment.role_id
        WHERE assignment.user_id = actor_id
        ORDER BY role.name
    );
$$;

CREATE FUNCTION public.get_my_roles()
RETURNS text[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT palenque_private.account_roles(auth.uid());
$$;

GRANT USAGE ON SCHEMA public TO palenque_phone_pending;
REVOKE ALL ON FUNCTION public.get_my_roles() FROM PUBLIC, anon, authenticated, service_role, palenque_phone_pending;
GRANT EXECUTE ON FUNCTION public.get_my_roles() TO authenticated, palenque_phone_pending;

CREATE FUNCTION public.has_mobile_role(actor_id uuid, required_role text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.users AS profile
        JOIN auth.users AS account ON account.id = profile.user_id
        CROSS JOIN LATERAL (SELECT palenque_private.account_roles(account.id) AS roles) AS membership
        WHERE account.id = actor_id
          AND profile.status = 'active'
          AND account.deleted_at IS NULL
          AND (account.banned_until IS NULL OR account.banned_until <= now())
          AND required_role IN ('consumer', 'vendor', 'rider')
          AND required_role = ANY (membership.roles)
          AND 'admin' <> ALL (membership.roles)
    );
$$;

CREATE FUNCTION public.has_my_mobile_role(required_role text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT public.has_mobile_role(auth.uid(), required_role);
$$;

REVOKE ALL ON FUNCTION public.has_mobile_role(uuid, text), public.has_my_mobile_role(text)
    FROM PUBLIC, anon, authenticated, service_role, palenque_phone_pending;
GRANT EXECUTE ON FUNCTION public.has_mobile_role(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.has_my_mobile_role(text) TO authenticated;

CREATE FUNCTION public.register_consumer()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    actor_id uuid := auth.uid();
BEGIN
    PERFORM pg_advisory_xact_lock(hashtextextended(actor_id::text, 0));

    IF 'admin' = ANY (palenque_private.account_roles(actor_id))
        OR NOT EXISTS (
            SELECT 1
            FROM auth.users AS account
            JOIN public.users AS profile ON profile.user_id = account.id
            WHERE account.id = actor_id
              AND account.deleted_at IS NULL
              AND (account.banned_until IS NULL OR account.banned_until <= now())
              AND account.phone_confirmed_at IS NOT NULL
              AND account.phone ~ '^\+?[1-9][0-9]{1,14}$'
              AND ltrim(account.phone, '+') = ltrim(profile.phone, '+')
              AND profile.status = 'active'
              AND coalesce(profile.first_name, '') !~ '^\s*$'
              AND coalesce(profile.last_name, '') !~ '^\s*$'
        ) THEN
        RAISE EXCEPTION 'An active, verified account with a complete profile is required.' USING ERRCODE = '42501';
    END IF;

    INSERT INTO public.user_roles (user_id, role_id)
    SELECT actor_id, role.id
    FROM public.roles AS role
    WHERE role.name = 'consumer'
      AND NOT EXISTS (
          SELECT 1 FROM public.user_roles
          WHERE user_id = actor_id AND role_id = role.id
      );
END;
$$;

REVOKE ALL ON FUNCTION public.register_consumer() FROM PUBLIC, anon, authenticated, service_role, palenque_phone_pending;
GRANT EXECUTE ON FUNCTION public.register_consumer() TO authenticated;

ALTER FUNCTION public.complete_phone_profile(text, text, text)
    SET SCHEMA palenque_private;
REVOKE ALL ON FUNCTION palenque_private.complete_phone_profile(text, text, text)
    FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.complete_phone_profile(
    first_name_input text,
    last_name_input text,
    email_input text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));

    IF 'admin' = ANY (palenque_private.account_roles(auth.uid())) THEN
        RAISE EXCEPTION 'Consumer access is unavailable for this account.' USING ERRCODE = '42501';
    END IF;

    PERFORM palenque_private.complete_phone_profile(first_name_input, last_name_input, email_input);
    PERFORM public.register_consumer();
END;
$$;

REVOKE ALL ON FUNCTION public.complete_phone_profile(text, text, text)
    FROM PUBLIC, anon, authenticated, service_role, palenque_phone_pending;
GRANT EXECUTE ON FUNCTION public.complete_phone_profile(text, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.register_rider(p_actor uuid, p_first text, p_last text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    verified_phone text;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtextextended(p_actor::text, 0));

    IF 'admin' = ANY (palenque_private.account_roles(p_actor)) THEN
        RAISE EXCEPTION 'Rider access is unavailable for this account.' USING ERRCODE = '42501';
    END IF;

    SELECT '+' || ltrim(account.phone, '+') INTO verified_phone
    FROM auth.users AS account
    WHERE account.id = p_actor
      AND account.phone_confirmed_at IS NOT NULL
      AND account.phone ~ '^\+?[1-9][0-9]{1,14}$'
      AND account.deleted_at IS NULL
      AND (account.banned_until IS NULL OR account.banned_until <= now());

    IF verified_phone IS NULL
        OR coalesce(p_first, '') ~ '^\s*$'
        OR coalesce(p_last, '') ~ '^\s*$'
        OR length(p_first) > 100
        OR length(p_last) > 100 THEN
        RAISE EXCEPTION 'Verified phone and name required' USING ERRCODE = '22023';
    END IF;

    INSERT INTO public.users AS profile(user_id, phone, first_name, last_name)
    VALUES (p_actor, verified_phone, trim(p_first), trim(p_last))
    ON CONFLICT (user_id) DO UPDATE
    SET first_name = CASE WHEN coalesce(profile.first_name, '') ~ '^\s*$' THEN EXCLUDED.first_name ELSE profile.first_name END,
        last_name = CASE WHEN coalesce(profile.last_name, '') ~ '^\s*$' THEN EXCLUDED.last_name ELSE profile.last_name END
    WHERE ltrim(profile.phone, '+') = ltrim(EXCLUDED.phone, '+')
      AND (coalesce(profile.first_name, '') ~ '^\s*$' OR coalesce(profile.last_name, '') ~ '^\s*$');

    IF NOT EXISTS (
        SELECT 1 FROM public.users
        WHERE user_id = p_actor AND status = 'active'
          AND ltrim(phone, '+') = ltrim(verified_phone, '+')
    ) THEN
        RAISE EXCEPTION 'Account unavailable' USING ERRCODE = '42501';
    END IF;

    INSERT INTO public.user_roles(user_id, role_id)
    SELECT p_actor, role.id
    FROM public.roles AS role
    WHERE role.name = 'rider'
      AND NOT EXISTS (
          SELECT 1 FROM public.user_roles
          WHERE user_id = p_actor AND role_id = role.id
      );

    INSERT INTO public.rider_profiles(user_id)
    VALUES (p_actor) ON CONFLICT DO NOTHING;
END;
$$;

CREATE FUNCTION palenque_private.assign_approved_vendor_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF 'admin' = ANY (palenque_private.account_roles(NEW.user_id)) THEN
        RAISE EXCEPTION 'Vendor access is unavailable for this account.' USING ERRCODE = '42501';
    END IF;

    INSERT INTO public.user_roles (user_id, role_id)
    SELECT NEW.user_id, role.id
    FROM public.roles AS role
    WHERE role.name = 'vendor'
      AND NOT EXISTS (
          SELECT 1 FROM public.user_roles
          WHERE user_id = NEW.user_id AND role_id = role.id
      );

    RETURN NEW;
END;
$$;

CREATE TRIGGER assign_approved_vendor_role
AFTER UPDATE OF status ON public.vendor_applications
FOR EACH ROW
WHEN (OLD.status = 'submitted' AND NEW.status = 'approved')
EXECUTE FUNCTION palenque_private.assign_approved_vendor_role();

ALTER POLICY "Consumers can read their own cart" ON public.carts
    USING ((SELECT public.has_my_mobile_role('consumer')) AND user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION ordering_private.is_order_vendor(target_order_id bigint)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT (SELECT public.has_my_mobile_role('vendor')) AND EXISTS (
        SELECT 1 FROM public.vendor_orders AS vendor_order
        JOIN public.vendors AS vendor ON vendor.id = vendor_order.vendor_id
        WHERE vendor_order.order_id = target_order_id
          AND vendor.user_id = (SELECT auth.uid())
          AND vendor.vendor_status = 'approved'
    );
$$;

ALTER POLICY "Buyers and vendors can read their orders" ON public.orders
    USING (
        ((SELECT public.has_my_mobile_role('consumer')) AND user_id = (SELECT auth.uid()))
        OR ordering_private.is_order_vendor(id)
    );

ALTER POLICY "Buyers and vendors can read their vendor orders" ON public.vendor_orders
    USING (
        ((SELECT public.has_my_mobile_role('consumer'))
            AND EXISTS (SELECT 1 FROM public.orders WHERE id = order_id AND user_id = (SELECT auth.uid())))
        OR ((SELECT public.has_my_mobile_role('vendor')) AND EXISTS (
            SELECT 1 FROM public.vendors
            WHERE id = vendor_id AND user_id = (SELECT auth.uid()) AND vendor_status = 'approved'
        ))
    );

ALTER POLICY "Approved vendors can update their order status" ON public.vendor_orders
    USING ((SELECT public.has_my_mobile_role('vendor')) AND EXISTS (
        SELECT 1 FROM public.vendors
        WHERE id = vendor_id AND user_id = (SELECT auth.uid()) AND vendor_status = 'approved'
    ))
    WITH CHECK ((SELECT public.has_my_mobile_role('vendor')) AND EXISTS (
        SELECT 1 FROM public.vendors
        WHERE id = vendor_id AND user_id = (SELECT auth.uid()) AND vendor_status = 'approved'
    ));

ALTER POLICY "Account owners can manage their addresses" ON public.addresses
    USING (owner_id = (SELECT auth.uid()) AND (
        (owner_type = 'user' AND (SELECT public.has_my_mobile_role('consumer')))
        OR (owner_type = 'vendor' AND (SELECT public.has_my_mobile_role('vendor')) AND EXISTS (
            SELECT 1 FROM public.vendors WHERE user_id = (SELECT auth.uid()) AND vendor_status = 'approved'
        ))
    ))
    WITH CHECK (owner_id = (SELECT auth.uid()) AND (
        (owner_type = 'user' AND (SELECT public.has_my_mobile_role('consumer')))
        OR (owner_type = 'vendor' AND (SELECT public.has_my_mobile_role('vendor')) AND EXISTS (
            SELECT 1 FROM public.vendors WHERE user_id = (SELECT auth.uid()) AND vendor_status = 'approved'
        ))
    ));

ALTER POLICY "Enable select for authenticated users only" ON public.vendor_applications
    USING ((SELECT public.has_my_mobile_role('consumer')) AND (SELECT auth.uid()) = user_id);

ALTER POLICY "Enable insert for authenticated users only" ON public.vendor_applications
    WITH CHECK (
        (SELECT public.has_my_mobile_role('consumer'))
        AND (SELECT auth.uid()) = user_id
        AND status = 'submitted'
        AND reviewed_at IS NULL
        AND rejected_reason IS NULL
    );

ALTER POLICY "Vendors can read their own vendor row" ON public.vendors
    USING ((SELECT public.has_my_mobile_role('vendor')) AND user_id = (SELECT auth.uid()));

ALTER POLICY "Approved vendors can read customer names on their orders" ON public.users
    USING (
        (SELECT public.has_my_mobile_role('vendor'))
        AND EXISTS (
            SELECT 1
            FROM public.orders AS purchase
            JOIN public.vendor_orders AS vendor_order ON vendor_order.order_id = purchase.id
            JOIN public.vendors AS vendor ON vendor.id = vendor_order.vendor_id
            WHERE purchase.user_id = users.user_id
              AND vendor.user_id = (SELECT auth.uid())
              AND vendor.vendor_status = 'approved'
        )
    );

ALTER POLICY "Authenticated users can read public and related products" ON public.products
    USING (
        (
            status = 'active'
            AND EXISTS (
                SELECT 1 FROM public.vendors AS vendor
                WHERE vendor.id = products.vendor_id AND vendor.vendor_status = 'approved'
            )
        )
        OR ((SELECT public.has_my_mobile_role('vendor')) AND EXISTS (
            SELECT 1 FROM public.vendors AS vendor
            WHERE vendor.id = products.vendor_id AND vendor.user_id = (SELECT auth.uid())
              AND vendor.vendor_status = 'approved'
        ))
        OR EXISTS (
            SELECT 1 FROM public.cart_items AS item
            JOIN public.carts AS cart ON cart.id = item.cart_id
            WHERE item.product_id = products.id AND cart.user_id = (SELECT auth.uid())
        )
        OR EXISTS (
            SELECT 1 FROM public.order_items AS item
            WHERE item.product_id = products.id
        )
    );

ALTER FUNCTION public.save_consumer_address(jsonb, bigint, bigint)
    SET SCHEMA palenque_private;
REVOKE ALL ON FUNCTION palenque_private.save_consumer_address(jsonb, bigint, bigint)
    FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.save_consumer_address(
    address_data jsonb,
    requested_address_id bigint DEFAULT NULL,
    confirmed_default_address_id bigint DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF NOT public.has_my_mobile_role('consumer') THEN
        RAISE EXCEPTION 'Consumer access is required to manage addresses.' USING ERRCODE = '42501';
    END IF;

    RETURN palenque_private.save_consumer_address(
        address_data, requested_address_id, confirmed_default_address_id
    );
END;
$$;

REVOKE ALL ON FUNCTION public.save_consumer_address(jsonb, bigint, bigint)
    FROM PUBLIC, anon, authenticated, service_role, palenque_phone_pending;
GRANT EXECUTE ON FUNCTION public.save_consumer_address(jsonb, bigint, bigint) TO authenticated;

ALTER FUNCTION public.change_consumer_cart(uuid, integer, bigint, integer, bigint)
    SET SCHEMA palenque_private;
REVOKE ALL ON FUNCTION palenque_private.change_consumer_cart(uuid, integer, bigint, integer, bigint)
    FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.change_consumer_cart(
    shopper_id uuid,
    requested_quantity integer,
    requested_product_id bigint DEFAULT NULL,
    requested_grams integer DEFAULT 0,
    requested_cart_item_id bigint DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF NOT public.has_mobile_role(shopper_id, 'consumer') THEN
        RAISE EXCEPTION 'Consumer access is required to manage the basket.' USING ERRCODE = '42501';
    END IF;

    RETURN palenque_private.change_consumer_cart(
        shopper_id, requested_quantity, requested_product_id, requested_grams, requested_cart_item_id
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.change_consumer_cart(uuid, integer, bigint, integer, bigint) TO service_role;

ALTER FUNCTION public.quote_consumer_order(uuid, bigint, text, bigint, integer, integer)
    SET SCHEMA palenque_private;
REVOKE ALL ON FUNCTION palenque_private.quote_consumer_order(uuid, bigint, text, bigint, integer, integer)
    FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.quote_consumer_order(
    shopper_id uuid,
    requested_vendor_id bigint,
    requested_fulfillment text,
    direct_product_id bigint DEFAULT NULL,
    direct_quantity integer DEFAULT NULL,
    direct_grams integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF NOT public.has_mobile_role(shopper_id, 'consumer') THEN
        RAISE EXCEPTION 'Consumer access is required to place an order.' USING ERRCODE = '42501';
    END IF;

    RETURN palenque_private.quote_consumer_order(
        shopper_id, requested_vendor_id, requested_fulfillment,
        direct_product_id, direct_quantity, direct_grams
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.quote_consumer_order(uuid, bigint, text, bigint, integer, integer) TO service_role;

ALTER FUNCTION public.place_consumer_order(uuid, bigint, text, bigint, uuid, text, bigint, integer, integer)
    SET SCHEMA palenque_private;
REVOKE ALL ON FUNCTION palenque_private.place_consumer_order(uuid, bigint, text, bigint, uuid, text, bigint, integer, integer)
    FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.place_consumer_order(
    shopper_id uuid,
    requested_vendor_id bigint,
    requested_fulfillment text,
    requested_address_id bigint,
    requested_checkout_key uuid,
    expected_quote_key text,
    direct_product_id bigint DEFAULT NULL,
    direct_quantity integer DEFAULT NULL,
    direct_grams integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF NOT public.has_mobile_role(shopper_id, 'consumer') THEN
        RAISE EXCEPTION 'Consumer access is required to place an order.' USING ERRCODE = '42501';
    END IF;

    RETURN palenque_private.place_consumer_order(
        shopper_id, requested_vendor_id, requested_fulfillment, requested_address_id,
        requested_checkout_key, expected_quote_key, direct_product_id, direct_quantity, direct_grams
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.place_consumer_order(uuid, bigint, text, bigint, uuid, text, bigint, integer, integer)
    TO service_role;

ALTER FUNCTION public.delivery_workflow(uuid, text, bigint, boolean, boolean, text, timestamptz)
    SET SCHEMA palenque_private;
REVOKE ALL ON FUNCTION palenque_private.delivery_workflow(uuid, text, bigint, boolean, boolean, text, timestamptz)
    FROM PUBLIC, anon, authenticated, service_role;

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
SET search_path = ''
AS $$
BEGIN
    IF NOT public.has_mobile_role(p_actor, CASE WHEN p_action LIKE 'vendor_%' THEN 'vendor' ELSE 'rider' END) THEN
        RAISE EXCEPTION 'Delivery access is required.' USING ERRCODE = '42501';
    END IF;

    RETURN palenque_private.delivery_workflow(p_actor, p_action, p_id, p_online, p_paid, p_status, p_picked_up_at);
END;
$$;

GRANT EXECUTE ON FUNCTION public.delivery_workflow(uuid, text, bigint, boolean, boolean, text, timestamptz)
    TO service_role;
