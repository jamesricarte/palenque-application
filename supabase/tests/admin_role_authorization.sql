\set ON_ERROR_STOP on

BEGIN;

SELECT set_config('test.assigned_admin_id', gen_random_uuid()::text, true);
SELECT set_config('test.metadata_admin_id', gen_random_uuid()::text, true);

INSERT INTO auth.users (id, aud, role, raw_app_meta_data, raw_user_meta_data)
VALUES
    (current_setting('test.assigned_admin_id')::uuid, 'authenticated', 'authenticated', '{}', '{}'),
    (current_setting('test.metadata_admin_id')::uuid, 'authenticated', 'authenticated', '{"palenque_role":"admin"}', '{"palenque_role":"admin"}');

INSERT INTO public.users (user_id, phone)
VALUES
    (current_setting('test.assigned_admin_id')::uuid, '+639990009806'),
    (current_setting('test.metadata_admin_id')::uuid, '+639990009807');

SET LOCAL ROLE service_role;

INSERT INTO public.user_roles (user_id, role_id)
SELECT current_setting('test.assigned_admin_id')::uuid, id
FROM public.roles
WHERE name = 'admin';

DO $$
BEGIN
    IF NOT public.admin_vendor_session(current_setting('test.assigned_admin_id')::uuid)
        OR public.admin_vendor_session(current_setting('test.metadata_admin_id')::uuid) THEN
        RAISE EXCEPTION 'Only a live table assignment may authorize admin access';
    END IF;
END;
$$;

RESET ROLE;

DO $$
DECLARE
    client_role text;
    table_name text;
    operation text;
BEGIN
    FOREACH client_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
        FOREACH table_name IN ARRAY ARRAY['roles', 'user_roles'] LOOP
            FOREACH operation IN ARRAY ARRAY['INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'TRIGGER', 'REFERENCES'] LOOP
                IF has_table_privilege(client_role, 'public.' || table_name, operation) THEN
                    RAISE EXCEPTION '% retains % on %', client_role, operation, table_name;
                END IF;
            END LOOP;
        END LOOP;

        IF has_function_privilege(client_role, 'public.admin_vendor_session(uuid)', 'EXECUTE') THEN
            RAISE EXCEPTION '% can call a privileged authorization function', client_role;
        END IF;
    END LOOP;
END;
$$;

SELECT set_config('request.jwt.claim.sub', current_setting('test.metadata_admin_id'), true);
SET LOCAL ROLE authenticated;

DO $$
BEGIN
    BEGIN
        INSERT INTO public.user_roles (user_id, role_id)
        VALUES (auth.uid(), 3);
        RAISE EXCEPTION 'An authenticated user assigned themselves a role';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;

    BEGIN
        UPDATE public.user_roles SET role_id = 3 WHERE user_id = auth.uid();
        RAISE EXCEPTION 'An authenticated user changed their role';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;

    BEGIN
        DELETE FROM public.user_roles WHERE user_id = auth.uid();
        RAISE EXCEPTION 'An authenticated user deleted role assignments';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;

    BEGIN
        INSERT INTO public.roles (name) VALUES ('admin');
        RAISE EXCEPTION 'An authenticated user created a privileged role';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;

    BEGIN
        UPDATE public.roles SET name = 'admin' WHERE name = 'consumer';
        RAISE EXCEPTION 'An authenticated user renamed a role to admin';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;

    BEGIN
        TRUNCATE public.user_roles;
        RAISE EXCEPTION 'An authenticated user truncated role assignments';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
END;
$$;

RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '', true);

UPDATE public.users SET status = 'suspended'
WHERE user_id = current_setting('test.assigned_admin_id')::uuid;

DO $$
BEGIN
    IF public.admin_vendor_session(current_setting('test.assigned_admin_id')::uuid) THEN
        RAISE EXCEPTION 'A suspended profile retained admin access';
    END IF;
END;
$$;

UPDATE public.users SET status = 'active'
WHERE user_id = current_setting('test.assigned_admin_id')::uuid;
UPDATE auth.users SET banned_until = now() + interval '1 hour'
WHERE id = current_setting('test.assigned_admin_id')::uuid;

DO $$
BEGIN
    IF public.admin_vendor_session(current_setting('test.assigned_admin_id')::uuid) THEN
        RAISE EXCEPTION 'A banned Auth account retained admin access';
    END IF;
END;
$$;

UPDATE auth.users SET banned_until = NULL, deleted_at = now()
WHERE id = current_setting('test.assigned_admin_id')::uuid;

DO $$
BEGIN
    IF public.admin_vendor_session(current_setting('test.assigned_admin_id')::uuid) THEN
        RAISE EXCEPTION 'A deleted Auth account retained admin access';
    END IF;
END;
$$;

UPDATE auth.users SET deleted_at = NULL
WHERE id = current_setting('test.assigned_admin_id')::uuid;

SET LOCAL ROLE service_role;

DELETE FROM public.user_roles
WHERE user_id = current_setting('test.assigned_admin_id')::uuid;

DO $$
BEGIN
    IF public.admin_vendor_session(current_setting('test.assigned_admin_id')::uuid) THEN
        RAISE EXCEPTION 'A revoked table assignment retained admin access';
    END IF;

    BEGIN
        PERFORM public.admin_vendor_applications(current_setting('test.assigned_admin_id')::uuid, 'all', '', 1, false);
        RAISE EXCEPTION 'A revoked admin retained access through the list RPC';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
END;
$$;

ROLLBACK;
