create unique index addresses_one_consumer_default
    on public.addresses (owner_id)
    where owner_type = 'user' and is_default;

create function public.save_consumer_address(
    address_data jsonb,
    requested_address_id bigint default null,
    confirmed_default_address_id bigint default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    consumer_id uuid := auth.uid();
    saved_address_id bigint;
    previous_default public.addresses;
    selected_type_id bigint;
    make_default boolean;
    location_data jsonb;
begin
    if consumer_id is null then
        raise exception 'Sign in to manage your addresses.' using errcode = '42501';
    end if;

    perform 1 from public.users where user_id = consumer_id for update;

    if not found then
        raise exception 'Complete your profile before saving an address.' using errcode = '42501';
    end if;

    if jsonb_typeof(address_data) is distinct from 'object'
        or jsonb_typeof(address_data -> 'is_default') is distinct from 'boolean'
        or coalesce(address_data ->> 'address_type_id', '') !~ '^[1-9][0-9]{0,17}$'
        or exists (
            select 1
            from unnest(array['street_address', 'barangay', 'city', 'province']) as required(field)
            where jsonb_typeof(address_data -> required.field) is distinct from 'string'
                or length(btrim(address_data ->> required.field)) not between 1 and 500
        )
        or length(coalesce(address_data ->> 'postal_code', '')) > 20
    then
        raise exception 'Check your address details and try again.' using errcode = '22023';
    end if;

    selected_type_id := (address_data ->> 'address_type_id')::bigint;
    make_default := (address_data ->> 'is_default')::boolean;
    location_data := address_data -> 'coordinates';

    if not exists (
        select 1 from public.address_types
        where id = selected_type_id and applicable_to in ('user', 'both')
    ) then
        raise exception 'Choose an available address type.' using errcode = '22023';
    end if;

    if jsonb_typeof(location_data) is distinct from 'object' then
        raise exception 'Choose a delivery location.' using errcode = '22023';
    end if;

    if requested_address_id is null or location_data <> '{}'::jsonb then
        if jsonb_typeof(location_data -> 'latitude') is distinct from 'number'
            or jsonb_typeof(location_data -> 'longitude') is distinct from 'number'
        then
            raise exception 'Choose a delivery location.' using errcode = '22023';
        end if;

        if (location_data ->> 'latitude')::numeric not between -90 and 90
            or (location_data ->> 'longitude')::numeric not between -180 and 180
        then
            raise exception 'Choose a delivery location.' using errcode = '22023';
        end if;
    end if;

    if requested_address_id is not null then
        perform 1 from public.addresses
        where id = requested_address_id and owner_id = consumer_id and owner_type = 'user'
        for update;

        if not found then
            raise exception 'This address could not be found.' using errcode = '42501';
        end if;
    end if;

    if make_default then
        select * into previous_default from public.addresses
        where owner_id = consumer_id and owner_type = 'user' and is_default
            and id is distinct from requested_address_id
        for update;

        if found and previous_default.id is distinct from confirmed_default_address_id then
            return jsonb_build_object(
                'status', 'default_conflict',
                'defaultAddress', jsonb_build_object(
                    'id', previous_default.id,
                    'street_address', previous_default.street_address,
                    'barangay', previous_default.barangay,
                    'city', previous_default.city,
                    'province', previous_default.province,
                    'postal_code', previous_default.postal_code
                )
            );
        end if;

        update public.addresses set is_default = false, updated_at = now()
        where owner_id = consumer_id and owner_type = 'user' and is_default
            and id is distinct from requested_address_id;
    end if;

    if requested_address_id is null then
        insert into public.addresses (
            owner_id, owner_type, address_type_id, street_address, barangay,
            city, province, postal_code, coordinates, is_default
        ) values (
            consumer_id, 'user', selected_type_id,
            btrim(address_data ->> 'street_address'), btrim(address_data ->> 'barangay'),
            btrim(address_data ->> 'city'), btrim(address_data ->> 'province'),
            nullif(btrim(address_data ->> 'postal_code'), ''), location_data::json, make_default
        ) returning id into saved_address_id;
    else
        update public.addresses set
            address_type_id = selected_type_id,
            street_address = btrim(address_data ->> 'street_address'),
            barangay = btrim(address_data ->> 'barangay'),
            city = btrim(address_data ->> 'city'),
            province = btrim(address_data ->> 'province'),
            postal_code = nullif(btrim(address_data ->> 'postal_code'), ''),
            coordinates = location_data::json,
            is_default = make_default,
            updated_at = now()
        where id = requested_address_id and owner_id = consumer_id and owner_type = 'user'
        returning id into saved_address_id;
    end if;

    return jsonb_build_object('status', 'saved', 'id', saved_address_id);
end;
$$;

revoke all on function public.save_consumer_address(jsonb, bigint, bigint) from public, anon;
grant execute on function public.save_consumer_address(jsonb, bigint, bigint) to authenticated;
