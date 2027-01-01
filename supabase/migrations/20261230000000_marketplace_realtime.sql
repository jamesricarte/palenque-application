CREATE POLICY marketplace_recipient_broadcast ON realtime.messages
    FOR SELECT TO authenticated
    USING (
        extension = 'broadcast'
        AND topic = (SELECT realtime.topic())
        AND CASE
            WHEN topic = 'marketplace:consumer:' || (SELECT auth.uid())::text
                THEN (SELECT public.has_my_mobile_role('consumer'))
            WHEN topic = 'marketplace:vendor:' || (SELECT auth.uid())::text
                THEN (SELECT public.has_my_mobile_role('vendor')) AND EXISTS (
                    SELECT 1 FROM public.vendors
                    WHERE user_id = (SELECT auth.uid()) AND vendor_status = 'approved'
                )
            WHEN topic = 'marketplace:rider:' || (SELECT auth.uid())::text
                THEN (SELECT public.has_my_mobile_role('rider'))
            ELSE false
        END
    );

CREATE FUNCTION palenque_private.broadcast_marketplace_order_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    order_ids bigint[];
    customer_order_ids bigint[];
    vendor_order_ids bigint[];
    vendor_ids bigint[];
    buyer_ids uuid[];
    changed_delivery_ids bigint[];
    assigned_rider_ids uuid[];
    previous_pending_vendor_id bigint;
    next_pending_vendor_id bigint;
    previous_offer_id bigint;
    recipient record;
BEGIN
    IF TG_OP = 'UPDATE' AND NEW IS NOT DISTINCT FROM OLD THEN
        RETURN NULL;
    END IF;

    CASE TG_TABLE_NAME
        WHEN 'orders' THEN
            order_ids := ARRAY[OLD.id, NEW.id];
            buyer_ids := ARRAY[OLD.user_id, NEW.user_id];
        WHEN 'vendor_orders' THEN
            customer_order_ids := ARRAY[OLD.order_id, NEW.order_id];
            vendor_order_ids := ARRAY[OLD.id, NEW.id];
            vendor_ids := ARRAY[OLD.vendor_id, NEW.vendor_id];
            IF (OLD.vendor_id, OLD.status = 'pending') IS DISTINCT FROM
                (NEW.vendor_id, NEW.status = 'pending') THEN
                IF OLD.status = 'pending' THEN
                    previous_pending_vendor_id := OLD.vendor_id;
                END IF;
                IF NEW.status = 'pending' THEN
                    next_pending_vendor_id := NEW.vendor_id;
                END IF;
            END IF;
        WHEN 'order_items' THEN
            vendor_order_ids := ARRAY[OLD.vendor_order_id, NEW.vendor_order_id];
        WHEN 'deliveries' THEN
            vendor_order_ids := ARRAY[OLD.vendor_order_id, NEW.vendor_order_id];
            changed_delivery_ids := ARRAY[OLD.id, NEW.id];
            assigned_rider_ids := ARRAY[OLD.rider_id, NEW.rider_id];
            IF OLD.status = 'offered' AND OLD.rider_id IS NULL THEN
                previous_offer_id := OLD.id;
            END IF;
    END CASE;

    FOR recipient IN
        WITH affected_vendor_orders AS MATERIALIZED (
            SELECT id, order_id, vendor_id
            FROM public.vendor_orders
            WHERE id = ANY (vendor_order_ids) OR order_id = ANY (order_ids)
            UNION
            SELECT previous.id, previous.order_id, previous.vendor_id
            FROM unnest(vendor_order_ids, customer_order_ids, vendor_ids) AS previous(id, order_id, vendor_id)
            WHERE previous.vendor_id IS NOT NULL
        ),
        affected_deliveries AS MATERIALIZED (
            SELECT delivery.id, delivery.rider_id, delivery.status
            FROM affected_vendor_orders AS vendor_order
            JOIN public.deliveries AS delivery ON delivery.vendor_order_id = vendor_order.id
        ),
        affected_offers AS (
            SELECT id FROM affected_deliveries WHERE status = 'offered' AND rider_id IS NULL
            UNION
            SELECT previous_offer_id WHERE previous_offer_id IS NOT NULL
        ),
        recipients AS (
            SELECT 'consumer' AS audience, buyer.user_id, buyer.order_id AS detail_id, false AS pending_count_changed
            FROM unnest(buyer_ids, order_ids) AS buyer(user_id, order_id)
            UNION ALL
            SELECT 'consumer', customer_order.user_id, customer_order.id, false
            FROM public.orders AS customer_order
            WHERE customer_order.id = ANY (customer_order_ids)
               OR customer_order.id IN (SELECT order_id FROM affected_vendor_orders)
            UNION ALL
            SELECT 'vendor', vendor.user_id, vendor_order.id,
                vendor.id = previous_pending_vendor_id OR vendor.id = next_pending_vendor_id
            FROM affected_vendor_orders AS vendor_order
            JOIN public.vendors AS vendor ON vendor.id = vendor_order.vendor_id
            WHERE vendor.vendor_status = 'approved'
            UNION ALL
            SELECT 'rider', assignment.rider_id, assignment.delivery_id, false
            FROM unnest(assigned_rider_ids, changed_delivery_ids) AS assignment(rider_id, delivery_id)
            UNION ALL
            SELECT 'rider', rider_id, id, false FROM affected_deliveries
            UNION ALL
            SELECT 'rider', rider.user_id, offer.id, false
            FROM affected_offers AS offer
            CROSS JOIN public.rider_profiles AS rider
            WHERE rider.online AND NOT EXISTS (
                SELECT 1 FROM public.delivery_declines AS decline
                WHERE decline.delivery_id = offer.id AND decline.rider_id = rider.user_id
            )
        )
        SELECT audience, user_id, array_agg(DISTINCT detail_id ORDER BY detail_id) AS detail_ids,
            bool_or(pending_count_changed) AS pending_count_changed
        FROM recipients
        WHERE user_id IS NOT NULL AND detail_id IS NOT NULL
        GROUP BY audience, user_id
        HAVING public.has_mobile_role(user_id, audience)
    LOOP
        PERFORM realtime.send(
            jsonb_build_object('detailIds', recipient.detail_ids)
                || CASE WHEN recipient.pending_count_changed THEN '{"pendingCountChanged":true}'::jsonb
                        ELSE '{}'::jsonb END,
            'changed',
            'marketplace:' || recipient.audience || ':' || recipient.user_id::text, true);
    END LOOP;

    RETURN NULL;
