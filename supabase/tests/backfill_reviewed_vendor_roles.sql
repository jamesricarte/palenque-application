\set ON_ERROR_STOP on

BEGIN;

CREATE TEMP TABLE vendor_backfill_fixtures AS
SELECT fixture.*, gen_random_uuid() AS user_id
FROM (VALUES
    ('reviewed', 'approved', true, 'approved', 'active', false, false, false, true),
    ('assigned', 'approved', true, 'approved', 'active', false, false, true, true),
    ('unreviewed', 'approved', false, 'approved', 'active', false, false, false, false),
    ('legacy_approval', 'approved', true, 'approved', 'active', false, false, false, false),
    ('reviewed_before_submission', 'approved', true, 'approved', 'active', false, false, false, false),
    ('submitted', 'submitted', false, 'approved', 'active', false, false, false, false),
    ('store_only', NULL, false, 'approved', 'active', false, false, false, false),
    ('suspended', 'approved', true, 'suspended', 'active', false, false, false, false),
    ('banned', 'approved', true, 'approved', 'active', true, false, false, false),
    ('admin', 'approved', true, 'approved', 'active', false, true, false, false),
    ('suspended_account', 'approved', true, 'approved', 'suspended', false, false, false, false),
    ('different_market', 'approved', true, 'approved', 'active', false, false, false, false)
) AS fixture(
    scenario, application_status, reviewed, vendor_status, account_status,
    banned, admin, already_vendor, expected
);

WITH markets AS (
    INSERT INTO public.markets (name, coordinates, status)
    VALUES ('Vendor role backfill market', '{}', 'open'), ('Vendor role backfill other market', '{}', 'open')
    RETURNING id, name
)
SELECT set_config(
    CASE WHEN name = 'Vendor role backfill market' THEN 'test.market_id' ELSE 'test.other_market_id' END,
    id::text,
    true
)
FROM markets;

INSERT INTO auth.users (id, banned_until)
SELECT user_id, CASE WHEN banned THEN now() + interval '1 hour' END
FROM vendor_backfill_fixtures;

INSERT INTO public.users (user_id, phone, status)
SELECT user_id, '+6399900008' || lpad(row_number() OVER (ORDER BY scenario)::text, 2, '0'),
    account_status::public.status_enum
FROM vendor_backfill_fixtures;

INSERT INTO public.vendor_applications (user_id, market_id, status, created_at, reviewed_at)
SELECT user_id, current_setting('test.market_id')::bigint,
    application_status::public.application_status_enum,
    CASE WHEN scenario = 'legacy_approval'
        THEN TIMESTAMP '2026-12-05 01:00:00' ELSE now() AT TIME ZONE 'UTC' END,
    CASE
        WHEN scenario = 'legacy_approval' THEN TIMESTAMP '2026-12-05 02:00:00'
        WHEN scenario = 'reviewed_before_submission' THEN (now() AT TIME ZONE 'UTC') - interval '1 day'
        WHEN reviewed THEN now() AT TIME ZONE 'UTC'
    END
FROM vendor_backfill_fixtures
WHERE application_status IS NOT NULL;

INSERT INTO public.vendors (user_id, market_id, vendor_status)
SELECT user_id, current_setting(
    CASE WHEN scenario = 'different_market' THEN 'test.other_market_id' ELSE 'test.market_id' END
)::bigint, vendor_status::public.vendor_status_enum
FROM vendor_backfill_fixtures;

INSERT INTO public.user_roles (user_id, role_id)
SELECT fixture.user_id, role.id
FROM vendor_backfill_fixtures AS fixture
JOIN public.roles AS role
    ON (fixture.admin AND role.name = 'admin')
    OR (fixture.already_vendor AND role.name = 'vendor');

\ir ../migrations/20261225000001_backfill_reviewed_vendor_roles.sql
\ir ../migrations/20261225000001_backfill_reviewed_vendor_roles.sql

DO $$
DECLARE
    failing_scenario text;
BEGIN
    SELECT fixture.scenario INTO failing_scenario
    FROM vendor_backfill_fixtures AS fixture
    WHERE (
        SELECT count(*)
        FROM public.user_roles AS assignment
        JOIN public.roles AS role ON role.id = assignment.role_id
        WHERE assignment.user_id = fixture.user_id AND role.name = 'vendor'
    ) <> CASE WHEN fixture.expected THEN 1 ELSE 0 END
    LIMIT 1;

    IF FOUND THEN
        RAISE EXCEPTION 'Unexpected vendor role assignment for backfill case %', failing_scenario;
    END IF;
END;
$$;

ROLLBACK;
