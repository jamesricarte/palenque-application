\set ON_ERROR_STOP on

BEGIN;

INSERT INTO public.categories (id, name, image_path) VALUES (-920001, 'Column order category fixture', 'category-images/-920001/-920001.png');
INSERT INTO public.units (id, name) VALUES (-920001, 'Column order unit fixture');

DO $$
DECLARE
  test_user_id uuid := gen_random_uuid();
BEGIN
  INSERT INTO auth.users (id, aud, role) VALUES (test_user_id, 'authenticated', 'authenticated');
  INSERT INTO public.users (user_id, first_name, last_name, phone)
    VALUES (test_user_id, 'Column', 'Order', 'column-order-' || test_user_id);
  INSERT INTO public.markets (id, name, coordinates, status)
    VALUES (-920001, 'Column order market fixture', '{"latitude":13.15,"longitude":123.75}', 'open');
  INSERT INTO public.vendors (id, user_id, market_id, vendor_status)
    VALUES (-920001, test_user_id, -920001, 'approved');
  INSERT INTO public.products (id, vendor_id, name, category, price, unit, stock)
    VALUES (-920001, -920001, 'Column order product fixture', -920001, 12.5, -920001, 20);
END;
$$;

COMMENT ON SEQUENCE public.categories_id_seq IS 'Preserved category sequence comment';
COMMENT ON SEQUENCE public.units_id_seq IS 'Preserved unit sequence comment';
COMMENT ON TABLE public.categories IS 'Preserved category table comment';
COMMENT ON COLUMN public.categories.id IS 'Preserved category ID comment';
COMMENT ON COLUMN public.categories.name IS 'Preserved category name comment';
COMMENT ON COLUMN public.categories.image_path IS 'Preserved category image comment';
COMMENT ON TABLE public.units IS 'Preserved unit table comment';
COMMENT ON COLUMN public.units.id IS 'Preserved unit ID comment';
COMMENT ON COLUMN public.units.name IS 'Preserved unit name comment';

CREATE FUNCTION pg_temp.lookup_column_order_snapshot()
RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE
  snapshot jsonb;
  category_sequence record;
  unit_sequence record;
BEGIN
  SELECT last_value, is_called INTO category_sequence FROM public.categories_id_seq;
  SELECT last_value, is_called INTO unit_sequence FROM public.units_id_seq;

  SELECT jsonb_build_object(
    'categories', (SELECT jsonb_agg(to_jsonb(category) ORDER BY id) FROM public.categories category),
    'units', (SELECT jsonb_agg(to_jsonb(unit) ORDER BY id) FROM public.units unit),
    'products', (SELECT jsonb_agg(to_jsonb(product) ORDER BY id) FROM public.products product),
    'table_metadata', (SELECT jsonb_agg(jsonb_build_object('name', relname, 'owner', relowner,
      'rls', relrowsecurity, 'force_rls', relforcerowsecurity, 'comment', obj_description(oid, 'pg_class')) ORDER BY relname)
      FROM pg_class WHERE oid IN ('public.categories'::regclass, 'public.units'::regclass)),
    'column_metadata', (SELECT jsonb_agg(jsonb_build_object('table', attrelid::regclass::text, 'name', attname,
      'type', atttypid, 'nullable', NOT attnotnull, 'identity', attidentity,
      'comment', col_description(attrelid, attnum)) ORDER BY attrelid::regclass::text, attname)
      FROM pg_attribute WHERE attrelid IN ('public.categories'::regclass, 'public.units'::regclass) AND attnum > 0 AND NOT attisdropped),
    'constraints', (SELECT jsonb_agg(jsonb_build_object('table', conrelid::regclass::text, 'name', conname,
      'definition', pg_get_constraintdef(oid), 'validated', convalidated, 'deferrable', condeferrable,
      'deferred', condeferred) ORDER BY conname)
      FROM pg_constraint WHERE conrelid IN ('public.categories'::regclass, 'public.units'::regclass)
        OR confrelid IN ('public.categories'::regclass, 'public.units'::regclass)),
    'policies', (SELECT jsonb_agg(to_jsonb(policy) ORDER BY tablename, policyname)
      FROM pg_policies policy WHERE schemaname = 'public' AND tablename IN ('categories', 'units')),
    'privileges', (SELECT jsonb_agg(jsonb_build_object('relation', relation.relname, 'grantor', privilege.grantor,
      'grantee', privilege.grantee, 'privilege', privilege.privilege_type, 'grantable', privilege.is_grantable)
      ORDER BY relation.relname, privilege.grantor, privilege.grantee, privilege.privilege_type)
      FROM pg_class relation CROSS JOIN LATERAL aclexplode(relation.relacl) privilege
      WHERE relation.oid IN ('public.categories'::regclass, 'public.units'::regclass,
        'public.categories_id_seq'::regclass, 'public.units_id_seq'::regclass)),
    'sequence_options', (SELECT jsonb_agg(to_jsonb(sequence_entry) - 'last_value' ORDER BY sequencename)
      FROM pg_sequences sequence_entry WHERE schemaname = 'public' AND sequencename IN ('categories_id_seq', 'units_id_seq')),
    'sequence_comments', (SELECT jsonb_agg(jsonb_build_object('name', relname, 'comment', obj_description(oid, 'pg_class')) ORDER BY relname)
      FROM pg_class WHERE oid IN ('public.categories_id_seq'::regclass, 'public.units_id_seq'::regclass)),
    'sequence_state', jsonb_build_object('categories', to_jsonb(category_sequence), 'units', to_jsonb(unit_sequence)),
    'functions', (SELECT jsonb_agg(jsonb_build_object('signature', oid::regprocedure::text, 'definition', pg_get_functiondef(oid)) ORDER BY oid::regprocedure::text)
      FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND proname IN ('get_top_products_by_category',
        'get_top_products_by_market', 'get_top_vendors_by_category', 'get_top_vendors_by_market', 'search_products', 'search_product_suggestions'))
  ) INTO snapshot;

  RETURN snapshot;