END;
$$;

CREATE TRIGGER orders_broadcast_marketplace_change
    AFTER INSERT OR UPDATE OR DELETE ON public.orders
    FOR EACH ROW EXECUTE FUNCTION palenque_private.broadcast_marketplace_order_change();
CREATE TRIGGER vendor_orders_broadcast_marketplace_change
    AFTER INSERT OR UPDATE OR DELETE ON public.vendor_orders
    FOR EACH ROW EXECUTE FUNCTION palenque_private.broadcast_marketplace_order_change();
CREATE TRIGGER order_items_broadcast_marketplace_change
    AFTER INSERT OR UPDATE OR DELETE ON public.order_items
    FOR EACH ROW EXECUTE FUNCTION palenque_private.broadcast_marketplace_order_change();
CREATE TRIGGER deliveries_broadcast_marketplace_change
    AFTER INSERT OR UPDATE OR DELETE ON public.deliveries
    FOR EACH ROW EXECUTE FUNCTION palenque_private.broadcast_marketplace_order_change();

CREATE FUNCTION palenque_private.broadcast_marketplace_rider_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    rider_ids uuid[];
    rider_id uuid;
    signal jsonb;
BEGIN
    IF TG_TABLE_NAME = 'rider_profiles' THEN
        rider_ids := ARRAY[OLD.user_id, NEW.user_id];
        signal := '{"allDetails":true}'::jsonb;
    ELSE
        rider_ids := ARRAY[OLD.rider_id, NEW.rider_id];
        signal := jsonb_build_object('detailIds', ARRAY[coalesce(NEW.delivery_id, OLD.delivery_id)]);
    END IF;

    FOR rider_id IN
        SELECT DISTINCT recipient FROM unnest(rider_ids) AS recipient
        WHERE recipient IS NOT NULL AND public.has_mobile_role(recipient, 'rider')
    LOOP
        PERFORM realtime.send(signal, 'changed', 'marketplace:rider:' || rider_id::text, true);
    END LOOP;

    RETURN NULL;
END;
$$;

CREATE TRIGGER rider_profiles_broadcast_marketplace_availability
    AFTER UPDATE OF online ON public.rider_profiles
    FOR EACH ROW WHEN (OLD.online IS DISTINCT FROM NEW.online)
    EXECUTE FUNCTION palenque_private.broadcast_marketplace_rider_change();
CREATE TRIGGER delivery_declines_broadcast_marketplace_change
    AFTER INSERT OR DELETE ON public.delivery_declines
    FOR EACH ROW EXECUTE FUNCTION palenque_private.broadcast_marketplace_rider_change();

REVOKE ALL ON FUNCTION palenque_private.broadcast_marketplace_order_change(),
    palenque_private.broadcast_marketplace_rider_change()
    FROM PUBLIC, anon, authenticated, service_role, palenque_phone_pending;
