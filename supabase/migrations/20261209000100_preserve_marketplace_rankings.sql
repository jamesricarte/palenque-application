alter function public.get_top_products_by_category(text, integer)
    security definer set search_path = '';
alter function public.get_top_products_by_market(bigint, integer)
    security definer set search_path = '';
alter function public.get_top_vendors_by_category(text, integer)
    security definer set search_path = '';
alter function public.get_top_vendors_by_market(bigint, integer)
    security definer set search_path = '';

drop policy "Guests can read product units" on public.units;
