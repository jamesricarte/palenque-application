DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'palenque_phone_pending') THEN
        CREATE ROLE palenque_phone_pending NOLOGIN;
    END IF;
END;
$$;

GRANT palenque_phone_pending TO authenticator;

CREATE SCHEMA palenque_private;
REVOKE ALL ON SCHEMA palenque_private FROM PUBLIC, anon, authenticated;

CREATE TABLE palenque_private.phone_verified_sessions (
    session_id uuid PRIMARY KEY REFERENCES auth.sessions(id) ON DELETE CASCADE
);
ALTER TABLE palenque_private.phone_verified_sessions ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION palenque_private.track_phone_verification()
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

    -- GoTrue issues both email and SMS verification sessions with the method `otp`.
    -- Only its phone verification updates this field in the token-issuing transaction.
    IF NEW.phone_confirmed_at IS NOT NULL
        AND NEW.phone_confirmed_at IS DISTINCT FROM OLD.phone_confirmed_at THEN
        PERFORM set_config('palenque.sms_verified_user', NEW.id::text, true);
    END IF;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION palenque_private.track_phone_verification() FROM PUBLIC;

CREATE TRIGGER track_phone_verification
BEFORE UPDATE OF phone, phone_confirmed_at, phone_change, phone_change_sent_at, phone_change_token
ON auth.users
FOR EACH ROW
EXECUTE FUNCTION palenque_private.track_phone_verification();

CREATE FUNCTION public.require_social_phone_verification(event jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    claims jsonb := event->'claims';
    auth_method text := event->>'authentication_method';
    auth_session_id uuid := (claims->>'session_id')::uuid;
BEGIN
    IF auth_method = 'oauth'
        OR claims->'amr' @> '[{"method":"oauth"}]'::jsonb
        OR claims->'app_metadata'->'providers' ?| ARRAY['google', 'facebook']
        OR claims->'app_metadata'->>'provider' IN ('google', 'facebook') THEN
        IF auth_method = 'otp'
            AND current_setting('palenque.sms_verified_user', true) = event->>'user_id'
            AND nullif(claims->>'phone', '') IS NOT NULL THEN
            INSERT INTO palenque_private.phone_verified_sessions (session_id)
            VALUES (auth_session_id)
            ON CONFLICT DO NOTHING;
        END IF;

        IF NOT EXISTS (
            SELECT 1
            FROM palenque_private.phone_verified_sessions
            WHERE session_id = auth_session_id
        ) THEN
            claims := jsonb_set(claims, '{role}', '"palenque_phone_pending"');
        END IF;
    END IF;

    RETURN jsonb_build_object('claims', claims);
END;
$$;

REVOKE ALL ON FUNCTION public.require_social_phone_verification(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.require_social_phone_verification(jsonb) TO supabase_auth_admin;
