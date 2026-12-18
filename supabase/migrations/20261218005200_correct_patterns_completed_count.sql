create or replace function public.get_user_statistics()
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
      where pattern_id is not null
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
