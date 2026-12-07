DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM public.user_roles) THEN
        RAISE EXCEPTION 'Cannot convert user_roles.user_id from bigint to uuid while rows exist; migrate existing role assignments with an explicit user mapping first.';
    END IF;
END;
$$;

ALTER TABLE public.user_roles
    ALTER COLUMN user_id TYPE uuid USING user_id::text::uuid;

ALTER TABLE public.user_roles
    ADD CONSTRAINT user_roles_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;
