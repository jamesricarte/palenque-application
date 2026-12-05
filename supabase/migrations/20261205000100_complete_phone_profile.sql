DROP POLICY "Enable insert for users based on user_id" ON public.users;
DROP POLICY "Enable delete for authenticated users only" ON public.users;

ALTER POLICY "Enable update for authenticated users only" ON public.users
    USING ((SELECT auth.uid()) = user_id)
    WITH CHECK ((SELECT auth.uid()) = user_id);

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.users FROM anon, authenticated;
GRANT UPDATE (birth_date, profile_image_path) ON public.users TO authenticated;

CREATE FUNCTION public.complete_phone_profile(
    first_name_input text,
    last_name_input text,
    email_input text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    caller_id uuid := auth.uid();
    verified_phone text;
    first_name_value text := nullif(regexp_replace(first_name_input, '^\s+|\s+$', '', 'g'), '');
    last_name_value text := nullif(regexp_replace(last_name_input, '^\s+|\s+$', '', 'g'), '');
    email_value text := nullif(regexp_replace(email_input, '^\s+|\s+$', '', 'g'), '');
BEGIN
    SELECT '+' || ltrim(phone, '+') INTO verified_phone
    FROM auth.users
    WHERE id = caller_id
      AND phone_confirmed_at IS NOT NULL
      AND deleted_at IS NULL
      AND phone ~ '^\+?[1-9][0-9]{1,14}$';

    IF verified_phone IS NULL THEN
        RAISE EXCEPTION 'Verify your mobile number before completing your profile.' USING ERRCODE = '42501';
    END IF;

    IF first_name_value IS NULL OR last_name_value IS NULL THEN
        RAISE EXCEPTION 'Enter your first and last name.' USING ERRCODE = '22023';
    END IF;

    IF email_value IS NOT NULL AND email_value !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN
        RAISE EXCEPTION 'Enter a valid email address.' USING ERRCODE = '22023';
    END IF;

    INSERT INTO public.users AS profile (user_id, phone, first_name, last_name, email)
    VALUES (caller_id, verified_phone, first_name_value, last_name_value, email_value)
    ON CONFLICT (user_id) DO UPDATE
    SET first_name = EXCLUDED.first_name,
        last_name = EXCLUDED.last_name,
        email = EXCLUDED.email
    WHERE profile.phone = EXCLUDED.phone
      AND (
          coalesce(profile.first_name, '') ~ '^\s*$'
          OR coalesce(profile.last_name, '') ~ '^\s*$'
      );

    IF NOT FOUND AND NOT EXISTS (
        SELECT FROM public.users WHERE user_id = caller_id AND phone = verified_phone
    ) THEN
        RAISE EXCEPTION 'The verified mobile number does not match your profile.' USING ERRCODE = '22023';
    END IF;
EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'This mobile number is already linked to a profile.' USING ERRCODE = '23505';
END;
$$;

REVOKE ALL ON FUNCTION public.complete_phone_profile(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_phone_profile(text, text, text) TO authenticated;
