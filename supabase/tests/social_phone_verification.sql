\set ON_ERROR_STOP on

BEGIN;

SELECT set_config('test.social_user', gen_random_uuid()::text, true);
SELECT set_config('test.oauth_session', gen_random_uuid()::text, true);
SELECT set_config('test.sms_session', gen_random_uuid()::text, true);

INSERT INTO auth.users (id, aud, role, raw_app_meta_data)
VALUES (
    current_setting('test.social_user')::uuid,
    'authenticated',
    'authenticated',
    '{"providers":["google","facebook"]}'
);

INSERT INTO auth.sessions (id, user_id)
VALUES
    (current_setting('test.oauth_session')::uuid, current_setting('test.social_user')::uuid),
    (current_setting('test.sms_session')::uuid, current_setting('test.social_user')::uuid);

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
    oauth_session text := current_setting('test.oauth_session');
    sms_session text := current_setting('test.sms_session');
    claims jsonb := jsonb_build_object(
        'session_id', oauth_session,
        'role', 'authenticated',
        'app_metadata', '{"providers":["google","facebook"]}'::jsonb,
        'phone', ''
    );
    event jsonb := jsonb_build_object('claims', claims, 'user_id', account, 'authentication_method', 'oauth');
BEGIN
    IF public.require_social_phone_verification(event)#>>'{claims,role}' IS DISTINCT FROM expected_pending_role THEN
        RAISE EXCEPTION 'An OAuth session has application access';
    END IF;

    UPDATE auth.users
    SET phone_change = '639990009814', phone_change_sent_at = statement_timestamp()
    WHERE id = account::uuid;

    UPDATE auth.users
    SET phone = phone_change, phone_change = '', phone_confirmed_at = statement_timestamp()
    WHERE id = account::uuid;

    claims := jsonb_set(jsonb_set(claims, '{phone}', '"639990009814"'), '{session_id}', to_jsonb(sms_session));
    event := jsonb_build_object('claims', claims, 'user_id', account, 'authentication_method', 'otp');

    IF public.require_social_phone_verification(event)#>>'{claims,role}' IS DISTINCT FROM 'authenticated' THEN
        RAISE EXCEPTION 'An SMS-verified social session was denied';
    END IF;

    PERFORM set_config('palenque.sms_verified_user', '', true);

    event := jsonb_set(event, '{authentication_method}', '"token_refresh"');
    IF public.require_social_phone_verification(event)#>>'{claims,role}' IS DISTINCT FROM 'authenticated' THEN
        RAISE EXCEPTION 'A verified session lost access on refresh';
    END IF;

    event := jsonb_set(event, '{claims,session_id}', to_jsonb(oauth_session));
    IF public.require_social_phone_verification(event)#>>'{claims,role}' IS DISTINCT FROM expected_pending_role THEN
        RAISE EXCEPTION 'An OAuth session inherited the separate SMS session verification';
    END IF;

    event := jsonb_set(event, '{authentication_method}', '"otp"');
    IF public.require_social_phone_verification(event)#>>'{claims,role}' IS DISTINCT FROM expected_pending_role THEN
        RAISE EXCEPTION 'An email OTP was accepted as mobile verification';
    END IF;

    event := jsonb_set(event, '{claims,app_metadata}', '{"providers":["phone"]}');
    IF public.require_social_phone_verification(event)#>>'{claims,role}' IS DISTINCT FROM 'authenticated' THEN
        RAISE EXCEPTION 'Existing phone-only authentication changed';
    END IF;

    BEGIN
        UPDATE auth.users
        SET phone_change = '639990009815', phone_change_sent_at = statement_timestamp()
        WHERE id = account::uuid;
        RAISE EXCEPTION 'Auth permitted replacing a verified phone by starting a new challenge';
    EXCEPTION WHEN insufficient_privilege THEN
    END;
END;
$$;

ROLLBACK;
