CREATE FUNCTION public.can_review_vendor_applications()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT public.admin_vendor_session((SELECT auth.uid()));
$$;

REVOKE ALL ON FUNCTION public.can_review_vendor_applications() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_review_vendor_applications() TO authenticated;

CREATE POLICY "Admins can read vendor applications for realtime"
    ON public.vendor_applications
    FOR SELECT TO authenticated
    USING ((SELECT public.can_review_vendor_applications()));

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'vendor_applications'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.vendor_applications;
    END IF;
END;
$$;
