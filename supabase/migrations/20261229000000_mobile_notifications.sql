CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

REVOKE ALL ON TABLE net.http_request_queue FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE public.notifications (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    audience text NOT NULL CHECK (audience IN ('consumer', 'vendor', 'rider')),
    type text NOT NULL,
    event_key text NOT NULL,
    entity_id bigint CHECK (entity_id > 0),
    title text NOT NULL,
    body text NOT NULL,
    read_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    UNIQUE (user_id, event_key)
);

CREATE INDEX notifications_user_audience_id_idx
    ON public.notifications (user_id, audience, id DESC);
CREATE INDEX notifications_unread_user_audience_id_idx
    ON public.notifications (user_id, audience, id DESC)
    WHERE read_at IS NULL;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.notifications FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON SEQUENCE public.notifications_id_seq FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, UPDATE (read_at) ON public.notifications TO authenticated;

CREATE POLICY notifications_recipient_select ON public.notifications FOR SELECT TO authenticated
    USING (user_id = (SELECT auth.uid()) AND public.has_my_mobile_role(audience));
CREATE POLICY notifications_recipient_read_update ON public.notifications FOR UPDATE TO authenticated
    USING (user_id = (SELECT auth.uid()) AND public.has_my_mobile_role(audience))
    WITH CHECK (user_id = (SELECT auth.uid()) AND public.has_my_mobile_role(audience));

CREATE POLICY notifications_recipient_broadcast ON realtime.messages FOR SELECT TO authenticated
    USING (extension = 'broadcast' AND (SELECT realtime.topic()) = 'notifications:' || (SELECT auth.uid())::text);

CREATE TABLE palenque_private.mobile_push_devices (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    installation_id uuid NOT NULL,
    installation_secret_hash bytea NOT NULL,
    application text NOT NULL CHECK (application IN ('mobile', 'rider')),
    platform text NOT NULL DEFAULT 'android' CHECK (platform = 'android'),
    eas_project_id uuid NOT NULL,
    expo_push_token text NOT NULL UNIQUE CHECK (expo_push_token ~ '^(ExponentPushToken|ExpoPushToken)\[[A-Za-z0-9_-]{16,128}\]$'),
    revision uuid NOT NULL DEFAULT gen_random_uuid(),
    active boolean NOT NULL DEFAULT true,
    updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    UNIQUE (application, installation_id)
);

CREATE INDEX mobile_push_devices_active_user_idx
    ON palenque_private.mobile_push_devices (user_id, application) WHERE active;

CREATE TABLE palenque_private.mobile_push_deliveries (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    notification_id bigint NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
    device_id bigint NOT NULL REFERENCES palenque_private.mobile_push_devices(id) ON DELETE CASCADE,
    device_revision uuid NOT NULL,
    status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'receipt_pending', 'accepted', 'failed', 'expired', 'unknown', 'cancelled')),
    attempts integer NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 6),
    next_attempt_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    expires_at timestamptz NOT NULL,
    lease_until timestamptz,
    claim_token uuid,
    last_error text,
    created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    expo_ticket_id text,
    expo_ticket_at timestamptz,
    UNIQUE (notification_id, device_id),
    CHECK ((claim_token IS NULL) = (lease_until IS NULL)),
    CHECK ((expo_ticket_id IS NULL) = (expo_ticket_at IS NULL)),
    CHECK (status <> 'receipt_pending' OR expo_ticket_id IS NOT NULL)
);

CREATE INDEX mobile_push_deliveries_due_idx
    ON palenque_private.mobile_push_deliveries (next_attempt_at, id)
    WHERE status IN ('pending', 'receipt_pending');
CREATE INDEX mobile_push_deliveries_device_idx ON palenque_private.mobile_push_deliveries (device_id);

CREATE TABLE palenque_private.mobile_push_wakeup (
    singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
    requested_at timestamptz NOT NULL
);

ALTER TABLE palenque_private.mobile_push_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE palenque_private.mobile_push_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE palenque_private.mobile_push_wakeup ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON palenque_private.mobile_push_devices, palenque_private.mobile_push_deliveries,
    palenque_private.mobile_push_wakeup FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON SEQUENCE palenque_private.mobile_push_devices_id_seq,
    palenque_private.mobile_push_deliveries_id_seq FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION palenque_private.wake_mobile_push_worker()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    worker_url text;
    worker_secret text;
