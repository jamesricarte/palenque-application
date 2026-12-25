\set ON_ERROR_STOP on

BEGIN;

ALTER SEQUENCE public.markets_id_seq RESTART WITH 960000000;
ALTER SEQUENCE public.vendor_applications_id_seq RESTART WITH 960000000;
ALTER SEQUENCE public.vendors_id_seq RESTART WITH 960000000;

SELECT set_config('test.admin_id', gen_random_uuid()::text, true);
SELECT set_config('test.banned_admin_id', gen_random_uuid()::text, true);
SELECT set_config('test.applicant_id', gen_random_uuid()::text, true);
SELECT set_config('test.suspended_vendor_id', gen_random_uuid()::text, true);
SELECT set_config('test.pending_vendor_id', gen_random_uuid()::text, true);

INSERT INTO auth.users (id, aud, role, raw_app_meta_data, raw_user_meta_data, banned_until)
VALUES
    (current_setting('test.admin_id')::uuid, 'authenticated', 'authenticated', '{}', '{}', NULL),
    (current_setting('test.banned_admin_id')::uuid, 'authenticated', 'authenticated', '{}', '{}', now() + interval '1 hour'),
    (current_setting('test.applicant_id')::uuid, 'authenticated', 'authenticated', '{}', '{"palenque_role":"admin"}', NULL),
    (current_setting('test.suspended_vendor_id')::uuid, 'authenticated', 'authenticated', '{}', '{}', NULL),
    (current_setting('test.pending_vendor_id')::uuid, 'authenticated', 'authenticated', '{}', '{}', NULL);

INSERT INTO public.users (user_id, phone, first_name, last_name, email, birth_date)
VALUES
    (current_setting('test.admin_id')::uuid, '+639990009804', 'Test', 'Admin', NULL, NULL),
    (current_setting('test.banned_admin_id')::uuid, '+639990009805', 'Banned', 'Admin', NULL, NULL),
    (current_setting('test.applicant_id')::uuid, '+639990009801', 'Saturnino', 'Rellosa', 'saturnino@example.test', '2000-06-15'),
    (current_setting('test.suspended_vendor_id')::uuid, '+639990009802', 'Suspended', 'Vendor', NULL, NULL),
    (current_setting('test.pending_vendor_id')::uuid, '+639990009803', 'Pending', 'Vendor', NULL, NULL);

INSERT INTO public.user_roles (user_id, role_id)
SELECT account_id, assigned_role.id
FROM (VALUES
    (current_setting('test.admin_id')::uuid),
    (current_setting('test.banned_admin_id')::uuid)
) AS accounts(account_id)
CROSS JOIN public.roles AS assigned_role
WHERE assigned_role.name = 'admin';

INSERT INTO public.user_roles (user_id, role_id)
SELECT current_setting('test.applicant_id')::uuid, id
FROM public.roles WHERE name = 'consumer';

INSERT INTO public.markets (name, coordinates, status)
VALUES
    ('Barangay Kalisaya Test Market', '{}', 'open'),
    ('Other Test Market', '{}', 'open');

INSERT INTO public.vendor_applications (user_id, market_id, status, rejected_reason)
VALUES (current_setting('test.applicant_id')::uuid, 960000000, 'rejected', 'Prior application');

INSERT INTO public.vendor_applications (user_id, market_id, status)
VALUES
    (current_setting('test.suspended_vendor_id')::uuid, 960000000, 'submitted'),
    (current_setting('test.pending_vendor_id')::uuid, 960000000, 'submitted');

INSERT INTO public.vendors (user_id, market_id, vendor_status)
VALUES
    (current_setting('test.suspended_vendor_id')::uuid, 960000000, 'suspended'),
    (current_setting('test.pending_vendor_id')::uuid, 960000001, 'pending');

SELECT set_config('request.jwt.claim.sub', current_setting('test.applicant_id'), true);
SET LOCAL ROLE authenticated;

INSERT INTO public.vendor_applications (user_id, market_id, description)
VALUES (auth.uid(), 960000000, 'Seasonal squash and root vegetables');

