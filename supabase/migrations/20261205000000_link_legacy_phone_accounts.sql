WITH legacy_accounts AS (
    SELECT legacy_user.id, split_part(legacy_user.email, '@', 1) AS phone
    FROM auth.users AS legacy_user
    LEFT JOIN public.users AS profile ON profile.user_id = legacy_user.id
    WHERE legacy_user.email ~ '^\+63[0-9]{10}@palenque\.dev$'
      AND legacy_user.email_confirmed_at IS NOT NULL
      AND legacy_user.phone IS NULL
      AND legacy_user.phone_confirmed_at IS NULL
      AND NULLIF(legacy_user.phone_change, '') IS NULL
      AND legacy_user.deleted_at IS NULL
      AND NOT legacy_user.is_sso_user
      AND (profile.user_id IS NULL OR profile.phone = split_part(legacy_user.email, '@', 1))
), available_accounts AS (
    SELECT legacy.id, ltrim(legacy.phone, '+') AS phone
    FROM legacy_accounts AS legacy
    WHERE NOT EXISTS (
        SELECT FROM auth.users AS claimed
        WHERE ltrim(claimed.phone, '+') = ltrim(legacy.phone, '+')
           OR ltrim(claimed.phone_change, '+') = ltrim(legacy.phone, '+')
    ) AND NOT EXISTS (
        SELECT FROM public.users AS profile
        WHERE ltrim(profile.phone, '+') = ltrim(legacy.phone, '+')
          AND profile.user_id <> legacy.id
    ) AND NOT EXISTS (
        SELECT FROM auth.identities AS identity
        WHERE identity.provider = 'phone'
          AND (
              identity.user_id = legacy.id
              OR identity.provider_id = legacy.id::text
              OR ltrim(identity.identity_data ->> 'phone', '+') = ltrim(legacy.phone, '+')
          )
    )
), linked_accounts AS (
    UPDATE auth.users AS auth_user
    SET phone = legacy.phone,
        raw_app_meta_data = jsonb_set(
            coalesce(auth_user.raw_app_meta_data, '{}'::jsonb),
            '{providers}',
            CASE
                WHEN auth_user.raw_app_meta_data -> 'providers' ? 'phone'
                    THEN auth_user.raw_app_meta_data -> 'providers'
                WHEN jsonb_typeof(auth_user.raw_app_meta_data -> 'providers') = 'array'
                    THEN (auth_user.raw_app_meta_data -> 'providers') || '["phone"]'::jsonb
                ELSE '["email", "phone"]'::jsonb
            END
        )
    FROM available_accounts AS legacy
    WHERE auth_user.id = legacy.id
    RETURNING auth_user.id, auth_user.phone
)
INSERT INTO auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
SELECT id::text, id, jsonb_build_object('sub', id::text, 'phone', phone), 'phone', now(), now()
FROM linked_accounts;
