CREATE OR REPLACE FUNCTION public.require_social_phone_verification(event jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    claims jsonb := event->'claims';
BEGIN
    IF (
        event->>'authentication_method' = 'oauth'
        OR claims->'amr' @> '[{"method":"oauth"}]'::jsonb
        OR claims->'app_metadata'->'providers' ?| ARRAY['google', 'facebook']
        OR claims->'app_metadata'->>'provider' IN ('google', 'facebook')
    ) AND NOT EXISTS (
        SELECT 1
        FROM auth.users AS account
        WHERE account.id = (event->>'user_id')::uuid
          AND account.phone_confirmed_at IS NOT NULL
          AND account.phone ~ '^\+?[1-9][0-9]{6,14}$'
          AND account.deleted_at IS NULL
    ) THEN
        claims := jsonb_set(claims, '{role}', '"palenque_phone_pending"');
    END IF;

    RETURN jsonb_build_object('claims', claims);
END;
$$;

DROP TRIGGER track_phone_verification ON auth.users;
DROP FUNCTION palenque_private.track_phone_verification();
DROP TABLE palenque_private.phone_verified_sessions;

CREATE FUNCTION palenque_private.protect_verified_phone()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF OLD.phone_confirmed_at IS NOT NULL AND (
        (nullif(NEW.phone_change, '') IS NOT NULL
            AND (NEW.phone_change, NEW.phone_change_sent_at, NEW.phone_change_token)
                IS DISTINCT FROM
                (OLD.phone_change, OLD.phone_change_sent_at, OLD.phone_change_token))
        OR (nullif(OLD.phone_change, '') IS NOT NULL
            AND NEW.phone = OLD.phone_change
            AND NEW.phone IS DISTINCT FROM OLD.phone)
    ) THEN
        RAISE EXCEPTION 'This account already has a verified mobile number.' USING ERRCODE = '42501';
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION palenque_private.protect_verified_phone() FROM PUBLIC;

CREATE TRIGGER protect_verified_phone
BEFORE UPDATE OF phone, phone_change, phone_change_sent_at, phone_change_token
ON auth.users
FOR EACH ROW
EXECUTE FUNCTION palenque_private.protect_verified_phone();