BEGIN
    IF NOT pg_try_advisory_xact_lock(hashtextextended('palenque.mobile-push-worker', 0)) OR EXISTS (
        SELECT 1
        FROM palenque_private.mobile_push_wakeup
        WHERE requested_at > clock_timestamp() - interval '1 second'
    ) OR NOT EXISTS (
        SELECT 1
        FROM palenque_private.mobile_push_deliveries
        WHERE status IN ('pending', 'receipt_pending')
          AND next_attempt_at <= clock_timestamp()
          AND (lease_until IS NULL OR lease_until <= clock_timestamp())
    ) THEN
        RETURN;
    END IF;

    SELECT decrypted_secret INTO worker_url FROM vault.decrypted_secrets WHERE name = 'mobile_push_worker_url';
    SELECT decrypted_secret INTO worker_secret FROM vault.decrypted_secrets WHERE name = 'mobile_push_worker_secret';

    IF nullif(worker_url, '') IS NULL OR nullif(worker_secret, '') IS NULL THEN
        RETURN;
    END IF;

    PERFORM net.http_post(
        url := worker_url,
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-worker-secret', worker_secret),
        timeout_milliseconds := 30000
    );

    INSERT INTO palenque_private.mobile_push_wakeup (requested_at) VALUES (clock_timestamp())
    ON CONFLICT (singleton) DO UPDATE SET requested_at = EXCLUDED.requested_at;
EXCEPTION
    WHEN OTHERS THEN
        RAISE WARNING 'Mobile push worker wakeup could not be queued (%).', SQLSTATE;
END;
$$;

CREATE FUNCTION palenque_private.wake_on_mobile_push_jobs()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM inserted_jobs) THEN
        PERFORM palenque_private.wake_mobile_push_worker();
    END IF;
    RETURN NULL;
END;
$$;

CREATE TRIGGER mobile_push_jobs_wakeup
    AFTER INSERT ON palenque_private.mobile_push_deliveries
    REFERENCING NEW TABLE AS inserted_jobs
    FOR EACH STATEMENT EXECUTE FUNCTION palenque_private.wake_on_mobile_push_jobs();

SELECT cron.schedule(
    'palenque-mobile-push-worker',
    '* * * * *',
    'SELECT palenque_private.wake_mobile_push_worker()'
);

CREATE FUNCTION palenque_private.queue_notification_pushes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO palenque_private.mobile_push_deliveries (notification_id, device_id, device_revision, expires_at)
    SELECT notification.id, device.id, device.revision,
        notification.created_at + CASE notification.audience
            WHEN 'rider' THEN interval '15 minutes'
            ELSE interval '24 hours'
        END
    FROM inserted_notifications AS notification
    JOIN palenque_private.mobile_push_devices AS device
      ON device.user_id = notification.user_id
     AND device.active
     AND device.application = CASE notification.audience WHEN 'rider' THEN 'rider' ELSE 'mobile' END;
    RETURN NULL;
END;
$$;

CREATE TRIGGER notifications_queue_mobile_pushes
    AFTER INSERT ON public.notifications
    REFERENCING NEW TABLE AS inserted_notifications
    FOR EACH STATEMENT EXECUTE FUNCTION palenque_private.queue_notification_pushes();

CREATE FUNCTION palenque_private.broadcast_notification_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    PERFORM realtime.send('{}'::jsonb, 'changed', 'notifications:' || NEW.user_id::text, true);
    RETURN NULL;
END;
$$;

CREATE TRIGGER notifications_broadcast_insert
    AFTER INSERT ON public.notifications
    FOR EACH ROW EXECUTE FUNCTION palenque_private.broadcast_notification_change();

CREATE TRIGGER notifications_broadcast_read
    AFTER UPDATE OF read_at ON public.notifications
    FOR EACH ROW WHEN (OLD.read_at IS DISTINCT FROM NEW.read_at)
    EXECUTE FUNCTION palenque_private.broadcast_notification_change();

CREATE FUNCTION palenque_private.cancel_replaced_mobile_push_jobs()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    UPDATE palenque_private.mobile_push_deliveries
    SET status = 'cancelled', lease_until = NULL, claim_token = NULL,
        last_error = 'RegistrationReplaced'
    WHERE device_id = OLD.id AND device_revision = OLD.revision AND status = 'pending';
    RETURN NULL;
END;
$$;

