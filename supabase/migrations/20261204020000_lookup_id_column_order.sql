DO $lookup_column_order$
DECLARE
  table_record record;
  foreign_key_record record;
  constraint_record record;
  policy_record record;
  privilege_record record;
  column_record record;
  sequence_record record;
  policy_roles text;
  policy_sql text;
  sequence_name text;
  replacement_name text;
BEGIN
  LOCK TABLE public.categories, public.units, public.products IN ACCESS EXCLUSIVE MODE;

  IF EXISTS (
    WITH expected_columns(table_name, column_name, data_type, not_null, identity_column) AS (
      VALUES ('categories', 'id', 'bigint'::regtype, true, true),
        ('categories', 'name', 'text'::regtype, true, false),
        ('categories', 'image_path', 'text'::regtype, false, false),
        ('units', 'id', 'bigint'::regtype, true, true),
        ('units', 'name', 'text'::regtype, true, false)
    ), actual_columns AS (
      SELECT relation.relname AS table_name, attribute.attname AS column_name,
        attribute.atttypid AS data_type, attribute.attnotnull AS not_null,
        attribute.attidentity <> '' AS identity_column, attribute.attacl, attribute.attcollation,
        attribute.attstorage, attribute.attgenerated, default_entry.adbin
      FROM pg_class relation JOIN pg_attribute attribute ON attribute.attrelid = relation.oid
      LEFT JOIN pg_attrdef default_entry ON default_entry.adrelid = relation.oid AND default_entry.adnum = attribute.attnum
      WHERE relation.oid IN ('public.categories'::regclass, 'public.units'::regclass)
        AND attribute.attnum > 0 AND NOT attribute.attisdropped
    )
    SELECT 1 FROM expected_columns expected FULL JOIN actual_columns actual USING (table_name, column_name)
    WHERE expected.column_name IS NULL OR actual.column_name IS NULL
      OR expected.data_type <> actual.data_type OR expected.not_null <> actual.not_null
      OR expected.identity_column <> actual.identity_column OR actual.attacl IS NOT NULL
      OR actual.attcollation NOT IN (0, 'default'::regcollation)
      OR actual.attstorage <> (SELECT typstorage FROM pg_type WHERE oid = actual.data_type)
      OR actual.attgenerated <> '' OR actual.adbin IS NOT NULL
  ) OR EXISTS (
    SELECT 1 FROM pg_class WHERE oid IN ('public.categories'::regclass, 'public.units'::regclass)
      AND (relreplident <> 'd' OR reloptions IS NOT NULL)
  ) OR EXISTS (
    SELECT 1 FROM pg_publication_rel WHERE prrelid IN ('public.categories'::regclass, 'public.units'::regclass)
  ) THEN
    RAISE EXCEPTION 'Lookup table shape or metadata differs from the supported column reorder schema';
  END IF;

  CREATE TEMP TABLE lookup_column_order_metadata ON COMMIT DROP AS
  SELECT relation.oid AS original_oid, relation.relname AS table_name,
    pg_get_userbyid(relation.relowner) AS owner_name,
    relation.relrowsecurity AS row_security, relation.relforcerowsecurity AS force_row_security,
    obj_description(relation.oid, 'pg_class') AS table_comment,
    (SELECT jsonb_agg(jsonb_build_object('name', attribute.attname,
      'comment', col_description(attribute.attrelid, attribute.attnum)))
      FROM pg_attribute attribute
      WHERE attribute.attrelid = relation.oid AND attribute.attnum > 0 AND NOT attribute.attisdropped) AS column_comments,
    (SELECT jsonb_agg(jsonb_build_object('name', constraint_entry.conname,
      'definition', pg_get_constraintdef(constraint_entry.oid)))
      FROM pg_constraint constraint_entry WHERE constraint_entry.conrelid = relation.oid) AS constraints,
    (SELECT jsonb_agg(to_jsonb(policy_entry)) FROM pg_policies policy_entry
      WHERE policy_entry.schemaname = 'public' AND policy_entry.tablename = relation.relname) AS policies,
    (SELECT jsonb_agg(jsonb_build_object('grantee', privilege_entry.grantee,
      'privilege', privilege_entry.privilege_type, 'grantable', privilege_entry.is_grantable))
      FROM aclexplode(coalesce(relation.relacl, acldefault('r', relation.relowner))) privilege_entry) AS privileges,
    identity_attribute.attidentity AS identity_mode,
    sequence_relation.relname AS sequence_name,
    pg_get_userbyid(sequence_relation.relowner) AS sequence_owner,
    obj_description(sequence_relation.oid, 'pg_class') AS sequence_comment,
    (SELECT jsonb_agg(jsonb_build_object('grantee', privilege_entry.grantee,
      'privilege', privilege_entry.privilege_type, 'grantable', privilege_entry.is_grantable))
      FROM aclexplode(coalesce(sequence_relation.relacl, acldefault('S', sequence_relation.relowner))) privilege_entry) AS sequence_privileges,
    sequence_options.seqstart, sequence_options.seqincrement, sequence_options.seqmax,
    sequence_options.seqmin, sequence_options.seqcache, sequence_options.seqcycle,
    NULL::bigint AS sequence_last_value, NULL::boolean AS sequence_is_called
  FROM pg_class relation
  JOIN pg_attribute identity_attribute ON identity_attribute.attrelid = relation.oid AND identity_attribute.attname = 'id'
  JOIN pg_class sequence_relation ON sequence_relation.oid = pg_get_serial_sequence(format('public.%I', relation.relname), 'id')::regclass
  JOIN pg_sequence sequence_options ON sequence_options.seqrelid = sequence_relation.oid
  WHERE relation.oid IN ('public.categories'::regclass, 'public.units'::regclass);

  CREATE TEMP TABLE lookup_column_order_foreign_keys ON COMMIT DROP AS
  SELECT namespace_entry.nspname AS schema_name, relation.relname AS table_name,
    constraint_entry.conname AS constraint_name, pg_get_constraintdef(constraint_entry.oid) AS definition
  FROM pg_constraint constraint_entry
  JOIN pg_class relation ON relation.oid = constraint_entry.conrelid
  JOIN pg_namespace namespace_entry ON namespace_entry.oid = relation.relnamespace
  WHERE constraint_entry.contype = 'f'
    AND constraint_entry.confrelid IN ('public.categories'::regclass, 'public.units'::regclass);

  IF EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgrelid IN ('public.categories'::regclass, 'public.units'::regclass) AND NOT tgisinternal
  ) OR EXISTS (
    SELECT 1 FROM pg_index index_entry
    WHERE index_entry.indrelid IN ('public.categories'::regclass, 'public.units'::regclass)
      AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conindid = index_entry.indexrelid)
  ) THEN
    RAISE EXCEPTION 'Lookup tables have additional triggers or indexes that require explicit preservation';
  END IF;

  FOR table_record IN SELECT * FROM lookup_column_order_metadata LOOP
    EXECUTE format('SELECT last_value, is_called FROM public.%I', table_record.sequence_name) INTO sequence_record;
    UPDATE lookup_column_order_metadata
      SET sequence_last_value = sequence_record.last_value, sequence_is_called = sequence_record.is_called
      WHERE original_oid = table_record.original_oid;
  END LOOP;

  FOR foreign_key_record IN SELECT * FROM lookup_column_order_foreign_keys LOOP
    EXECUTE format('ALTER TABLE %I.%I DROP CONSTRAINT %I', foreign_key_record.schema_name,
      foreign_key_record.table_name, foreign_key_record.constraint_name);
  END LOOP;

  FOR table_record IN SELECT * FROM lookup_column_order_metadata LOOP
    replacement_name := table_record.table_name || '_column_order';

    EXECUTE format('CREATE TABLE public.%I (id bigint NOT NULL, name text NOT NULL%s)',
      replacement_name, CASE WHEN table_record.table_name = 'categories' THEN ', image_path text' ELSE '' END);
    EXECUTE format('ALTER TABLE public.%I ALTER COLUMN id ADD GENERATED %s AS IDENTITY
      (START WITH %s INCREMENT BY %s MINVALUE %s MAXVALUE %s CACHE %s %s)',
      replacement_name, CASE WHEN table_record.identity_mode = 'a' THEN 'ALWAYS' ELSE 'BY DEFAULT' END,
      table_record.seqstart, table_record.seqincrement, table_record.seqmin, table_record.seqmax,
      table_record.seqcache, CASE WHEN table_record.seqcycle THEN 'CYCLE' ELSE 'NO CYCLE' END);
    EXECUTE format('INSERT INTO public.%I (%s) OVERRIDING SYSTEM VALUE SELECT %s FROM public.%I',
      replacement_name, CASE WHEN table_record.table_name = 'categories' THEN 'id, name, image_path' ELSE 'id, name' END,
      CASE WHEN table_record.table_name = 'categories' THEN 'id, name, image_path' ELSE 'id, name' END,
      table_record.table_name);

    EXECUTE format('DROP TABLE public.%I', table_record.table_name);
    EXECUTE format('ALTER TABLE public.%I RENAME TO %I', replacement_name, table_record.table_name);
    sequence_name := replacement_name || '_id_seq';
    EXECUTE format('ALTER SEQUENCE public.%I RENAME TO %I', sequence_name, table_record.sequence_name);
    EXECUTE format('ALTER TABLE public.%I OWNER TO %I', table_record.table_name, table_record.owner_name);
    EXECUTE format('ALTER SEQUENCE public.%I OWNER TO %I', table_record.sequence_name, table_record.sequence_owner);
    EXECUTE format('COMMENT ON SEQUENCE public.%I IS %L', table_record.sequence_name, table_record.sequence_comment);
    PERFORM setval(format('public.%I', table_record.sequence_name)::regclass,
      table_record.sequence_last_value, table_record.sequence_is_called);

    FOR constraint_record IN SELECT * FROM jsonb_to_recordset(table_record.constraints) AS constraint_entry(name text, definition text) LOOP
      EXECUTE format('ALTER TABLE public.%I ADD CONSTRAINT %I %s', table_record.table_name,
        constraint_record.name, constraint_record.definition);
    END LOOP;

    EXECUTE format('ALTER TABLE public.%I %s ROW LEVEL SECURITY', table_record.table_name,
      CASE WHEN table_record.row_security THEN 'ENABLE' ELSE 'DISABLE' END);
    EXECUTE format('ALTER TABLE public.%I %s FORCE ROW LEVEL SECURITY', table_record.table_name,
      CASE WHEN table_record.force_row_security THEN '' ELSE 'NO' END);
    EXECUTE format('COMMENT ON TABLE public.%I IS %L', table_record.table_name, table_record.table_comment);

    FOR column_record IN SELECT * FROM jsonb_to_recordset(table_record.column_comments) AS column_entry(name text, comment text) LOOP
      EXECUTE format('COMMENT ON COLUMN public.%I.%I IS %L', table_record.table_name, column_record.name, column_record.comment);
    END LOOP;

    FOR policy_record IN SELECT * FROM jsonb_to_recordset(table_record.policies)
      AS policy_entry(policyname text, permissive text, roles text[], cmd text, qual text, with_check text) LOOP
      SELECT string_agg(CASE WHEN role_name = 'public' THEN 'PUBLIC' ELSE quote_ident(role_name) END, ', ')
        INTO policy_roles FROM unnest(policy_record.roles) role_name;
      policy_sql := format('CREATE POLICY %I ON public.%I AS %s FOR %s TO %s', policy_record.policyname,
        table_record.table_name, policy_record.permissive, policy_record.cmd, policy_roles);
      IF policy_record.qual IS NOT NULL THEN policy_sql := policy_sql || ' USING (' || policy_record.qual || ')'; END IF;
      IF policy_record.with_check IS NOT NULL THEN policy_sql := policy_sql || ' WITH CHECK (' || policy_record.with_check || ')'; END IF;
      EXECUTE policy_sql;
    END LOOP;

    FOR privilege_record IN
      SELECT DISTINCT grantee FROM aclexplode((SELECT relacl FROM pg_class WHERE oid = format('public.%I', table_record.table_name)::regclass))
    LOOP
      EXECUTE format('REVOKE ALL ON TABLE public.%I FROM %s', table_record.table_name,
        CASE WHEN privilege_record.grantee = 0 THEN 'PUBLIC' ELSE quote_ident(pg_get_userbyid(privilege_record.grantee)) END);
    END LOOP;

    FOR privilege_record IN SELECT * FROM jsonb_to_recordset(table_record.privileges)
      AS privilege_entry(grantee oid, privilege text, grantable boolean) LOOP
      EXECUTE format('GRANT %s ON TABLE public.%I TO %s%s', privilege_record.privilege, table_record.table_name,
        CASE WHEN privilege_record.grantee = 0 THEN 'PUBLIC' ELSE quote_ident(pg_get_userbyid(privilege_record.grantee)) END,
        CASE WHEN privilege_record.grantable THEN ' WITH GRANT OPTION' ELSE '' END);
    END LOOP;

    FOR privilege_record IN
      SELECT DISTINCT grantee FROM aclexplode((SELECT relacl FROM pg_class WHERE oid = format('public.%I', table_record.sequence_name)::regclass))
    LOOP
      EXECUTE format('REVOKE ALL ON SEQUENCE public.%I FROM %s', table_record.sequence_name,
        CASE WHEN privilege_record.grantee = 0 THEN 'PUBLIC' ELSE quote_ident(pg_get_userbyid(privilege_record.grantee)) END);
    END LOOP;

    FOR privilege_record IN SELECT * FROM jsonb_to_recordset(table_record.sequence_privileges)
      AS privilege_entry(grantee oid, privilege text, grantable boolean) LOOP
      EXECUTE format('GRANT %s ON SEQUENCE public.%I TO %s%s', privilege_record.privilege, table_record.sequence_name,
        CASE WHEN privilege_record.grantee = 0 THEN 'PUBLIC' ELSE quote_ident(pg_get_userbyid(privilege_record.grantee)) END,
        CASE WHEN privilege_record.grantable THEN ' WITH GRANT OPTION' ELSE '' END);
    END LOOP;
  END LOOP;

  FOR foreign_key_record IN SELECT * FROM lookup_column_order_foreign_keys LOOP
    EXECUTE format('ALTER TABLE %I.%I ADD CONSTRAINT %I %s', foreign_key_record.schema_name,
      foreign_key_record.table_name, foreign_key_record.constraint_name, foreign_key_record.definition);
  END LOOP;

  NOTIFY pgrst, 'reload schema';
END;
$lookup_column_order$;
