\set ON_ERROR_STOP on

BEGIN;

SELECT set_config('test.registration_owner_id', gen_random_uuid()::text, true);
SELECT set_config('test.registration_other_id', gen_random_uuid()::text, true);
SELECT set_config('test.registration_unverified_id', gen_random_uuid()::text, true);

INSERT INTO auth.users (id, aud, role, phone, phone_confirmed_at)
VALUES
    (current_setting('test.registration_owner_id')::uuid, 'authenticated', 'authenticated', '639990000001', now()),
    (current_setting('test.registration_other_id')::uuid, 'authenticated', 'authenticated', '639990000002', now()),
    (current_setting('test.registration_unverified_id')::uuid, 'authenticated', 'authenticated', '639990000003', NULL);

INSERT INTO public.users (user_id, phone, first_name, delivery_address)
VALUES (current_setting('test.registration_other_id')::uuid, '+639990000002', 'Partial', 'Existing delivery address');

SELECT set_config('request.jwt.claim.sub', current_setting('test.registration_unverified_id'), true);
SET LOCAL ROLE authenticated;

DO $$
BEGIN
    BEGIN
        PERFORM public.complete_phone_profile('Unverified', 'Account');
        RAISE EXCEPTION 'An unverified Auth phone cannot complete a profile';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    BEGIN
        INSERT INTO public.users (user_id, phone)
        VALUES (auth.uid(), '+639990000003');
        RAISE EXCEPTION 'Direct profile INSERT bypassed phone verification';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;
END;
$$;

SELECT set_config('request.jwt.claim.sub', current_setting('test.registration_other_id'), true);
SELECT public.complete_phone_profile('Partially Registered', 'User', NULL);

SELECT set_config('request.jwt.claim.sub', current_setting('test.registration_owner_id'), true);
SELECT public.complete_phone_profile('  Original  ', 'Owner', ' owner@example.com ');
SELECT public.complete_phone_profile('Overwrite', 'Attempt');

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM public.get_my_profile()
        WHERE user_id = auth.uid()
          AND phone = '+639990000001'
          AND first_name = 'Original'
          AND last_name = 'Owner'
          AND email = 'owner@example.com'
          AND delivery_address IS NULL
    ) THEN
        RAISE EXCEPTION 'Enrollment must normalize inputs, and repeat submission must preserve the completed profile';
    END IF;

    IF public.get_my_roles() <> ARRAY['consumer'] THEN
        RAISE EXCEPTION 'Profile completion must enroll the verified account as a consumer';
    END IF;

    PERFORM set_config('request.jwt.claim.sub', current_setting('test.registration_other_id'), true);
    IF NOT EXISTS (
        SELECT FROM public.get_my_profile()
        WHERE user_id = current_setting('test.registration_other_id')::uuid
          AND phone = '+639990000002'
          AND first_name = 'Partially Registered'
          AND last_name = 'User'
          AND email IS NULL
          AND delivery_address = 'Existing delivery address'
    ) THEN
        RAISE EXCEPTION 'Enrollment must complete an existing partial profile without changing its address';
    END IF;
    IF public.get_my_roles() <> ARRAY['consumer'] THEN
        RAISE EXCEPTION 'Completing a partial profile must enroll its linked account as a consumer';
    END IF;
    PERFORM set_config('request.jwt.claim.sub', current_setting('test.registration_owner_id'), true);

    UPDATE public.users SET profile_image_path = 'allowed.png' WHERE user_id = auth.uid();
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Account owners must retain profile image writes';
    END IF;

    UPDATE public.users SET birth_date = '2000-01-01' WHERE user_id = auth.uid();
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Account owners must retain birth date writes';
    END IF;

    UPDATE public.users SET profile_image_path = 'forbidden.png'
    WHERE user_id = current_setting('test.registration_other_id')::uuid;
    IF FOUND THEN
        RAISE EXCEPTION 'Cross-account profile updates must be rejected';
    END IF;

    BEGIN
        UPDATE public.users SET phone = '+639990000004' WHERE user_id = auth.uid();
        RAISE EXCEPTION 'Clients cannot change the registered phone directly';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    BEGIN
        UPDATE public.users SET status = 'active' WHERE user_id = auth.uid();
        RAISE EXCEPTION 'Clients cannot change account status directly';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    BEGIN
        DELETE FROM public.users WHERE user_id = auth.uid();
        RAISE EXCEPTION 'Clients cannot delete public user profiles directly';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    IF EXISTS (SELECT FROM public.addresses WHERE owner_id = auth.uid()) THEN
        RAISE EXCEPTION 'Enrollment must not insert an address';
    END IF;
END;
$$;

SELECT set_config('request.jwt.claim.sub', '', true);
DO $$
BEGIN
    BEGIN
        PERFORM public.complete_phone_profile('Missing', 'Identity');
        RAISE EXCEPTION 'Profile completion must require a user identity';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;
END;
$$;

RESET ROLE;
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub', current_setting('test.registration_owner_id'), true);
DO $$
BEGIN
    BEGIN
        PERFORM public.complete_phone_profile('Anonymous', 'Caller');
        RAISE EXCEPTION 'Anonymous callers cannot invoke profile completion';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;

    IF NOT EXISTS (
        SELECT FROM public.country_calling_codes
        WHERE country_code = 'PH' AND calling_code = '+63' AND flag_path = 'PH.png'
    ) THEN
        RAISE EXCEPTION 'The Philippines calling code must be readable by signed-out clients';
    END IF;

    BEGIN
        UPDATE public.country_calling_codes SET flag_path = 'tampered.png' WHERE country_code = 'PH';
        RAISE EXCEPTION 'Country calling codes must be read-only for clients';
    EXCEPTION WHEN insufficient_privilege THEN
        NULL;
    END;
END;
$$;

RESET ROLE;
DO $$
BEGIN
    IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.users'::regclass) THEN
        RAISE EXCEPTION 'Row-level security must remain enabled for public.users';
    END IF;
END;
$$;

ROLLBACK;