END;
$$;

CREATE TEMP TABLE expected_lookup_column_order_snapshot AS SELECT pg_temp.lookup_column_order_snapshot() AS data;

\ir ../migrations/20261204020000_lookup_id_column_order.sql

DO $$
DECLARE
  expected jsonb;
  actual jsonb;
  metadata_key text;
BEGIN
  SELECT data INTO expected FROM expected_lookup_column_order_snapshot;
  actual := pg_temp.lookup_column_order_snapshot();

  FOR metadata_key IN SELECT jsonb_object_keys(expected) LOOP
    IF expected -> metadata_key IS DISTINCT FROM actual -> metadata_key THEN
      RAISE EXCEPTION 'Column reorder changed %', metadata_key;
    END IF;
  END LOOP;

  IF (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public'
    AND table_name IN ('categories', 'units') AND column_name = 'id' AND ordinal_position = 1) <> 2 THEN
    RAISE EXCEPTION 'ID must physically be the first column of both lookup tables';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.get_top_products_by_category('Column order category fixture')
    WHERE id = -920001 AND unit = 'Column order unit fixture') THEN
    RAISE EXCEPTION 'Category ranking must preserve product labels after reorder';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.search_products('Column order category fixture')
    WHERE id = -920001 AND unit = 'Column order unit fixture') THEN
    RAISE EXCEPTION 'Search must preserve product labels after reorder';
  END IF;

  BEGIN
    UPDATE public.products SET category = -920002 WHERE id = -920001;
    RAISE EXCEPTION 'Product category FK must still reject unknown IDs';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;

  BEGIN
    UPDATE public.products SET unit = -920002 WHERE id = -920001;
    RAISE EXCEPTION 'Product unit FK must still reject unknown IDs';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
END;
$$;

SET LOCAL ROLE anon;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.categories WHERE id = -920001)
    OR NOT EXISTS (SELECT 1 FROM public.units WHERE id = -920001) THEN
    RAISE EXCEPTION 'Lookup public read policies must survive reorder';
  END IF;

  BEGIN
    INSERT INTO public.categories (id, name) VALUES (-920002, 'Anonymous category');
    RAISE EXCEPTION 'Anonymous category writes must remain blocked';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    INSERT INTO public.units (id, name) VALUES (-920002, 'Anonymous unit');
    RAISE EXCEPTION 'Anonymous unit writes must remain blocked';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END;
$$;

RESET ROLE;

ROLLBACK;