CREATE TRIGGER mobile_push_devices_cancel_replaced_jobs
    AFTER UPDATE OF revision ON palenque_private.mobile_push_devices
    FOR EACH ROW WHEN (OLD.revision IS DISTINCT FROM NEW.revision)
    EXECUTE FUNCTION palenque_private.cancel_replaced_mobile_push_jobs();

CREATE FUNCTION public.register_mobile_push_device(
    installation_id uuid, installation_secret uuid, expo_push_token text, application text, eas_project_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    actor_id uuid := auth.uid();
    proof_hash bytea := sha256(convert_to(installation_secret::text, 'UTF8'));
BEGIN
    IF register_mobile_push_device.application IS NULL OR register_mobile_push_device.application NOT IN ('mobile', 'rider')
        OR register_mobile_push_device.installation_id IS NULL OR register_mobile_push_device.installation_secret IS NULL
        OR register_mobile_push_device.eas_project_id IS NULL OR register_mobile_push_device.expo_push_token IS NULL
        OR register_mobile_push_device.expo_push_token !~ '^(ExponentPushToken|ExpoPushToken)\[[A-Za-z0-9_-]{16,128}\]$'
    THEN
        RAISE EXCEPTION 'Invalid mobile push registration' USING ERRCODE = '22023';
    END IF;

    IF NOT (
        (register_mobile_push_device.application = 'rider' AND public.has_mobile_role(actor_id, 'rider'))
        OR (register_mobile_push_device.application = 'mobile' AND (
            public.has_mobile_role(actor_id, 'consumer') OR public.has_mobile_role(actor_id, 'vendor')
        ))
    ) THEN
        RAISE EXCEPTION 'Mobile push registration is unavailable' USING ERRCODE = '42501';
    END IF;

    INSERT INTO palenque_private.mobile_push_devices AS device (
        user_id, installation_id, installation_secret_hash, application, expo_push_token, eas_project_id
    )
    VALUES (actor_id, register_mobile_push_device.installation_id, proof_hash, register_mobile_push_device.application,
        register_mobile_push_device.expo_push_token, register_mobile_push_device.eas_project_id)
    ON CONFLICT ON CONSTRAINT mobile_push_devices_application_installation_id_key DO UPDATE
    SET user_id = EXCLUDED.user_id, expo_push_token = EXCLUDED.expo_push_token,
        eas_project_id = EXCLUDED.eas_project_id, active = true, updated_at = clock_timestamp(),
        revision = CASE
            WHEN device.active AND (device.user_id, device.expo_push_token, device.eas_project_id) =
                (EXCLUDED.user_id, EXCLUDED.expo_push_token, EXCLUDED.eas_project_id)
            THEN device.revision
            ELSE gen_random_uuid()
        END
    WHERE device.installation_secret_hash = proof_hash
      AND (NOT device.active OR device.user_id = actor_id);

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Mobile push registration is unavailable' USING ERRCODE = '42501';
    END IF;
EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'Mobile push registration is unavailable' USING ERRCODE = '42501';
END;
$$;

CREATE FUNCTION public.unregister_mobile_push_device(installation_id uuid, installation_secret uuid, application text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    UPDATE palenque_private.mobile_push_devices AS device
    SET active = false, revision = gen_random_uuid(), updated_at = clock_timestamp()
    WHERE device.user_id = auth.uid()
      AND device.application = unregister_mobile_push_device.application
      AND device.installation_id = unregister_mobile_push_device.installation_id
      AND device.installation_secret_hash = sha256(convert_to(installation_secret::text, 'UTF8'))
      AND device.active;
END;
$$;

CREATE FUNCTION public.claim_mobile_push_deliveries(batch_size integer DEFAULT 20)
RETURNS TABLE (
    delivery_id bigint, lease_token uuid, attempts integer, mode text, notification_id bigint,
    notification_type text, title text, body text, expo_push_token text, expires_at timestamptz,
    expo_ticket_id text, expo_ticket_at timestamptz, device_id bigint, project_id uuid, application text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    WITH exhausted AS (
        SELECT job.id,
            CASE
                WHEN job.status = 'receipt_pending' THEN 'unknown'
                WHEN job.expires_at <= statement_timestamp() THEN 'expired'
                ELSE 'failed'
            END AS final_status
        FROM palenque_private.mobile_push_deliveries AS job
        WHERE job.status IN ('pending', 'receipt_pending')
          AND job.next_attempt_at <= statement_timestamp()
          AND (job.lease_until IS NULL OR job.lease_until <= statement_timestamp())
          AND (
              (job.status = 'pending' AND (job.expires_at <= statement_timestamp() OR job.attempts >= 6))
              OR (job.status = 'receipt_pending' AND job.expo_ticket_at + interval '24 hours' <= statement_timestamp())
          )
        ORDER BY job.next_attempt_at, job.id
        LIMIT 64
        FOR UPDATE OF job SKIP LOCKED
    )
    UPDATE palenque_private.mobile_push_deliveries AS job
    SET status = exhausted.final_status, lease_until = NULL, claim_token = NULL,
        last_error = coalesce(job.last_error, CASE exhausted.final_status
            WHEN 'unknown' THEN 'ReceiptExpired'
            WHEN 'failed' THEN 'SendAttemptsExhausted'
            ELSE 'NotificationExpired'
        END)
    FROM exhausted
    WHERE job.id = exhausted.id;

    RETURN QUERY
    WITH due AS (
        SELECT job.id
        FROM palenque_private.mobile_push_deliveries AS job
        WHERE job.status IN ('pending', 'receipt_pending')
          AND job.next_attempt_at <= statement_timestamp()
          AND (job.lease_until IS NULL OR job.lease_until <= statement_timestamp())
          AND (
              (job.status = 'pending' AND job.expires_at > statement_timestamp() AND job.attempts < 6)
              OR (job.status = 'receipt_pending' AND job.expo_ticket_at + interval '24 hours' > statement_timestamp())
          )
        ORDER BY job.next_attempt_at, job.id
        LIMIT least(greatest(coalesce(batch_size, 20), 1), 50)
        FOR UPDATE OF job SKIP LOCKED
    ), claimed AS (
        UPDATE palenque_private.mobile_push_deliveries AS job
        SET claim_token = gen_random_uuid(), lease_until = statement_timestamp() + interval '2 minutes',
            attempts = job.attempts + (job.status = 'pending')::integer
        FROM due
        WHERE job.id = due.id
        RETURNING job.*
    )
    SELECT job.id, job.claim_token, job.attempts,
        CASE job.status WHEN 'pending' THEN 'send' ELSE 'receipt' END,
        notification.id, notification.type, notification.title, notification.body,
        device.expo_push_token, job.expires_at, job.expo_ticket_id, job.expo_ticket_at,
        device.id, device.eas_project_id, device.application
    FROM claimed AS job
    JOIN public.notifications AS notification ON notification.id = job.notification_id
    JOIN palenque_private.mobile_push_devices AS device ON device.id = job.device_id;
END;
$$;

CREATE FUNCTION public.verify_mobile_push_delivery(delivery_id bigint, lease_token uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM palenque_private.mobile_push_deliveries AS job
        JOIN public.notifications AS notification ON notification.id = job.notification_id
        JOIN palenque_private.mobile_push_devices AS device
          ON device.id = job.device_id
         AND device.user_id = notification.user_id
         AND device.revision = job.device_revision
         AND device.active
        WHERE job.id = delivery_id AND job.claim_token = lease_token
          AND job.lease_until > statement_timestamp() AND job.expires_at > statement_timestamp()
          AND job.status = 'pending'
          AND public.has_mobile_role(notification.user_id, notification.audience)
          AND (
              notification.type <> 'rider_delivery_offer' OR EXISTS (
                  SELECT 1
                  FROM public.deliveries AS delivery
                  JOIN public.vendor_orders AS vendor_order ON vendor_order.id = delivery.vendor_order_id
                  JOIN public.rider_profiles AS rider ON rider.user_id = notification.user_id AND rider.online
                  WHERE delivery.id = notification.entity_id AND delivery.status = 'offered'
                    AND vendor_order.status = 'ready'
                    AND NOT EXISTS (
                        SELECT 1 FROM public.delivery_declines AS decline
                        WHERE decline.delivery_id = delivery.id AND decline.rider_id = rider.user_id
                    )
              )
          )
    );
$$;

CREATE FUNCTION public.finish_mobile_push_delivery(
    delivery_id bigint, lease_token uuid, result_status text,
    next_attempt_at timestamptz DEFAULT NULL, ticket_id text DEFAULT NULL, error_code text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    leased_job palenque_private.mobile_push_deliveries%ROWTYPE;
    final_status text := result_status;
    retry_at timestamptz := next_attempt_at;
BEGIN
    IF result_status IS NULL OR result_status NOT IN (
        'pending', 'receipt_pending', 'accepted', 'failed', 'expired', 'unknown', 'invalid_device', 'cancelled'
    ) THEN
        RAISE EXCEPTION 'Invalid mobile push result' USING ERRCODE = '22023';
    END IF;

    IF result_status = 'invalid_device' THEN
        PERFORM device.id
        FROM palenque_private.mobile_push_devices AS device
        JOIN palenque_private.mobile_push_deliveries AS job ON job.device_id = device.id
        WHERE job.id = delivery_id
        FOR UPDATE OF device;
    END IF;

    SELECT job.* INTO leased_job
    FROM palenque_private.mobile_push_deliveries AS job
    WHERE job.id = delivery_id AND job.claim_token = lease_token AND job.lease_until > statement_timestamp()
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN false;
    END IF;

    IF result_status = 'invalid_device' THEN
        UPDATE palenque_private.mobile_push_devices
        SET active = false, revision = gen_random_uuid(), updated_at = clock_timestamp()
        WHERE id = leased_job.device_id AND revision = leased_job.device_revision;
        final_status := 'failed';
    ELSIF result_status = 'pending' THEN
        retry_at := greatest(retry_at, statement_timestamp());
        IF retry_at >= leased_job.expires_at THEN
            final_status := 'expired';
        ELSIF leased_job.attempts >= 6 THEN
            final_status := 'failed';
        END IF;
    ELSIF result_status = 'receipt_pending' THEN
        IF nullif(ticket_id, '') IS NULL AND leased_job.expo_ticket_id IS NULL THEN
            RAISE EXCEPTION 'Expo push ticket required' USING ERRCODE = '22023';
        END IF;
        retry_at := least(
            greatest(coalesce(retry_at, statement_timestamp() + interval '15 minutes'), statement_timestamp()),
            coalesce(leased_job.expo_ticket_at, statement_timestamp()) + interval '24 hours'
        );
    END IF;

    UPDATE palenque_private.mobile_push_deliveries
    SET status = final_status,
        next_attempt_at = coalesce(retry_at, leased_job.next_attempt_at),
        lease_until = NULL,
        claim_token = NULL,
        last_error = left(error_code, 120),
        expo_ticket_id = CASE WHEN final_status = 'pending' THEN NULL ELSE coalesce(ticket_id, leased_job.expo_ticket_id) END,
        expo_ticket_at = CASE WHEN final_status = 'pending' THEN NULL
            WHEN ticket_id IS NOT NULL THEN coalesce(leased_job.expo_ticket_at, statement_timestamp())
            ELSE leased_job.expo_ticket_at
        END
    WHERE id = leased_job.id;

    RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.register_mobile_push_device(uuid, uuid, text, text, uuid),
    public.unregister_mobile_push_device(uuid, uuid, text),
    public.claim_mobile_push_deliveries(integer),
    public.verify_mobile_push_delivery(bigint, uuid),
    public.finish_mobile_push_delivery(bigint, uuid, text, timestamptz, text, text)
    FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.register_mobile_push_device(uuid, uuid, text, text, uuid),
    public.unregister_mobile_push_device(uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_mobile_push_deliveries(integer),
    public.verify_mobile_push_delivery(bigint, uuid),
    public.finish_mobile_push_delivery(bigint, uuid, text, timestamptz, text, text) TO service_role;

CREATE FUNCTION palenque_private.notify_mobile_account(
    target_user uuid, target_role text, notification_type text, notification_key text, related_id bigint,
    notification_title text, notification_body text
)
RETURNS void
LANGUAGE sql
SET search_path = ''
AS $$
    INSERT INTO public.notifications (user_id, audience, type, event_key, entity_id, title, body)
    SELECT target_user, target_role, notification_type, notification_key, related_id, notification_title, notification_body
    WHERE public.has_mobile_role(target_user, target_role)
    ON CONFLICT (user_id, event_key) DO NOTHING;
$$;

CREATE FUNCTION palenque_private.notify_consumer_welcome()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM public.roles WHERE id = NEW.role_id AND name = 'consumer') THEN
        PERFORM palenque_private.notify_mobile_account(
            NEW.user_id, 'consumer', 'account_welcome', 'account:welcome', NULL,
            'Welcome to Palenque!', 'Your account is ready. Explore products from your local markets.'
        );
    END IF;
    RETURN NULL;
END;
$$;

CREATE TRIGGER notifications_consumer_welcome
    AFTER INSERT ON public.user_roles
    FOR EACH ROW EXECUTE FUNCTION palenque_private.notify_consumer_welcome();

CREATE FUNCTION palenque_private.notify_consumer_auth_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    change_key text := pg_current_xact_id()::text;
BEGIN
    IF NEW.deleted_at IS NOT NULL OR NOT public.has_mobile_role(NEW.id, 'consumer') THEN
        RETURN NULL;
    END IF;

    IF NEW.recovery_sent_at IS NOT NULL AND NEW.recovery_sent_at IS DISTINCT FROM OLD.recovery_sent_at THEN
        PERFORM palenque_private.notify_mobile_account(
            NEW.id, 'consumer', 'account_password_reset_requested', 'account:recovery:' || change_key, NULL,
            'Password reset requested', 'A password reset was requested for your Palenque account.'
        );
    END IF;

    IF nullif(NEW.encrypted_password, '') IS DISTINCT FROM nullif(OLD.encrypted_password, '')
        AND nullif(NEW.encrypted_password, '') IS NOT NULL THEN
        PERFORM palenque_private.notify_mobile_account(
            NEW.id, 'consumer', 'account_password_changed', 'account:password:' || change_key, NULL,
            'Password updated', 'The password for your Palenque account changed.'
        );
    END IF;

    IF nullif(NEW.email, '') IS DISTINCT FROM nullif(OLD.email, '') AND NEW.email_confirmed_at IS NOT NULL THEN
        PERFORM palenque_private.notify_mobile_account(
            NEW.id, 'consumer', 'account_email_changed', 'account:email:' || change_key, NULL,
            'Email updated', 'The verified email for your Palenque account changed.'
        );
    END IF;

    IF nullif(NEW.phone, '') IS DISTINCT FROM nullif(OLD.phone, '') AND NEW.phone_confirmed_at IS NOT NULL THEN
        PERFORM palenque_private.notify_mobile_account(
            NEW.id, 'consumer', 'account_phone_changed', 'account:phone:' || change_key, NULL,
            'Mobile number updated', 'The verified mobile number for your Palenque account changed.'
        );
    END IF;
    RETURN NULL;
END;
$$;

CREATE TRIGGER notifications_consumer_auth_change
    AFTER UPDATE OF encrypted_password, recovery_sent_at, email, phone ON auth.users
    FOR EACH ROW EXECUTE FUNCTION palenque_private.notify_consumer_auth_change();

CREATE FUNCTION palenque_private.notify_consumer_order_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    notification_title text;
    notification_body text;
BEGIN
    IF TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status THEN
        notification_title := CASE NEW.status
            WHEN 'pending_payment' THEN 'Order placed'
            WHEN 'paid' THEN 'Order paid'
            WHEN 'completed' THEN CASE WHEN NEW.fulfillment = 'delivery' THEN 'Order delivered' ELSE 'Order completed' END
            WHEN 'cancelled' THEN 'Order cancelled'
        END;
        notification_body := CASE NEW.status
            WHEN 'pending_payment' THEN 'We received your order. You can follow its progress in Palenque.'
            WHEN 'paid' THEN 'Payment for your order was recorded.'
            WHEN 'completed' THEN CASE WHEN NEW.fulfillment = 'delivery'
                THEN 'Your order has arrived.' ELSE 'Your pickup order is complete.' END
            WHEN 'cancelled' THEN 'Your order was cancelled. Open Palenque to see the order details.'
        END;
        PERFORM palenque_private.notify_mobile_account(
            NEW.user_id, 'consumer', 'order_status', 'order:' || NEW.id || ':status:' || NEW.status::text,
            NEW.id, notification_title, notification_body
        );
    END IF;

    IF TG_OP = 'UPDATE' AND NEW.payment_status IS DISTINCT FROM OLD.payment_status THEN
        notification_title := CASE NEW.payment_status
            WHEN 'pending' THEN 'Payment pending'
            WHEN 'paid' THEN 'Order paid'
            WHEN 'failed' THEN 'Payment failed'
            WHEN 'refunded' THEN 'Order refunded'
        END;
        notification_body := CASE NEW.payment_status
            WHEN 'pending' THEN 'Payment for your order is pending.'
            WHEN 'paid' THEN 'Payment for your order was recorded.'
            WHEN 'failed' THEN 'Payment for your order could not be completed.'
            WHEN 'refunded' THEN 'A refund was recorded for your order.'
        END;
        PERFORM palenque_private.notify_mobile_account(
            NEW.user_id, 'consumer', 'order_status',
            'order:' || NEW.id || CASE WHEN NEW.payment_status = 'paid' THEN ':status:' ELSE ':payment:' END
                || NEW.payment_status::text,
            NEW.id, notification_title, notification_body
        );
    END IF;
    RETURN NULL;
END;
$$;

CREATE TRIGGER notifications_consumer_order_status
    AFTER INSERT OR UPDATE OF status, payment_status ON public.orders
    FOR EACH ROW EXECUTE FUNCTION palenque_private.notify_consumer_order_status();

CREATE FUNCTION palenque_private.notify_vendor_order_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    vendor_account uuid;
    parent_order public.orders%ROWTYPE;
    notification_key text;
    notification_title text;
    notification_body text;
BEGIN
    IF TG_OP = 'INSERT' THEN
        SELECT vendor.user_id INTO vendor_account
        FROM public.vendors AS vendor
        WHERE vendor.id = NEW.vendor_id AND vendor.vendor_status = 'approved';

        PERFORM palenque_private.notify_mobile_account(
            vendor_account, 'vendor', 'vendor_new_order', 'vendor-order:' || NEW.id || ':new', NEW.id,
            'New order', 'A customer placed an order from your store.'
        );
        RETURN NULL;
    END IF;

    IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
        RETURN NULL;
    END IF;

    SELECT parent.* INTO parent_order FROM public.orders AS parent WHERE parent.id = NEW.order_id;
    notification_key := CASE WHEN NEW.status IN ('completed', 'cancelled') AND NOT EXISTS (
        SELECT 1 FROM public.vendor_orders AS sibling WHERE sibling.order_id = NEW.order_id AND sibling.id <> NEW.id
    ) THEN 'order:' || NEW.order_id || ':status:' || NEW.status::text
        ELSE 'vendor-order:' || NEW.id || ':status:' || NEW.status::text
    END;
    notification_title := CASE NEW.status
        WHEN 'pending' THEN 'Order pending'
        WHEN 'confirmed' THEN 'Order confirmed'
        WHEN 'preparing' THEN 'Order being prepared'
        WHEN 'ready' THEN CASE WHEN parent_order.fulfillment = 'delivery'
            THEN 'Order ready for a rider' ELSE 'Order ready for pickup' END
        WHEN 'picked_up' THEN 'Order on the way'
        WHEN 'completed' THEN CASE WHEN parent_order.fulfillment = 'delivery'
            THEN 'Order delivered' ELSE 'Order completed' END
        WHEN 'cancelled' THEN 'Order cancelled'
    END;
    notification_body := CASE NEW.status
        WHEN 'pending' THEN 'Your order is waiting for the store to confirm it.'
        WHEN 'confirmed' THEN 'The store confirmed your order.'
        WHEN 'preparing' THEN 'The store is preparing your order.'
        WHEN 'ready' THEN CASE WHEN parent_order.fulfillment = 'delivery'
            THEN 'Your order is ready for a rider to pick it up.' ELSE 'You can now collect your order from the store.' END
        WHEN 'picked_up' THEN 'A rider picked up your order and is on the way.'
        WHEN 'completed' THEN CASE WHEN parent_order.fulfillment = 'delivery'
            THEN 'Your order has arrived.' ELSE 'Your pickup order is complete.' END
        WHEN 'cancelled' THEN 'Your order was cancelled. Open Palenque to see the order details.'
    END;
    PERFORM palenque_private.notify_mobile_account(
        parent_order.user_id, 'consumer', 'order_status', notification_key, NEW.order_id,
        notification_title, notification_body
    );
    RETURN NULL;
END;
$$;

CREATE TRIGGER notifications_vendor_order_status
    AFTER INSERT OR UPDATE OF status ON public.vendor_orders
    FOR EACH ROW EXECUTE FUNCTION palenque_private.notify_vendor_order_status();

CREATE FUNCTION palenque_private.notify_delivery_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    vendor_account uuid;
    consumer_account uuid;
    parent_order_id bigint;
BEGIN
    IF TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN
        RETURN NULL;
    END IF;

    IF NEW.status = 'offered' AND NEW.rider_id IS NULL THEN
        INSERT INTO public.notifications (user_id, audience, type, event_key, entity_id, title, body)
        SELECT rider.user_id, 'rider', 'rider_delivery_offer', 'delivery:' || NEW.id || ':offered', NEW.id,
            'New delivery request', 'A delivery is available. Open Palenque Rider to view the request.'
        FROM public.rider_profiles AS rider
        WHERE rider.online AND public.has_mobile_role(rider.user_id, 'rider')
          AND NOT EXISTS (
              SELECT 1 FROM public.delivery_declines AS decline
              WHERE decline.delivery_id = NEW.id AND decline.rider_id = rider.user_id
          )
        ON CONFLICT (user_id, event_key) DO NOTHING;
        RETURN NULL;
    END IF;

    IF NEW.status NOT IN ('assigned', 'delivered') THEN
        RETURN NULL;
    END IF;

    SELECT vendor.user_id, parent.user_id, parent.id INTO vendor_account, consumer_account, parent_order_id
    FROM public.vendor_orders AS vendor_order
    JOIN public.vendors AS vendor ON vendor.id = vendor_order.vendor_id AND vendor.vendor_status = 'approved'
    JOIN public.orders AS parent ON parent.id = vendor_order.order_id AND parent.fulfillment = 'delivery'
    WHERE vendor_order.id = NEW.vendor_order_id;

    IF NEW.status = 'assigned' THEN
        PERFORM palenque_private.notify_mobile_account(
            vendor_account, 'vendor', 'vendor_delivery_assigned', 'delivery:' || NEW.id || ':vendor-assigned',
            NEW.vendor_order_id, 'Rider accepted delivery', 'A rider accepted the delivery and will collect the order.'
        );
        PERFORM palenque_private.notify_mobile_account(
            consumer_account, 'consumer', 'order_status', 'delivery:' || NEW.id || ':consumer-assigned',
            parent_order_id, 'Rider assigned', 'A rider accepted the delivery for your order.'
        );
    ELSE
        PERFORM palenque_private.notify_mobile_account(
            vendor_account, 'vendor', 'vendor_delivery_delivered', 'delivery:' || NEW.id || ':vendor-delivered',
            NEW.vendor_order_id, 'Order delivered', 'The rider completed delivery of your store’s order.'
        );
    END IF;
    RETURN NULL;
END;
$$;

CREATE TRIGGER notifications_delivery_status
    AFTER INSERT OR UPDATE OF status ON public.deliveries
    FOR EACH ROW EXECUTE FUNCTION palenque_private.notify_delivery_status();

CREATE FUNCTION palenque_private.notify_vendor_application_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN
        RETURN NULL;
    END IF;

    PERFORM palenque_private.notify_mobile_account(
        NEW.user_id, 'consumer', 'vendor_application_status', 'vendor-application:' || NEW.id || ':' || NEW.status::text,
        NEW.id,
        CASE NEW.status
            WHEN 'submitted' THEN 'Vendor application submitted'
            WHEN 'approved' THEN 'Vendor application approved'
            WHEN 'rejected' THEN 'Vendor application reviewed'
        END,
        CASE NEW.status
            WHEN 'submitted' THEN 'Your vendor application is ready for review.'
            WHEN 'approved' THEN 'You can now open your vendor dashboard in Palenque.'
            WHEN 'rejected' THEN 'Your application was declined. Open Palenque to see the review details.'
        END
    );
    RETURN NULL;
END;
$$;

CREATE TRIGGER notifications_vendor_application_status
    AFTER INSERT OR UPDATE OF status ON public.vendor_applications
    FOR EACH ROW EXECUTE FUNCTION palenque_private.notify_vendor_application_status();

REVOKE ALL ON FUNCTION palenque_private.wake_mobile_push_worker(),
    palenque_private.wake_on_mobile_push_jobs(),
    palenque_private.queue_notification_pushes(),
    palenque_private.broadcast_notification_change(),
    palenque_private.cancel_replaced_mobile_push_jobs(),
    palenque_private.notify_mobile_account(uuid, text, text, text, bigint, text, text),
    palenque_private.notify_consumer_welcome(),
    palenque_private.notify_consumer_auth_change(),
    palenque_private.notify_consumer_order_status(),
    palenque_private.notify_vendor_order_status(),
    palenque_private.notify_delivery_status(),
    palenque_private.notify_vendor_application_status()
    FROM PUBLIC, anon, authenticated, service_role;
