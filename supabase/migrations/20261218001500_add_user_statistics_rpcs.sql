create function public.record_daily_activity(user_timezone text)
returns void
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  acting_user_id uuid := auth.uid();
  normalized_timezone text := nullif(pg_catalog.btrim(user_timezone), '');
  today_in_timezone date;
  stats_row public.user_stats%rowtype;
  next_daily_streak integer;
begin
  if acting_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication is required';
  end if;

  if normalized_timezone is null then
    raise exception using
      errcode = '22023',
      message = 'A valid IANA time zone is required';
  end if;

  if not exists (
    select 1
    from pg_catalog.pg_timezone_names
    where name = normalized_timezone
  ) then
    raise exception using
      errcode = '22023',
      message = 'A valid IANA time zone is required';
  end if;

  today_in_timezone := (current_timestamp at time zone normalized_timezone)::date;

  insert into public.user_stats (user_id)
  values (acting_user_id)
  on conflict (user_id) do nothing;

  select current_stats.*
  into stats_row
  from public.user_stats as current_stats
  where current_stats.user_id = acting_user_id
  for update;

  if not found then
    raise exception using
      errcode = '40001',
      message = 'Stats row changed concurrently; retry the operation';
  end if;

  if stats_row.last_activity_date = today_in_timezone then
    return;
  end if;

  if stats_row.last_activity_date = today_in_timezone - 1 then
    next_daily_streak := stats_row.daily_streak + 1;
  else
    next_daily_streak := 1;
  end if;

  update public.user_stats as current_stats
  set
    daily_streak = next_daily_streak,
    longest_streak = greatest(current_stats.longest_streak, next_daily_streak),
    last_activity_date = today_in_timezone
  where current_stats.user_id = acting_user_id;
end;
$function$;

create function public.get_user_statistics()
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  acting_user_id uuid := auth.uid();
  payload jsonb;
begin
  if acting_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication is required';
  end if;

  insert into public.user_stats (user_id)
  values (acting_user_id)
  on conflict (user_id) do nothing;

  with stats as (
    select user_stats.*
    from public.user_stats as user_stats
    where user_stats.user_id = acting_user_id
  ),
  completed_history as (
    select history.*
    from public.history_items as history
    where history.user_id = acting_user_id
      and history.status = 'COMPLETED'
  ),
  completed_project_types as (
    select pattern.project_type_id
    from completed_history as history
    join public.patterns as pattern on pattern.id = history.pattern_id
    where history.pattern_id is not null
    union
    select tutorial.project_type_id
    from completed_history as history
    join public.tutorials as tutorial on tutorial.id = history.tutorial_id
    where history.tutorial_id is not null
  )
  select pg_catalog.jsonb_build_object(
    'daily_streak', coalesce((select daily_streak from stats), 0),
    'longest_streak', coalesce((select longest_streak from stats), 0),
    'projects_completed', (
      select count(*)::integer
      from completed_history
    ),
    'patterns_created', (
      select count(*)::integer
      from public.patterns as pattern
      where pattern.created_by = acting_user_id
    ),
    'tutorials_created', (
      select count(*)::integer
      from public.tutorials as tutorial
      where tutorial.created_by = acting_user_id
    ),
    'tutorials_completed', (
      select count(*)::integer
      from completed_history
      where tutorial_id is not null
    ),
    'reviews_created', (
      select count(*)::integer
      from public.reviews as review
      where review.user_id = acting_user_id
    ),
    'materials_logged', (
      select count(*)::integer
      from public.inventory_items as inventory_item
      where inventory_item.user_id = acting_user_id
    ),
    'project_types_completed', (
      select count(distinct project_type_id)::integer
      from completed_project_types
    )
  )
  into payload;

  return payload;
end;
$function$;

revoke all privileges on function public.record_daily_activity(text) from public;
revoke all privileges on function public.record_daily_activity(text) from anon;
revoke all privileges on function public.get_user_statistics() from public;
revoke all privileges on function public.get_user_statistics() from anon;

grant execute on function public.record_daily_activity(text) to authenticated;
grant execute on function public.get_user_statistics() to authenticated;

grant execute on function public.record_daily_activity(text) to service_role;
grant execute on function public.get_user_statistics() to service_role;
