\set ON_ERROR_STOP on

BEGIN;

SELECT set_config('test.legacy_owner_id', gen_random_uuid()::text, true);
SELECT set_config('test.legacy_auth_only_id', gen_random_uuid()::text, true);
SELECT set_config('test.legacy_conflict_id', gen_random_uuid()::text, true);
SELECT set_config('test.legacy_mismatch_id', gen_random_uuid()::text, true);
SELECT set_config('test.legacy_current_id', gen_random_uuid()::text, true);

INSERT INTO auth.users (id, email, email_confirmed_at, aud, role, encrypted_password, raw_app_meta_data)
SELECT user_id, email, now(), 'authenticated', 'authenticated', 'legacy-hash',
       '{"provider":"email","providers":["email"],"retained":true}'::jsonb
FROM (VALUES
    (current_setting('test.legacy_owner_id')::uuid, '+639990000011@palenque.dev'),
    (current_setting('test.legacy_auth_only_id')::uuid, '+639990000012@palenque.dev'),
    (current_setting('test.legacy_conflict_id')::uuid, '+639990000013@palenque.dev'),
    (current_setting('test.legacy_mismatch_id')::uuid, '+639990000014@palenque.dev')
) AS accounts (user_id, email);

INSERT INTO auth.users (id, phone, phone_confirmed_at, aud, role)
VALUES (current_setting('test.legacy_current_id')::uuid, '639990000013', now(), 'authenticated', 'authenticated');

INSERT INTO auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
SELECT id::text, id, jsonb_build_object('sub', id, 'email', email), 'email', now(), now()
FROM auth.users WHERE id = current_setting('test.legacy_owner_id')::uuid;

INSERT INTO public.users (user_id, phone, first_name, last_name, email, delivery_address)
VALUES
    (current_setting('test.legacy_owner_id')::uuid, '+639990000011', 'Legacy', 'Profile', 'contact@example.com', 'Existing address'),
    (current_setting('test.legacy_mismatch_id')::uuid, '+639990000015', 'Different', 'Phone', NULL, NULL);

\ir ../migrations/20261205000000_link_legacy_phone_accounts.sql
\ir ../migrations/20261205000000_link_legacy_phone_accounts.sql

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM auth.users
        WHERE id = current_setting('test.legacy_owner_id')::uuid
          AND phone = '639990000011'
          AND phone_confirmed_at IS NULL
          AND email = '+639990000011@palenque.dev'
          AND encrypted_password = 'legacy-hash'
          AND raw_app_meta_data = '{"provider":"email","providers":["email","phone"],"retained":true}'::jsonb
    ) THEN
        RAISE EXCEPTION 'The same legacy account must gain a phone login with its credentials and metadata preserved';
    END IF;

    IF (SELECT count(*) FROM auth.identities WHERE user_id = current_setting('test.legacy_owner_id')::uuid) <> 2
       OR NOT EXISTS (
           SELECT FROM auth.identities
           WHERE user_id = current_setting('test.legacy_owner_id')::uuid
             AND provider_id = current_setting('test.legacy_owner_id')
             AND provider = 'phone'
             AND identity_data ->> 'phone' = '639990000011'
       ) THEN
        RAISE EXCEPTION 'The legacy email identity and one phone identity must coexist across repeated migration runs';
    END IF;

    IF NOT EXISTS (
        SELECT FROM auth.users WHERE id = current_setting('test.legacy_auth_only_id')::uuid
        AND phone = '639990000012' AND phone_confirmed_at IS NULL
    ) THEN
        RAISE EXCEPTION 'Previously interrupted registrations must be able to verify their phones';
    END IF;

    IF EXISTS (
        SELECT FROM auth.users
        WHERE id IN (
            current_setting('test.legacy_conflict_id')::uuid,
            current_setting('test.legacy_mismatch_id')::uuid
        ) AND phone IS NOT NULL
    ) THEN
        RAISE EXCEPTION 'Phone ownership conflicts and mismatched profile phones must be left alone';
    END IF;

    IF NOT EXISTS (
        SELECT FROM public.users WHERE user_id = current_setting('test.legacy_owner_id')::uuid
        AND phone = '+639990000011' AND first_name = 'Legacy' AND last_name = 'Profile'
        AND email = 'contact@example.com' AND delivery_address = 'Existing address'
    ) THEN
        RAISE EXCEPTION 'Migration must preserve legacy profile data';
    END IF;
END;
$$;

ROLLBACK;
