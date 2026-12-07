ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.user_roles, public.roles FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public.roles_id_seq FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles, public.roles TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.roles_id_seq TO service_role;

CREATE OR REPLACE FUNCTION public.admin_vendor_session(p_actor uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM auth.users AS account
        JOIN public.users AS profile ON profile.user_id = account.id
        JOIN public.user_roles AS assignment ON assignment.user_id = account.id
        JOIN public.roles AS assigned_role ON assigned_role.id = assignment.role_id
        WHERE account.id = p_actor
          AND assigned_role.name = 'admin'
          AND profile.status = 'active'
          AND account.deleted_at IS NULL
          AND (account.banned_until IS NULL OR account.banned_until <= now())
    );
$$;

REVOKE ALL ON FUNCTION public.admin_vendor_session(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_vendor_session(uuid) TO service_role;
