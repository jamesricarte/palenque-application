\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE
  test_user_id uuid := gen_random_uuid();
  test_category_id bigint;
  test_unit_id bigint;
  test_market_id bigint;
  test_vendor_id bigint;
  test_product_id bigint;
  result record;
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND ((table_name IN ('categories', 'units') AND column_name = 'id')
        OR (table_name = 'products' AND column_name IN ('category', 'unit')))
      AND data_type <> 'bigint'
  ) THEN
    RAISE EXCEPTION 'Lookup primary keys and product references must all be bigint';
  END IF;

  INSERT INTO public.categories (id, name) VALUES (-910001, 'Migration category fixture') RETURNING id INTO test_category_id;
  INSERT INTO public.units (id, name) VALUES (-910001, 'Migration unit fixture') RETURNING id INTO test_unit_id;
  INSERT INTO auth.users (id, aud, role) VALUES (test_user_id, 'authenticated', 'authenticated');
  INSERT INTO public.users (user_id, first_name, last_name, phone)
    VALUES (test_user_id, 'Migration', 'Vendor', 'migration-' || test_user_id);
  INSERT INTO public.markets (id, name, coordinates, status)
    VALUES (-910001, 'Migration market fixture', '{"latitude":13.15,"longitude":123.75}', 'open')
    RETURNING id INTO test_market_id;
  INSERT INTO public.vendors (id, user_id, market_id, vendor_status)
    VALUES (-910001, test_user_id, test_market_id, 'approved') RETURNING id INTO test_vendor_id;
  INSERT INTO public.products (id, vendor_id, name, category, price, unit, stock)
    VALUES (-910001, test_vendor_id, 'Migration product fixture', test_category_id, 12.5, test_unit_id, 20)
    RETURNING id INTO test_product_id;

  SELECT * INTO result FROM public.get_top_products_by_category('Migration category fixture')
    WHERE id = test_product_id;
  IF result.id IS NULL OR result.category <> 'Migration category fixture' OR result.unit <> 'Migration unit fixture' THEN
    RAISE EXCEPTION 'Category product RPC must return display labels from integer relationships';
  END IF;

  SELECT * INTO result FROM public.get_top_products_by_market(test_market_id) WHERE id = test_product_id;
  IF result.id IS NULL OR result.category <> 'Migration category fixture' OR result.unit <> 'Migration unit fixture' THEN
    RAISE EXCEPTION 'Market product RPC must return display labels from integer relationships';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.get_top_vendors_by_category('Migration category fixture') WHERE vendor_id = test_vendor_id) THEN
    RAISE EXCEPTION 'Category vendor RPC must still filter by category display name';
  END IF;

  SELECT * INTO result FROM public.search_products('Migration category fixture') WHERE id = test_product_id;
  IF result.id IS NULL OR result.categories <> 'Migration category fixture' OR result.unit <> 'Migration unit fixture' THEN
    RAISE EXCEPTION 'Search must match and return category/unit labels';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.search_product_suggestions('Migration category') WHERE suggestion = 'Migration category fixture') THEN
    RAISE EXCEPTION 'Category search suggestions must contain labels';
  END IF;

  UPDATE public.categories SET name = 'Renamed migration category' WHERE id = test_category_id;
  UPDATE public.units SET name = 'Renamed migration unit' WHERE id = test_unit_id;
  IF NOT EXISTS (SELECT 1 FROM public.products WHERE id = test_product_id AND category = test_category_id AND unit = test_unit_id) THEN
    RAISE EXCEPTION 'Renaming lookup rows must preserve product references';
  END IF;

  SELECT * INTO result FROM public.search_products('Renamed migration category') WHERE id = test_product_id;
  IF result.id IS NULL OR result.unit <> 'Renamed migration unit' THEN
    RAISE EXCEPTION 'Renamed labels must immediately appear in search results';
  END IF;

  BEGIN
    UPDATE public.products SET category = -910002 WHERE id = test_product_id;
    RAISE EXCEPTION 'Unknown category IDs must be rejected';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;

  BEGIN
    UPDATE public.products SET unit = -910002 WHERE id = test_product_id;
    RAISE EXCEPTION 'Unknown unit IDs must be rejected';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;

  IF EXISTS (
    SELECT 1 FROM pg_class
    WHERE oid IN ('public.categories'::regclass, 'public.units'::regclass, 'public.products'::regclass)
      AND NOT relrowsecurity
  ) THEN
    RAISE EXCEPTION 'RLS must remain enabled on lookup and product tables';
  END IF;
END;
$$;

SET LOCAL ROLE anon;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.categories WHERE id = -910001)
    OR NOT EXISTS (SELECT 1 FROM public.units WHERE id = -910001) THEN
    RAISE EXCEPTION 'Guests must be able to resolve public product labels';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.search_products('Renamed migration category')
    WHERE id = -910001 AND unit = 'Renamed migration unit'
  ) THEN
    RAISE EXCEPTION 'Guest search must preserve category and unit labels';
  END IF;

  BEGIN
    INSERT INTO public.categories (id, name) VALUES (-910002, 'Anonymous category');
    RAISE EXCEPTION 'Anonymous lookup writes must be denied';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    INSERT INTO public.units (id, name) VALUES (-910002, 'Anonymous unit');
    RAISE EXCEPTION 'Anonymous lookup writes must be denied';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END;
$$;

RESET ROLE;

ROLLBACK;
