\set ON_ERROR_STOP on

begin;

do $$
declare
    consumer_id uuid := gen_random_uuid();
    other_consumer_id uuid := gen_random_uuid();
    address_type_ref bigint;
    first_address_id bigint;
    second_address_id bigint;
    third_address_id bigint;
    other_address_id bigint;
    address_payload jsonb;
    result jsonb;
begin
    insert into auth.users (id, aud, role, raw_app_meta_data, raw_user_meta_data)
    select id, 'authenticated', 'authenticated', '{}', '{}'
    from unnest(array[consumer_id, other_consumer_id]) as accounts(id);

    insert into public.users (user_id, phone, first_name, last_name)
    values
        (consumer_id, '+639990009801', 'Default', 'Address'),
        (other_consumer_id, '+639990009802', 'Other', 'Address');

    insert into public.user_roles (user_id, role_id)
    select account.user_id, role.id
    from unnest(array[consumer_id, other_consumer_id]) as account(user_id)
    cross join public.roles as role
    where role.name = 'consumer';

    select min(id) into address_type_ref
    from public.address_types where applicable_to in ('user', 'both');

    address_payload := jsonb_build_object(
        'street_address', '12 Market Lane', 'barangay', 'Centro',
        'city', 'Daraga', 'province', 'Albay', 'postal_code', '4501',
        'address_type_id', address_type_ref, 'is_default', false,
        'coordinates', jsonb_build_object('latitude', 13.15, 'longitude', 123.7)
    );

    perform set_config('request.jwt.claim.sub', consumer_id::text, true);

    result := public.save_consumer_address(address_payload);
    first_address_id := (result ->> 'id')::bigint;

    if result ->> 'status' <> 'saved' or (
        select is_default from public.addresses where id = first_address_id
    ) then
        raise exception 'A new address must respect the optional default setting';
    end if;

    result := public.save_consumer_address(address_payload || '{"is_default":true}');
    second_address_id := (result ->> 'id')::bigint;

    if result ->> 'status' <> 'saved' or not (
        select is_default from public.addresses where id = second_address_id
    ) then
        raise exception 'Setting the first default must succeed without replacement confirmation';
    end if;

    result := public.save_consumer_address(
        address_payload || '{"is_default":true,"street_address":"Updated default"}',
        second_address_id
    );

    if result ->> 'status' <> 'saved' then
        raise exception 'Editing the existing default must not ask to replace itself';
    end if;

    result := public.save_consumer_address(address_payload || '{"is_default":true}');

    if result ->> 'status' <> 'default_conflict'
        or (result #>> '{defaultAddress,id}')::bigint <> second_address_id
        or result #>> '{defaultAddress,street_address}' <> 'Updated default'
        or (select count(*) from public.addresses where owner_id = consumer_id) <> 2
    then
        raise exception 'An unconfirmed replacement must report the existing default without saving';
    end if;

    result := public.save_consumer_address(
        address_payload || '{"is_default":true}', null, second_address_id
    );
    third_address_id := (result ->> 'id')::bigint;

    if result ->> 'status' <> 'saved'
        or not (select is_default from public.addresses where id = third_address_id)
        or (select is_default from public.addresses where id = second_address_id)
        or (select count(*) from public.addresses where owner_id = consumer_id and is_default) <> 1
    then
        raise exception 'A confirmed new default must atomically replace the old default';
    end if;

    result := public.save_consumer_address(
        address_payload || '{"is_default":true}', first_address_id, second_address_id
    );

    if result ->> 'status' <> 'default_conflict'
        or (result #>> '{defaultAddress,id}')::bigint <> third_address_id
        or not (select is_default from public.addresses where id = third_address_id)
    then
        raise exception 'Stale confirmation must re-prompt for the current default';
    end if;

    result := public.save_consumer_address(
        address_payload || '{"is_default":true}', first_address_id, third_address_id
    );

    if result ->> 'status' <> 'saved'
        or not (select is_default from public.addresses where id = first_address_id)
        or (select is_default from public.addresses where id = third_address_id)
    then
        raise exception 'A confirmed edit must atomically replace the previous default';
    end if;

    perform public.save_consumer_address(address_payload, second_address_id);

    if not (select is_default from public.addresses where id = first_address_id) then
        raise exception 'Editing another nondefault address must preserve the default';
    end if;

    perform set_config('request.jwt.claim.sub', other_consumer_id::text, true);
    result := public.save_consumer_address(address_payload || '{"is_default":true}');
    other_address_id := (result ->> 'id')::bigint;

    begin
        perform public.save_consumer_address(address_payload, first_address_id);
        raise check_violation using message = 'Consumers must not edit another account address';
    exception when insufficient_privilege then
        null;
    end;

    perform set_config('request.jwt.claim.sub', consumer_id::text, true);

    begin
        perform public.save_consumer_address(
            address_payload || '{"is_default":true,"address_type_id":999999999}',
            second_address_id, first_address_id
        );
        raise check_violation using message = 'Invalid address types must be rejected';
    exception when invalid_parameter_value then
        null;
    end;

    if not (select is_default from public.addresses where id = first_address_id)
        or not (select is_default from public.addresses where id = other_address_id)
    then
        raise exception 'Failed saves and another consumer defaults must remain unchanged';
    end if;

    begin
        update public.addresses set is_default = true where id = second_address_id;
        raise check_violation using message = 'The database must reject duplicate consumer defaults';
    exception when unique_violation then
        null;
    end;

    perform set_config('request.jwt.claim.sub', '', true);

    begin
        perform public.save_consumer_address(address_payload);
        raise check_violation using message = 'Anonymous address changes must be rejected';
    exception when insufficient_privilege then
        null;
    end;

    if has_function_privilege('anon', 'public.save_consumer_address(jsonb,bigint,bigint)', 'execute')
        or not has_function_privilege('authenticated', 'public.save_consumer_address(jsonb,bigint,bigint)', 'execute')
    then
        raise exception 'Only authenticated consumers may execute address saves';
    end if;
end;
$$;

rollback;
