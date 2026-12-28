CREATE INDEX orders_user_created_id_idx ON public.orders (user_id, created_at DESC, id DESC);
CREATE INDEX vendor_orders_order_status_idx ON public.vendor_orders (order_id, status);
CREATE INDEX vendor_orders_vendor_id_idx ON public.vendor_orders (vendor_id, id DESC);
CREATE INDEX vendor_orders_vendor_status_id_idx ON public.vendor_orders (vendor_id, status, id DESC);

CREATE INDEX products_vendor_created_id_idx ON public.products (vendor_id, created_at DESC, id DESC)
    WHERE status <> 'deleted';
CREATE INDEX products_vendor_status_created_id_idx ON public.products (vendor_id, status, created_at DESC, id DESC)
    WHERE status <> 'deleted';

CREATE INDEX deliveries_rider_id_idx ON public.deliveries (rider_id, id DESC);
CREATE INDEX deliveries_rider_status_id_idx ON public.deliveries (rider_id, status, id DESC);

CREATE FUNCTION public.list_consumer_orders(
    requested_status text,
    before_created_at timestamp without time zone DEFAULT NULL,
    before_id bigint DEFAULT NULL
)
RETURNS SETOF public.orders
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
    SELECT customer_order.*
    FROM public.orders AS customer_order
    WHERE customer_order.user_id = (SELECT auth.uid())
        AND (
            before_created_at IS NULL
            OR (customer_order.created_at, customer_order.id) < (before_created_at, before_id)
        )
        AND (
            requested_status = 'all'
            OR requested_status = (
                SELECT CASE COALESCE(
                    min(CASE vendor_order.status
                        WHEN 'pending' THEN 1
                        WHEN 'confirmed' THEN 2
                        WHEN 'preparing' THEN 3
                        WHEN 'ready' THEN 4
                        WHEN 'picked_up' THEN 5
                        WHEN 'completed' THEN 6
                        WHEN 'cancelled' THEN 7
                    END),
                    1
                )
                    WHEN 1 THEN 'pending'
                    WHEN 2 THEN 'pending'
                    WHEN 3 THEN 'preparing'
                    WHEN 4 THEN 'ready'
                    WHEN 5 THEN 'picked_up'
                    WHEN 6 THEN 'completed'
                    WHEN 7 THEN 'cancelled'
                END
                FROM public.vendor_orders AS vendor_order
                WHERE vendor_order.order_id = customer_order.id
            )
        )
    ORDER BY customer_order.created_at DESC, customer_order.id DESC
    LIMIT 21;
$$;

REVOKE ALL ON FUNCTION public.list_consumer_orders(text, timestamp without time zone, bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_consumer_orders(text, timestamp without time zone, bigint) TO authenticated;
