alter table public.orders add column pickup_date date;
alter table public.orders add constraint orders_pickup_date_fulfillment
    check (pickup_date is null or fulfillment = 'pickup');

create function public.place_consumer_order(
    shopper_id uuid,
    requested_vendor_id bigint,
    requested_fulfillment text,
    requested_address_id bigint,
    requested_checkout_key uuid,
    expected_quote_key text,
    direct_product_id bigint,
    direct_quantity integer,
    direct_grams integer,
    requested_pickup_date date
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
    result jsonb;
begin
    if requested_fulfillment = 'pickup' and (
        requested_pickup_date is null or requested_pickup_date < (now() at time zone 'Asia/Manila')::date
    ) then
        raise exception 'Choose today or a future pickup date.';
    end if;
    if requested_fulfillment = 'delivery' and requested_pickup_date is not null then
        raise exception 'Pickup date is only available for pickup orders.';
    end if;

    result := public.place_consumer_order(
        shopper_id, requested_vendor_id, requested_fulfillment, requested_address_id,
        requested_checkout_key, expected_quote_key, direct_product_id, direct_quantity, direct_grams
    );
    if requested_fulfillment = 'pickup' then
        update public.orders set pickup_date = requested_pickup_date
        where id = (result ->> 'orderId')::bigint and user_id = shopper_id and pickup_date is null;
    end if;
    return result;
end;
$$;

revoke all on function public.place_consumer_order(uuid, bigint, text, bigint, uuid, text, bigint, integer, integer, date) from public, anon, authenticated;
grant execute on function public.place_consumer_order(uuid, bigint, text, bigint, uuid, text, bigint, integer, integer, date) to service_role;
