DROP POLICY IF EXISTS "Enable update for authenticated users only" ON public.orders;

REVOKE UPDATE ON public.orders FROM anon, authenticated;
