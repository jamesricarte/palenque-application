INSERT INTO public.categories (name, image_path)
VALUES
  ('Eggs', 'category-images/Eggs.png'),
  ('Rice & Grains', 'category-images/Rice_&_Grains.png'),
  ('Spices', 'category-images/Spices.png')
ON CONFLICT (name) DO UPDATE
SET image_path = EXCLUDED.image_path;
