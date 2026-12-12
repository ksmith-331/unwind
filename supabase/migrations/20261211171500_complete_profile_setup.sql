create function public.complete_profile_setup(username text)
returns public.profiles
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  acting_user_id uuid := auth.uid();
  normalized_username text;
  created_profile public.profiles%rowtype;
begin
  if acting_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication is required';
  end if;

  if not exists (
    select 1
    from auth.users as auth_user
    where auth_user.id = acting_user_id
      and auth_user.email_confirmed_at is not null
  ) then
    raise exception using
      errcode = '42501',
      message = 'Email verification is required';
  end if;

  normalized_username := pg_catalog.regexp_replace(
    coalesce(username, ''),
    '^[[:space:]]+|[[:space:]]+$',
    '',
    'g'
  );

  if pg_catalog.char_length(normalized_username) not between 3 and 30
    or normalized_username !~ '^[A-Za-z0-9_-]+$'
  then
    raise exception using
      errcode = '22023',
      message = 'Username must be 3 to 30 ASCII letters, digits, underscores, or hyphens';
  end if;

  if exists (
    select 1
    from public.profiles as existing_profile
    where existing_profile.id = acting_user_id
  ) then
    raise exception using
      errcode = 'P0001',
      message = 'Profile setup is already complete';
  end if;

  begin
    insert into public.profiles (id, username)
    values (acting_user_id, normalized_username)
    returning * into created_profile;
  exception
    when unique_violation then
      if exists (
        select 1
        from public.profiles as existing_profile
        where existing_profile.id = acting_user_id
      ) then
        raise exception using
          errcode = 'P0001',
          message = 'Profile setup is already complete';
      end if;

      raise;
  end;

  insert into public.user_stats (user_id)
  values (acting_user_id);

  return created_profile;
end;
$function$;

alter function public.complete_profile_setup(text) owner to postgres;

revoke all privileges on function public.complete_profile_setup(text)
  from public, anon, authenticated, service_role;
grant execute on function public.complete_profile_setup(text) to authenticated;