DO $$
DECLARE
    applicant_app_id bigint := 960000003;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.vendor_applications
        WHERE id = applicant_app_id AND status = 'submitted'
    ) OR EXISTS (
        SELECT 1 FROM public.vendor_applications
        WHERE user_id <> auth.uid()
    ) THEN
        RAISE EXCEPTION 'A consumer must only see their own applications';
    END IF;

    BEGIN
        INSERT INTO public.vendor_applications (user_id, market_id)
        VALUES (current_setting('test.suspended_vendor_id')::uuid, 960000000);
        RAISE EXCEPTION 'One consumer submitted another consumer''s application';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    BEGIN
        INSERT INTO public.vendor_applications (user_id, market_id, status)
        VALUES (auth.uid(), 960000000, 'approved');
        RAISE EXCEPTION 'A consumer assigned their own approval status';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    BEGIN
        INSERT INTO public.vendor_applications (user_id, market_id, reviewed_at)
        VALUES (auth.uid(), 960000000, now());
        RAISE EXCEPTION 'A consumer supplied their own review date';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    BEGIN
        INSERT INTO public.vendor_applications (user_id, market_id)
        VALUES (auth.uid(), 960000001);
        RAISE EXCEPTION 'A consumer submitted a second active application';
    EXCEPTION WHEN unique_violation THEN
        NULL;
    END;

    BEGIN
        UPDATE public.vendors SET vendor_status = 'approved' WHERE user_id = auth.uid();
        RAISE EXCEPTION 'A consumer could directly activate a vendor';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    BEGIN
        PERFORM public.admin_vendor_applications(current_setting('test.admin_id')::uuid, 'all', '', 1, false);
        RAISE EXCEPTION 'A consumer used the privileged list RPC';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    BEGIN
        PERFORM public.admin_vendor_application(current_setting('test.admin_id')::uuid, applicant_app_id);
        RAISE EXCEPTION 'A consumer used the privileged detail RPC';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    BEGIN
        PERFORM public.approve_vendor_application(current_setting('test.admin_id')::uuid, applicant_app_id);
        RAISE EXCEPTION 'A consumer used the privileged approval RPC';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;
END;
$$;

RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '', true);

DO $$
DECLARE
    fixture_user uuid;
BEGIN
    FOR fixture_index IN 1..13 LOOP
        WITH auth_fixture AS (
            INSERT INTO auth.users (id, aud, role)
            VALUES (gen_random_uuid(), 'authenticated', 'authenticated')
            RETURNING id
        ),
        profile_fixture AS (
            INSERT INTO public.users (user_id, phone, first_name, last_name)
            SELECT id, '+639990007' || lpad(fixture_index::text, 3, '0'), 'Pagination', 'Test'
            FROM auth_fixture
            RETURNING user_id
        )
        SELECT user_id INTO STRICT fixture_user FROM profile_fixture;

        INSERT INTO public.vendor_applications (user_id, market_id, description)
        VALUES (fixture_user, 960000000, 'Bulk pagination fixture');
    END LOOP;
END;
$$;

SET LOCAL ROLE service_role;

DO $$
DECLARE
    admin_id uuid := current_setting('test.admin_id')::uuid;
    applicant_id uuid := current_setting('test.applicant_id')::uuid;
    suspended_vendor_id uuid := current_setting('test.suspended_vendor_id')::uuid;
    pending_vendor_id uuid := current_setting('test.pending_vendor_id')::uuid;
    applicant_app_id bigint := 960000003;
    result jsonb;
    replay jsonb;
