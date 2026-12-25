\set ON_ERROR_STOP on

BEGIN;

ALTER SEQUENCE public.vendor_applications_id_seq RESTART WITH 970000000;

SELECT set_config('test.realtime_admin_id', gen_random_uuid()::text, true);
SELECT set_config('test.realtime_applicant_id', gen_random_uuid()::text, true);
SELECT set_config('test.realtime_other_id', gen_random_uuid()::text, true);

INSERT INTO auth.users (id, aud, role, raw_app_meta_data)
VALUES
    (current_setting('test.realtime_admin_id')::uuid, 'authenticated', 'authenticated', '{}'),
    (current_setting('test.realtime_applicant_id')::uuid, 'authenticated', 'authenticated', '{"palenque_role":"admin"}'),
    (current_setting('test.realtime_other_id')::uuid, 'authenticated', 'authenticated', '{}');

INSERT INTO public.users (user_id, phone)
VALUES
    (current_setting('test.realtime_admin_id')::uuid, '+639990009811'),
    (current_setting('test.realtime_applicant_id')::uuid, '+639990009812'),
    (current_setting('test.realtime_other_id')::uuid, '+639990009813');

INSERT INTO public.user_roles (user_id, role_id)
SELECT current_setting('test.realtime_admin_id')::uuid, id
FROM public.roles WHERE name = 'admin';

INSERT INTO public.user_roles (user_id, role_id)
SELECT current_setting('test.realtime_applicant_id')::uuid, id
FROM public.roles WHERE name = 'consumer';

INSERT INTO public.vendor_applications (user_id, market_id)
SELECT fixture.user_id, market.id
FROM (VALUES
    (current_setting('test.realtime_applicant_id')::uuid),
    (current_setting('test.realtime_other_id')::uuid)
) AS fixture(user_id)
CROSS JOIN (SELECT id FROM public.markets ORDER BY id LIMIT 1) AS market;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND schemaname = 'public'
          AND tablename = 'vendor_applications'
    ) THEN
        RAISE EXCEPTION 'Vendor applications are not published to Realtime';
    END IF;

    IF has_function_privilege('anon', 'public.can_review_vendor_applications()', 'EXECUTE')
        OR has_function_privilege('authenticated', 'public.admin_vendor_session(uuid)', 'EXECUTE')
        OR has_table_privilege('authenticated', 'public.user_roles', 'SELECT')
        OR has_table_privilege('authenticated', 'public.user_roles', 'INSERT') THEN
        RAISE EXCEPTION 'Realtime exposed privileged role access';
    END IF;
END;
$$;

SELECT set_config('request.jwt.claim.sub', current_setting('test.realtime_applicant_id'), true);
SET LOCAL ROLE authenticated;

DO $$
BEGIN
    IF public.can_review_vendor_applications() THEN
        RAISE EXCEPTION 'Auth metadata authorized an ordinary applicant';
    END IF;

    IF (SELECT count(*) FROM public.vendor_applications WHERE user_id = auth.uid()) <> 1
        OR EXISTS (SELECT 1 FROM public.vendor_applications WHERE user_id <> auth.uid()) THEN
        RAISE EXCEPTION 'Consumers must only see their own applications';
    END IF;
END;
$$;

RESET ROLE;
SELECT set_config('request.jwt.claim.sub', current_setting('test.realtime_admin_id'), true);
SET LOCAL ROLE authenticated;

DO $$
BEGIN
    IF NOT public.can_review_vendor_applications()
        OR (SELECT count(*) FROM public.vendor_applications WHERE user_id IN (
            current_setting('test.realtime_applicant_id')::uuid,
            current_setting('test.realtime_other_id')::uuid
        )) <> 2 THEN
        RAISE EXCEPTION 'The assigned administrator cannot read application changes';
    END IF;

    BEGIN
        UPDATE public.vendor_applications SET status = 'approved'
        WHERE user_id = current_setting('test.realtime_applicant_id')::uuid;
        RAISE EXCEPTION 'Realtime read access granted direct approval access';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;

    BEGIN
        INSERT INTO public.vendor_applications (user_id, market_id)
        SELECT current_setting('test.realtime_other_id')::uuid, id
        FROM public.markets ORDER BY id LIMIT 1;
        RAISE EXCEPTION 'Realtime read access allowed impersonated submission';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
END;
$$;

RESET ROLE;
UPDATE public.users SET status = 'suspended'
WHERE user_id = current_setting('test.realtime_admin_id')::uuid;
SET LOCAL ROLE authenticated;

DO $$
BEGIN
    IF public.can_review_vendor_applications()
        OR EXISTS (SELECT 1 FROM public.vendor_applications WHERE user_id IN (
            current_setting('test.realtime_applicant_id')::uuid,
            current_setting('test.realtime_other_id')::uuid
        )) THEN
        RAISE EXCEPTION 'A suspended administrator retained realtime read access';
    END IF;
END;
$$;

RESET ROLE;
UPDATE public.users SET status = 'active'
WHERE user_id = current_setting('test.realtime_admin_id')::uuid;
UPDATE auth.users SET banned_until = now() + interval '1 hour'
WHERE id = current_setting('test.realtime_admin_id')::uuid;
SET LOCAL ROLE authenticated;

DO $$
BEGIN
    IF public.can_review_vendor_applications() THEN
        RAISE EXCEPTION 'A banned administrator retained realtime read access';
    END IF;
END;
$$;

RESET ROLE;
UPDATE auth.users SET banned_until = NULL
WHERE id = current_setting('test.realtime_admin_id')::uuid;
DELETE FROM public.user_roles
WHERE user_id = current_setting('test.realtime_admin_id')::uuid;
SET LOCAL ROLE authenticated;

DO $$
BEGIN
    IF public.can_review_vendor_applications()
        OR EXISTS (SELECT 1 FROM public.vendor_applications WHERE user_id IN (
            current_setting('test.realtime_applicant_id')::uuid,
            current_setting('test.realtime_other_id')::uuid
        )) THEN
        RAISE EXCEPTION 'A revoked administrator retained realtime read access';
    END IF;
END;
$$;

RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '', true);
SET LOCAL ROLE authenticated;

DO $$
BEGIN
    IF public.can_review_vendor_applications() OR EXISTS (SELECT 1 FROM public.vendor_applications) THEN
        RAISE EXCEPTION 'A missing identity received application data';
    END IF;
END;
$$;

ROLLBACK;
