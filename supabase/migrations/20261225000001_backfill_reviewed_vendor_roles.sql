INSERT INTO public.user_roles (user_id, role_id)
SELECT DISTINCT application.user_id, vendor_role.id
FROM public.vendor_applications AS application
JOIN public.vendors AS vendor
    ON vendor.user_id = application.user_id
    AND vendor.market_id = application.market_id
    AND vendor.vendor_status = 'approved'
JOIN public.users AS profile ON profile.user_id = application.user_id
JOIN auth.users AS account ON account.id = profile.user_id
CROSS JOIN public.roles AS vendor_role
WHERE application.status = 'approved'
    -- The admin approval migration removed client writes to approval fields.
    AND application.created_at >= TIMESTAMP '2026-12-06 00:00:00'
    AND application.reviewed_at >= application.created_at
    AND application.reviewed_at <= (now() AT TIME ZONE 'UTC')
    AND profile.status = 'active'
    AND account.deleted_at IS NULL
    AND (account.banned_until IS NULL OR account.banned_until <= now())
    AND vendor_role.name = 'vendor'
    AND 'admin' <> ALL (palenque_private.account_roles(application.user_id))
    AND NOT EXISTS (
        SELECT 1
        FROM public.user_roles AS assignment
        WHERE assignment.user_id = application.user_id
            AND assignment.role_id = vendor_role.id
    );