BEGIN
    IF NOT public.admin_vendor_session(admin_id)
        OR public.admin_vendor_session(applicant_id)
        OR public.admin_vendor_session(current_setting('test.banned_admin_id')::uuid) THEN
        RAISE EXCEPTION 'Only active unbanned accounts with an assigned admin role may enter';
    END IF;

    BEGIN
        PERFORM public.approve_vendor_application(applicant_id, applicant_app_id);
        RAISE EXCEPTION 'An unprivileged identity attributed an approval';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    result := public.admin_vendor_applications(admin_id, 'submitted', 'seasonal squash', 1, true);
    IF result ->> 'total' IS DISTINCT FROM '1'
        OR result #>> '{applications,0,id}' IS DISTINCT FROM applicant_app_id::text
        OR result ->> 'suggested_query' IS NOT NULL OR result #>> '{applications,0,phone}' IS NOT NULL THEN
        RAISE EXCEPTION 'Description search must match exactly without exposing detail fields: %', result;
    END IF;

    result := public.admin_vendor_applications(admin_id, 'submitted', 'Saturnno', 1, true);
    IF result ->> 'suggested_query' IS DISTINCT FROM 'Saturnino Rellosa'
        OR result #>> '{suggestions,0}' IS DISTINCT FROM 'Saturnino Rellosa'
        OR result #>> '{applications,0,id}' IS DISTINCT FROM applicant_app_id::text THEN
        RAISE EXCEPTION 'Typo search must return the closest applicant and suggestion: %', result;
    END IF;

    result := public.admin_vendor_applications(admin_id, 'all', '%_zzzzzyyyy', 1, true);
    IF result ->> 'total' IS DISTINCT FROM '0' OR result -> 'suggestions' IS DISTINCT FROM '[]'::jsonb THEN
        RAISE EXCEPTION 'Unrelated queries must stay empty: %', result;
    END IF;

    result := public.admin_vendor_applications(admin_id, 'submitted', 'seasonal%squash', 1, false);
    IF result ->> 'total' IS DISTINCT FROM '0' THEN
        RAISE EXCEPTION 'Search must interpret percent as a literal character: %', result;
    END IF;

    result := public.admin_vendor_applications(admin_id, 'submitted', 'bulk pagination fixture', 1, false);
    IF result ->> 'total' IS DISTINCT FROM '13'
        OR jsonb_array_length(result -> 'applications') IS DISTINCT FROM 12 THEN
        RAISE EXCEPTION 'Page one must contain the first 12 matching applications: %', result;
    END IF;

    result := public.admin_vendor_applications(admin_id, 'submitted', 'bulk pagination fixture', 2, false);
    IF result ->> 'total' IS DISTINCT FROM '13'
        OR jsonb_array_length(result -> 'applications') IS DISTINCT FROM 1 THEN
        RAISE EXCEPTION 'Page two must contain the remaining matching application: %', result;
    END IF;

    result := public.admin_vendor_application(admin_id, applicant_app_id);
    IF result ->> 'phone' IS DISTINCT FROM '+639990009801'
        OR result ->> 'email' IS DISTINCT FROM 'saturnino@example.test'
        OR result ->> 'birth_date' IS DISTINCT FROM '2000-06-15'
        OR (result ->> 'created_at' LIKE '%+00:00') IS NOT TRUE THEN
        RAISE EXCEPTION 'Admin detail must include applicant details and an explicit submission timezone: %', result;
    END IF;

    result := public.approve_vendor_application(admin_id, applicant_app_id);
    replay := public.approve_vendor_application(admin_id, applicant_app_id);
    IF result ->> 'status' IS DISTINCT FROM 'approved' OR result ->> 'reviewed_at' IS NULL
        OR result IS DISTINCT FROM replay
        OR (SELECT count(*) FROM public.vendors WHERE user_id = applicant_id) <> 1
        OR (
            SELECT count(*)
            FROM public.user_roles AS assignment
            JOIN public.roles AS role ON role.id = assignment.role_id
            WHERE assignment.user_id = applicant_id AND role.name = 'vendor'
        ) <> 1
        OR NOT EXISTS (
            SELECT 1 FROM public.vendors
            WHERE user_id = applicant_id AND market_id = 960000000 AND vendor_status = 'approved'
                AND description = 'Seasonal squash and root vegetables'
                AND approved_at IS NOT NULL
        ) THEN
        RAISE EXCEPTION 'Approval must atomically activate exactly one vendor, assign its role, and support retries: %', result;
    END IF;

    result := public.admin_vendor_applications(admin_id, 'approved', 'saturnino@example.test', 1, false);
    IF result ->> 'total' IS DISTINCT FROM '1'
        OR jsonb_typeof(result #> '{counts,approved}') IS DISTINCT FROM 'number'
        OR result #>> '{applications,0,id}' IS DISTINCT FROM applicant_app_id::text THEN
        RAISE EXCEPTION 'Approval must update the list status and counts: %', result;
    END IF;

    result := public.approve_vendor_application(admin_id, 960000002);
    IF result ->> 'status' IS DISTINCT FROM 'approved' OR NOT EXISTS (
        SELECT 1 FROM public.vendors
        WHERE user_id = pending_vendor_id AND market_id = 960000000 AND vendor_status = 'approved'
    ) OR (SELECT count(*) FROM public.vendors WHERE user_id = pending_vendor_id) <> 1 THEN
        RAISE EXCEPTION 'Approval must update an existing pending vendor instead of adding a duplicate';
    END IF;

    BEGIN
        PERFORM public.approve_vendor_application(admin_id, 960000001);
        RAISE EXCEPTION 'A suspended vendor was reinstated by application approval';
    EXCEPTION WHEN check_violation THEN
        NULL;
    END;

    IF NOT EXISTS (
        SELECT 1 FROM public.vendor_applications WHERE id = 960000001 AND status = 'submitted'
    ) OR NOT EXISTS (
        SELECT 1 FROM public.vendors WHERE user_id = suspended_vendor_id AND vendor_status = 'suspended'
    ) THEN
        RAISE EXCEPTION 'Failed approval must leave the original application and vendor intact';
    END IF;

    BEGIN
        PERFORM public.approve_vendor_application(admin_id, 960000000);
        RAISE EXCEPTION 'A rejected application was approved';
    EXCEPTION WHEN check_violation THEN
        NULL;
    END;

    BEGIN
        PERFORM public.approve_vendor_application(admin_id, -1);
        RAISE EXCEPTION 'Approval accepted a missing application';
    EXCEPTION WHEN no_data_found THEN
        NULL;
    END;
END;
$$;

RESET ROLE;

DELETE FROM public.user_roles WHERE user_id = current_setting('test.admin_id')::uuid;

SET LOCAL ROLE service_role;

DO $$
BEGIN
    IF public.admin_vendor_session(current_setting('test.admin_id')::uuid) THEN
        RAISE EXCEPTION 'The database must honor a revoked admin role immediately';
    END IF;
END;
$$;

ROLLBACK;
