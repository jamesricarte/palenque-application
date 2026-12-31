CREATE TYPE public.notifications_audience_enum AS ENUM ('consumer', 'vendor', 'rider');
CREATE TYPE public.notifications_type_enum AS ENUM (
    'account_welcome',
    'account_password_reset_requested',
    'account_password_changed',
    'account_email_changed',
    'account_phone_changed',
    'order_status',
    'vendor_application_status',
    'vendor_new_order',
    'vendor_delivery_assigned',
    'vendor_delivery_delivered',
    'rider_delivery_offer'
);
CREATE TYPE palenque_private.mobile_push_devices_application_enum AS ENUM ('mobile', 'rider');
CREATE TYPE palenque_private.mobile_push_devices_platform_enum AS ENUM ('android');
CREATE TYPE palenque_private.mobile_push_deliveries_status_enum AS ENUM (
    'pending', 'receipt_pending', 'accepted', 'failed', 'expired', 'unknown', 'cancelled'
);

DROP POLICY notifications_recipient_select ON public.notifications;
DROP POLICY notifications_recipient_read_update ON public.notifications;

ALTER TABLE public.notifications
    DROP CONSTRAINT notifications_audience_check,
    ALTER COLUMN audience TYPE public.notifications_audience_enum USING audience::public.notifications_audience_enum,
    ALTER COLUMN type TYPE public.notifications_type_enum USING type::public.notifications_type_enum;

CREATE POLICY notifications_recipient_select ON public.notifications FOR SELECT TO authenticated
    USING (user_id = (SELECT auth.uid()) AND public.has_my_mobile_role(audience::text));
CREATE POLICY notifications_recipient_read_update ON public.notifications FOR UPDATE TO authenticated
    USING (user_id = (SELECT auth.uid()) AND public.has_my_mobile_role(audience::text))
    WITH CHECK (user_id = (SELECT auth.uid()) AND public.has_my_mobile_role(audience::text));

ALTER TABLE palenque_private.mobile_push_devices
    DROP CONSTRAINT mobile_push_devices_application_check,
    DROP CONSTRAINT mobile_push_devices_platform_check,
    ALTER COLUMN application TYPE palenque_private.mobile_push_devices_application_enum
        USING application::palenque_private.mobile_push_devices_application_enum,
    ALTER COLUMN platform DROP DEFAULT,
    ALTER COLUMN platform TYPE palenque_private.mobile_push_devices_platform_enum
        USING platform::palenque_private.mobile_push_devices_platform_enum,
    ALTER COLUMN platform SET DEFAULT 'android';

DROP INDEX palenque_private.mobile_push_deliveries_due_idx;

ALTER TABLE palenque_private.mobile_push_deliveries
    DROP CONSTRAINT mobile_push_deliveries_status_check,
    DROP CONSTRAINT mobile_push_deliveries_check2,
    ALTER COLUMN status DROP DEFAULT,
    ALTER COLUMN status TYPE palenque_private.mobile_push_deliveries_status_enum
        USING status::palenque_private.mobile_push_deliveries_status_enum,
    ALTER COLUMN status SET DEFAULT 'pending';

ALTER TABLE palenque_private.mobile_push_deliveries
    ADD CONSTRAINT mobile_push_deliveries_check2 CHECK (status <> 'receipt_pending' OR expo_ticket_id IS NOT NULL);

CREATE INDEX mobile_push_deliveries_due_idx
    ON palenque_private.mobile_push_deliveries (next_attempt_at, id)
    WHERE status IN ('pending', 'receipt_pending');

CREATE OR REPLACE FUNCTION palenque_private.queue_notification_pushes()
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
     AND device.application = CASE notification.audience
         WHEN 'rider' THEN 'rider'::palenque_private.mobile_push_devices_application_enum
         ELSE 'mobile'
     END;
    RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.register_mobile_push_device(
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
    VALUES (actor_id, register_mobile_push_device.installation_id, proof_hash,
        register_mobile_push_device.application::palenque_private.mobile_push_devices_application_enum,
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

CREATE OR REPLACE FUNCTION public.unregister_mobile_push_device(installation_id uuid, installation_secret uuid, application text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF unregister_mobile_push_device.application NOT IN ('mobile', 'rider') THEN
        RETURN;
    END IF;

    UPDATE palenque_private.mobile_push_devices AS device
    SET active = false, revision = gen_random_uuid(), updated_at = clock_timestamp()
    WHERE device.user_id = auth.uid()
      AND device.application = unregister_mobile_push_device.application::palenque_private.mobile_push_devices_application_enum
      AND device.installation_id = unregister_mobile_push_device.installation_id
      AND device.installation_secret_hash = sha256(convert_to(installation_secret::text, 'UTF8'))
      AND device.active;
END;
$$;

CREATE OR REPLACE FUNCTION public.claim_mobile_push_deliveries(batch_size integer DEFAULT 20)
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
    SET status = exhausted.final_status::palenque_private.mobile_push_deliveries_status_enum,
        lease_until = NULL, claim_token = NULL,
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
        notification.id, notification.type::text, notification.title, notification.body,
        device.expo_push_token, job.expires_at, job.expo_ticket_id, job.expo_ticket_at,
        device.id, device.eas_project_id, device.application::text
    FROM claimed AS job
    JOIN public.notifications AS notification ON notification.id = job.notification_id
    JOIN palenque_private.mobile_push_devices AS device ON device.id = job.device_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.verify_mobile_push_delivery(delivery_id bigint, lease_token uuid)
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
          AND public.has_mobile_role(notification.user_id, notification.audience::text)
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

CREATE OR REPLACE FUNCTION public.finish_mobile_push_delivery(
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
    SET status = final_status::palenque_private.mobile_push_deliveries_status_enum,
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

CREATE OR REPLACE FUNCTION palenque_private.notify_mobile_account(
    target_user uuid, target_role text, notification_type text, notification_key text, related_id bigint,
    notification_title text, notification_body text
)
RETURNS void
LANGUAGE sql
SET search_path = ''
AS $$
    INSERT INTO public.notifications (user_id, audience, type, event_key, entity_id, title, body)
    SELECT target_user, target_role::public.notifications_audience_enum,
        notification_type::public.notifications_type_enum, notification_key, related_id,
        notification_title, notification_body
    WHERE public.has_mobile_role(target_user, target_role)
    ON CONFLICT (user_id, event_key) DO NOTHING;
$$;

NOTIFY pgrst, 'reload schema';
