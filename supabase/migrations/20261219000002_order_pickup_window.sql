alter table public.orders add column pickup_window text;
alter table public.orders add constraint orders_pickup_window_valid
check (
    pickup_window is null or (
        fulfillment = 'pickup' and pickup_window in ('06:00-09:00', '09:00-12:00', '13:00-15:00')
    )
);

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
    requested_pickup_date date,
    requested_pickup_window text
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
    result jsonb;
begin
    if (requested_fulfillment = 'pickup' and (
        requested_pickup_window is null or requested_pickup_window not in ('06:00-09:00', '09:00-12:00', '13:00-15:00')
    )) or (requested_fulfillment = 'delivery' and requested_pickup_window is not null) then
        raise exception 'Choose a valid pickup time.';
    end if;

    result := public.place_consumer_order(
        shopper_id, requested_vendor_id, requested_fulfillment, requested_address_id,
        requested_checkout_key, expected_quote_key, direct_product_id, direct_quantity,
        direct_grams, requested_pickup_date
    );
    if requested_fulfillment = 'pickup' then
        update public.orders set pickup_window = requested_pickup_window
        where id = (result ->> 'orderId')::bigint and user_id = shopper_id and pickup_window is null;
    end if;
    return result;
end;
$$;

revoke all on function public.place_consumer_order(uuid, bigint, text, bigint, uuid, text, bigint, integer, integer, date, text) from public, anon, authenticated;
grant execute on function public.place_consumer_order(uuid, bigint, text, bigint, uuid, text, bigint, integer, integer, date, text) to service_role;
