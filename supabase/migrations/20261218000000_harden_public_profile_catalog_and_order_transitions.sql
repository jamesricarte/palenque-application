ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    REVOKE ALL ON TABLES FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    REVOKE ALL ON SEQUENCES FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
    REVOKE ALL ON FUNCTIONS FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres
    REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

DROP POLICY "Enable read access for all users" ON public.users;

CREATE POLICY "Users can read their own profile"
    ON public.users
    FOR SELECT TO authenticated
    USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Anyone can read approved vendor profiles"
    ON public.users
    FOR SELECT TO anon, authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.vendors AS vendor
            WHERE vendor.user_id = users.user_id
              AND vendor.vendor_status = 'approved'
        )
    );

CREATE POLICY "Approved vendors can read customer names on their orders"
    ON public.users
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.orders AS purchase
            JOIN public.vendor_orders AS vendor_order
                ON vendor_order.order_id = purchase.id
            JOIN public.vendors AS vendor
                ON vendor.id = vendor_order.vendor_id
            WHERE purchase.user_id = users.user_id
              AND vendor.user_id = (SELECT auth.uid())
              AND vendor.vendor_status = 'approved'
        )
    );

REVOKE SELECT ON public.users FROM PUBLIC, anon, authenticated;
GRANT SELECT (user_id, first_name, last_name, profile_image_path)
    ON public.users TO anon, authenticated;

CREATE FUNCTION public.get_my_profile()
RETURNS SETOF public.users
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT profile.*
    FROM public.users AS profile
    WHERE profile.user_id = (SELECT auth.uid())
    LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_my_profile() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_profile() TO authenticated;

DROP POLICY "Enable read access for all users" ON public.products;

CREATE POLICY "Anyone can read active products from approved vendors"
    ON public.products
    FOR SELECT TO anon
    USING (
        status = 'active'
        AND EXISTS (
            SELECT 1
            FROM public.vendors AS vendor
            WHERE vendor.id = products.vendor_id
              AND vendor.vendor_status = 'approved'
        )
    );

CREATE POLICY "Authenticated users can read public and related products"
    ON public.products
    FOR SELECT TO authenticated
    USING (
        (
            status = 'active'
            AND EXISTS (
                SELECT 1
                FROM public.vendors AS vendor
                WHERE vendor.id = products.vendor_id
                  AND vendor.vendor_status = 'approved'
            )
        )
        OR EXISTS (
            SELECT 1
            FROM public.vendors AS vendor
            WHERE vendor.id = products.vendor_id
              AND vendor.user_id = (SELECT auth.uid())
        )
        OR EXISTS (
            SELECT 1
            FROM public.cart_items AS item
            JOIN public.carts AS cart ON cart.id = item.cart_id
            WHERE item.product_id = products.id
              AND cart.user_id = (SELECT auth.uid())
        )
        OR EXISTS (
            SELECT 1
            FROM public.order_items AS item
            JOIN public.vendor_orders AS vendor_order
                ON vendor_order.id = item.vendor_order_id
            JOIN public.orders AS purchase
                ON purchase.id = vendor_order.order_id
            WHERE item.product_id = products.id
              AND (
                  purchase.user_id = (SELECT auth.uid())
                  OR EXISTS (
                      SELECT 1
                      FROM public.vendors AS vendor
                      WHERE vendor.id = vendor_order.vendor_id
                        AND vendor.user_id = (SELECT auth.uid())
                  )
              )
        )
    );

DROP POLICY "Enable read access for all users" ON public.vendors;

CREATE POLICY "Anyone can read approved vendors"
    ON public.vendors
    FOR SELECT TO anon, authenticated
    USING (vendor_status = 'approved');

CREATE POLICY "Vendors can read their own vendor row"
    ON public.vendors
    FOR SELECT TO authenticated
    USING (user_id = (SELECT auth.uid()));

CREATE FUNCTION public.enforce_vendor_order_status_transition()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF OLD.status IS NOT DISTINCT FROM NEW.status THEN
        RETURN NEW;
    END IF;

    IF (SELECT auth.role()) = 'service_role'
        OR current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
        RETURN NEW;
    END IF;

    IF NOT (
        (OLD.status = 'pending' AND NEW.status IN ('confirmed', 'cancelled'))
        OR (OLD.status = 'confirmed' AND NEW.status = 'preparing')
        OR (OLD.status = 'preparing' AND NEW.status = 'ready')
        OR (OLD.status = 'ready' AND NEW.status = 'completed')
    ) THEN
        RAISE EXCEPTION 'Vendor order status transition from % to % is not allowed.',
            OLD.status, NEW.status
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_vendor_order_status_transition()
    FROM PUBLIC, anon, authenticated;

CREATE TRIGGER enforce_vendor_order_status_transition
    BEFORE UPDATE OF status ON public.vendor_orders
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_vendor_order_status_transition();
