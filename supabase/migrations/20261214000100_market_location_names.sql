alter table public.markets add column location_name text;

update public.markets as market
set location_name = location.name
from (
  values
    ('legazpi city', 'Legazpi City Public Market', 'Legazpi Port District, Legazpi City'),
    ('new albay', 'New Albay Public Market', 'Old Albay District, Legazpi City'),
    ('daraga', 'Daraga Public Market', 'Market Site, Daraga, Albay')
) as location(short_market_name, full_market_name, name)
where lower(btrim(market.name)) in (
    location.short_market_name, lower(location.full_market_name)
  );
