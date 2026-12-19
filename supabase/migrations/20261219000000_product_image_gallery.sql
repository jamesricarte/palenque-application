alter table public.products add column image_paths text[] not null default '{}';

update public.products
set image_paths = array[image_path]
where image_path is not null;

alter table public.products add constraint products_image_gallery_size
check (cardinality(image_paths) <= 5);
