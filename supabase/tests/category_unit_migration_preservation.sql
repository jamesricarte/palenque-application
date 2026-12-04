\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE
  test_user_id uuid := gen_random_uuid();
BEGIN
  INSERT INTO public.categories (name, image_path) VALUES ('Migration preservation category', 'category-images/preserved.jpg');
  INSERT INTO public.units (name) VALUES ('Migration preservation unit');
  INSERT INTO auth.users (id, aud, role) VALUES (test_user_id, 'authenticated', 'authenticated');
  INSERT INTO public.users (user_id, first_name, last_name, phone)
    VALUES (test_user_id, 'Migration', 'Preservation', 'migration-' || test_user_id);
  INSERT INTO public.markets (id, name, coordinates, status)
    VALUES (-910001, 'Migration preservation market', '{"latitude":13.15,"longitude":123.75}', 'open');
  INSERT INTO public.vendors (id, user_id, market_id, vendor_status)
    VALUES (-910001, test_user_id, -910001, 'approved');
  INSERT INTO public.products (id, vendor_id, name, category, price, unit, stock)
    VALUES (-910001, -910001, 'Migration preservation product', 'Migration preservation category', 12.5, 'Migration preservation unit', 20);
  INSERT INTO public.address_types (id, code, display_name, applicable_to)
    VALUES (-910001, 'migration-preservation', 'Migration fixture', 'user');
  INSERT INTO public.addresses (id, owner_type, owner_id, address_type_id, street_address, barangay, city, province, coordinates)
    VALUES (-910001, 'user', test_user_id, -910001, 'Fixture street', 'Fixture barangay', 'Fixture city', 'Fixture province', '{"latitude":13.15,"longitude":123.75}');
  INSERT INTO public.orders (id, user_id, order_number, status, total_amount, payment_method, payment_status, shipping_address_id)
    VALUES (-910001, test_user_id, 'MIGRATION-PRESERVATION', 'completed', 25, 'cash_on_delivery', 'paid', -910001);
  INSERT INTO public.vendor_orders (id, order_id, vendor_id, status, subtotal)
    VALUES (-910001, -910001, -910001, 'completed', 25);
  INSERT INTO public.order_items (id, vendor_order_id, product_id, product_name, unit_price, quantity, category, unit)
    VALUES (-910001, -910001, -910001, 'Historical product name', 12.5, 2, 'Historical category label', 'Historical unit label');
END;
$$;

CREATE TEMP TABLE expected_categories AS SELECT name, to_jsonb(category) AS data FROM public.categories category;
CREATE TEMP TABLE expected_units AS SELECT name, to_jsonb(unit) AS data FROM public.units unit;
CREATE TEMP TABLE expected_products AS SELECT id, to_jsonb(product) AS data FROM public.products product;
CREATE TEMP TABLE expected_order_items AS SELECT id, to_jsonb(item) AS data FROM public.order_items item;

\ir ../migrations/20261204010000_category_unit_integer_keys.sql

DO $$
BEGIN
  IF (SELECT count(*) FROM public.categories) <> (SELECT count(*) FROM expected_categories)
    OR EXISTS (
      SELECT 1 FROM expected_categories expected
      LEFT JOIN public.categories category ON category.name = expected.name
      WHERE category.id IS NULL OR to_jsonb(category) - 'id' IS DISTINCT FROM expected.data
    ) THEN
    RAISE EXCEPTION 'Migration must preserve every existing category and image path';
  END IF;

  IF (SELECT count(*) FROM public.units) <> (SELECT count(*) FROM expected_units)
    OR EXISTS (
      SELECT 1 FROM expected_units expected
      LEFT JOIN public.units unit ON unit.name = expected.name
      WHERE unit.id IS NULL OR to_jsonb(unit) - 'id' IS DISTINCT FROM expected.data
    ) THEN
    RAISE EXCEPTION 'Migration must preserve every existing unit';
  END IF;

  IF (SELECT count(*) FROM public.products) <> (SELECT count(*) FROM expected_products)
    OR EXISTS (
      SELECT 1 FROM expected_products expected
      LEFT JOIN public.products product ON product.id = expected.id
      LEFT JOIN public.categories category ON category.id = product.category
      LEFT JOIN public.units unit ON unit.id = product.unit
      WHERE product.id IS NULL
        OR (to_jsonb(product) || jsonb_build_object('category', category.name, 'unit', unit.name)) IS DISTINCT FROM expected.data
    ) THEN
    RAISE EXCEPTION 'Migration must preserve all product values and category/unit relationships';
  END IF;

  IF (SELECT count(*) FROM public.order_items) <> (SELECT count(*) FROM expected_order_items)
    OR EXISTS (
      SELECT 1 FROM expected_order_items expected
      LEFT JOIN public.order_items item ON item.id = expected.id
      WHERE item.id IS NULL OR to_jsonb(item) IS DISTINCT FROM expected.data
    ) THEN
    RAISE EXCEPTION 'Migration must preserve historical order snapshots';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.get_top_products_by_category('Migration preservation category')
    WHERE id = -910001 AND category = 'Migration preservation category' AND unit = 'Migration preservation unit' AND total_quantity = 2
  ) THEN
    RAISE EXCEPTION 'Existing sales and display labels must survive conversion';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.search_products('Migration preservation category')
    WHERE id = -910001 AND unit = 'Migration preservation unit'
  ) THEN
    RAISE EXCEPTION 'Migrated products must remain searchable by category label';
  END IF;
END;
$$;

ROLLBACK;
