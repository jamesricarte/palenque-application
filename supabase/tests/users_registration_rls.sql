\set ON_ERROR_STOP on

BEGIN;

SELECT set_config('test.registration_owner_id', gen_random_uuid()::text, true);
SELECT set_config('test.registration_other_id', gen_random_uuid()::text, true);

INSERT INTO auth.users (id, aud, role)
VALUES
    (current_setting('test.registration_owner_id')::uuid, 'authenticated', 'authenticated'),
    (current_setting('test.registration_other_id')::uuid, 'authenticated', 'authenticated');

CREATE FUNCTION pg_temp.assert_registration_insert_denied(target_user_id uuid, target_phone text)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
    BEGIN
        INSERT INTO public.users (user_id, phone)
        VALUES (target_user_id, target_phone);
    EXCEPTION
        WHEN insufficient_privilege THEN
            IF SQLERRM NOT LIKE '%row-level security%' THEN
                RAISE;
            END IF;

            RETURN;
    END;

    RAISE EXCEPTION 'Expected users INSERT to be rejected by row-level security';
END;
$$;

GRANT EXECUTE ON FUNCTION pg_temp.assert_registration_insert_denied(uuid, text) TO anon, authenticated;

SELECT set_config('request.jwt.claim.sub', current_setting('test.registration_owner_id'), true);
SELECT set_config(
    'request.jwt.claims',
    json_build_object('sub', current_setting('test.registration_owner_id'), 'role', 'authenticated')::text,
    true
);

SET LOCAL ROLE authenticated;

INSERT INTO public.users (user_id, phone)
VALUES (
    current_setting('test.registration_owner_id')::uuid,
    'rls-own-' || current_setting('test.registration_owner_id')
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.users
        WHERE user_id = current_setting('test.registration_owner_id')::uuid
    ) THEN
        RAISE EXCEPTION 'Authenticated users must be able to insert their own profile';
    END IF;
END;
$$;

SELECT pg_temp.assert_registration_insert_denied(
    current_setting('test.registration_other_id')::uuid,
    'rls-other-' || current_setting('test.registration_other_id')
);

SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claims', '{"role":"authenticated"}', true);

SELECT pg_temp.assert_registration_insert_denied(
    current_setting('test.registration_other_id')::uuid,
    'rls-no-sub-' || current_setting('test.registration_other_id')
);

RESET ROLE;
SET LOCAL ROLE anon;

SELECT set_config('request.jwt.claims', '{"role":"anon"}', true);

SELECT pg_temp.assert_registration_insert_denied(
    current_setting('test.registration_other_id')::uuid,
    'rls-anon-' || current_setting('test.registration_other_id')
);

SELECT set_config('request.jwt.claim.sub', current_setting('test.registration_other_id'), true);
SELECT set_config(
    'request.jwt.claims',
    json_build_object('sub', current_setting('test.registration_other_id'), 'role', 'anon')::text,
    true
);

SELECT pg_temp.assert_registration_insert_denied(
    current_setting('test.registration_other_id')::uuid,
    'rls-anon-sub-' || current_setting('test.registration_other_id')
);

RESET ROLE;

DO $$
BEGIN
    IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.users'::regclass) THEN
        RAISE EXCEPTION 'Row-level security must remain enabled for public.users';
    END IF;
END;
$$;

ROLLBACK;
