\set ON_ERROR_STOP on

BEGIN;

SELECT set_config('test.social_user', gen_random_uuid()::text, true);
SELECT set_config('test.phone_user', gen_random_uuid()::text, true);

INSERT INTO auth.users (id, aud, role, raw_app_meta_data, phone, phone_confirmed_at)
VALUES (
    current_setting('test.social_user')::uuid,
    'authenticated',
    'authenticated',
    '{"providers":["google","facebook"]}',
    NULL,
    NULL
), (
    current_setting('test.phone_user')::uuid,
    'authenticated',
    'authenticated',
    '{"providers":["phone"]}',
    '639990009813',
    now()
);

DO $$
BEGIN
    IF NOT pg_has_role('authenticator', 'palenque_phone_pending', 'MEMBER')
        OR pg_has_role('palenque_phone_pending', 'anon', 'MEMBER')
        OR pg_has_role('palenque_phone_pending', 'authenticated', 'MEMBER')
        OR has_table_privilege('palenque_phone_pending', 'public.users', 'SELECT')
        OR has_function_privilege('palenque_phone_pending', 'public.complete_phone_profile(text,text,text)', 'EXECUTE')
        OR has_function_privilege('authenticated', 'public.require_social_phone_verification(jsonb)', 'EXECUTE')
        OR NOT has_function_privilege('supabase_auth_admin', 'public.require_social_phone_verification(jsonb)', 'EXECUTE') THEN
        RAISE EXCEPTION 'The pending role or token hook grants client access';
    END IF;
END;
$$;

DO $$
DECLARE
    expected_pending_role text := 'palenque_phone_pending';
    account text := current_setting('test.social_user');
    provider text;
    claims jsonb := jsonb_build_object(
        'session_id', gen_random_uuid(),
        'role', 'authenticated',
        'app_metadata', '{"providers":["google"]}'::jsonb,
        'phone', '639990009814',
        'user_metadata', '{"phone_verified":true}'::jsonb
    );
    event jsonb := jsonb_build_object('claims', claims, 'user_id', account, 'authentication_method', 'oauth');
BEGIN
    IF public.require_social_phone_verification(event)#>>'{claims,role}' IS DISTINCT FROM expected_pending_role THEN
        RAISE EXCEPTION 'Social signup treated provider metadata as a confirmed mobile';
    END IF;

    event := jsonb_set(event, '{authentication_method}', '"token_refresh"');
    IF public.require_social_phone_verification(event)#>>'{claims,role}' IS DISTINCT FROM expected_pending_role THEN
        RAISE EXCEPTION 'An unverified social account gained access on refresh';
    END IF;

    UPDATE auth.users
    SET phone_change = '639990009814', phone_change_sent_at = statement_timestamp()
    WHERE id = account::uuid;

    event := jsonb_set(event, '{authentication_method}', '"otp"');
    IF public.require_social_phone_verification(event)#>>'{claims,role}' IS DISTINCT FROM expected_pending_role THEN
        RAISE EXCEPTION 'An OTP without Auth mobile confirmation granted application access';
    END IF;

    UPDATE auth.users
    SET phone = phone_change, phone_change = '', phone_confirmed_at = statement_timestamp()
    WHERE id = account::uuid;

    IF public.require_social_phone_verification(event)#>>'{claims,role}' IS DISTINCT FROM 'authenticated' THEN
        RAISE EXCEPTION 'An SMS-verified social session was denied';
    END IF;

    FOREACH provider IN ARRAY ARRAY['google', 'facebook'] LOOP
        claims := jsonb_set(claims, '{app_metadata}', jsonb_build_object('providers', jsonb_build_array(provider)));
        claims := jsonb_set(claims, '{session_id}', to_jsonb(gen_random_uuid()));
        event := jsonb_build_object('claims', claims, 'user_id', account, 'authentication_method', 'oauth');
        IF public.require_social_phone_verification(event)#>>'{claims,role}' IS DISTINCT FROM 'authenticated' THEN
            RAISE EXCEPTION 'Returning % sign-in with a confirmed mobile was denied', provider;
        END IF;

        event := jsonb_set(event, '{authentication_method}', '"token_refresh"');
        IF public.require_social_phone_verification(event)#>>'{claims,role}' IS DISTINCT FROM 'authenticated' THEN
            RAISE EXCEPTION 'Returning % session with a confirmed mobile lost access on refresh', provider;
        END IF;
    END LOOP;

    BEGIN
        UPDATE auth.users
        SET phone_change = '639990009815', phone_change_sent_at = statement_timestamp()
        WHERE id = account::uuid;
        RAISE EXCEPTION 'Auth permitted replacing a verified phone by starting a new challenge';
    EXCEPTION WHEN insufficient_privilege THEN
    END;

    UPDATE auth.users SET phone_confirmed_at = NULL WHERE id = account::uuid;
    IF public.require_social_phone_verification(event)#>>'{claims,role}' IS DISTINCT FROM expected_pending_role THEN
        RAISE EXCEPTION 'A social account without current mobile confirmation retained access on refresh';
    END IF;

    event := jsonb_build_object(
        'claims', jsonb_set(claims, '{app_metadata}', '{"providers":["phone"]}'),
        'user_id', current_setting('test.phone_user'),
        'authentication_method', 'otp'
    );
    IF public.require_social_phone_verification(event)#>>'{claims,role}' IS DISTINCT FROM 'authenticated' THEN
        RAISE EXCEPTION 'Existing phone-only authentication changed';
    END IF;
END;
$$;

ROLLBACK;
