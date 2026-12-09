create function public._lock_eligible_pattern(target_pattern_id uuid)
returns void
language plpgsql
set search_path = pg_catalog
as $function$
declare
  acting_user_id uuid := auth.uid();
  eligible_pattern_id uuid;
begin
  if acting_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication is required';
  end if;

  select pattern.id
  into eligible_pattern_id
  from public.patterns as pattern
  where pattern.id = target_pattern_id
    and pattern.archived_at is null
    and (
      (
        pattern.created_by = acting_user_id
        and pattern.author_abandoned_at is null
      )
      or (
        pattern.publication_status = 'PUBLISHED'
        and pattern.visibility = 'PUBLIC'
      )
    )
  for share;

  if eligible_pattern_id is null then
    raise exception using
      errcode = '42501',
      message = 'Pattern is not accessible';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      'pattern:' || acting_user_id::text || ':' || target_pattern_id::text,
      0
    )
  );
end;
$function$;

create function public._lock_eligible_tutorial(target_tutorial_id uuid)
returns void
language plpgsql
set search_path = pg_catalog
as $function$
declare
  acting_user_id uuid := auth.uid();
  eligible_tutorial_id uuid;
begin
  if acting_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication is required';
  end if;

  select tutorial.id
  into eligible_tutorial_id
  from public.tutorials as tutorial
  where tutorial.id = target_tutorial_id
    and tutorial.archived_at is null
    and (
      (
        tutorial.created_by = acting_user_id
        and tutorial.author_abandoned_at is null
      )
      or (
        tutorial.publication_status = 'PUBLISHED'
        and tutorial.visibility = 'PUBLIC'
      )
    )
  for share;

  if eligible_tutorial_id is null then
    raise exception using
      errcode = '42501',
      message = 'Tutorial is not accessible';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      'tutorial:' || acting_user_id::text || ':' || target_tutorial_id::text,
      0
    )
  );
end;
$function$;

create function public.save_pattern(pattern_id uuid)
returns setof public.user_patterns
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  acting_user_id uuid := auth.uid();
  state_row public.user_patterns%rowtype;
  saved_at_time timestamptz;
begin
  if acting_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication is required';
  end if;

  perform public._lock_eligible_pattern($1);
  saved_at_time := pg_catalog.clock_timestamp();

  insert into public.user_patterns as current_state (
    user_id,
    pattern_id
  )
  values (
    acting_user_id,
    $1
  )
  on conflict on constraint user_patterns_user_id_pattern_id_key do nothing
  returning current_state.* into state_row;

  if not found then
    select current_state.*
    into state_row
    from public.user_patterns as current_state
    where current_state.user_id = acting_user_id
      and current_state.pattern_id = $1
    for update;

    if not found then
      raise exception using
        errcode = '40001',
        message = 'Pattern state changed concurrently; retry the operation';
    end if;

    if state_row.saved_at is null then
      update public.user_patterns as current_state
      set saved_at = saved_at_time
      where current_state.id = state_row.id
      returning current_state.* into state_row;
    end if;
  else
    update public.user_patterns as current_state
    set saved_at = saved_at_time
    where current_state.id = state_row.id
    returning current_state.* into state_row;
  end if;

  return next state_row;
  return;
end;
$function$;

create function public.remove_pattern_from_saved(pattern_id uuid)
returns setof public.user_patterns
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  acting_user_id uuid := auth.uid();
  state_row public.user_patterns%rowtype;
begin
  if acting_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication is required';
  end if;

  perform public._lock_eligible_pattern($1);

  select current_state.*
  into state_row
  from public.user_patterns as current_state
  where current_state.user_id = acting_user_id
    and current_state.pattern_id = $1
  for update;

  if not found then
    return;
  end if;

  if state_row.saved_at is not null then
    update public.user_patterns as current_state
    set saved_at = null
    where current_state.id = state_row.id
    returning current_state.* into state_row;
  end if;

  return next state_row;
  return;
end;
$function$;

create function public.start_pattern(pattern_id uuid)
returns setof public.user_patterns
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  acting_user_id uuid := auth.uid();
  state_row public.user_patterns%rowtype;
  has_state boolean;
  active_count integer;
  transition_time timestamptz;
begin
  if acting_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication is required';
  end if;

  perform public._lock_eligible_pattern($1);

  select current_state.*
  into state_row
  from public.user_patterns as current_state
  where current_state.user_id = acting_user_id
    and current_state.pattern_id = $1
  for update;
  has_state := found;

  if has_state and state_row.status <> 'NOT_STARTED' then
    raise exception using
      errcode = '22023',
      message = 'Only Not Started Patterns can be started';
  end if;

  select pg_catalog.count(*)
  into active_count
  from public.history_items as history
  where history.user_id = acting_user_id
    and history.pattern_id = $1
    and history.status = 'IN_PROGRESS';

  if active_count <> 0 then
    raise exception using
      errcode = '23514',
      message = 'Pattern already has an active History occurrence';
  end if;

  transition_time := pg_catalog.clock_timestamp();

  if has_state then
    update public.user_patterns as current_state
    set status = 'IN_PROGRESS',
        percent_progress = 0,
        started_at = transition_time,
        completed_at = null
    where current_state.id = state_row.id
    returning current_state.* into state_row;
  else
    insert into public.user_patterns as current_state (
      user_id,
      pattern_id,
      status,
      percent_progress,
      started_at
    )
    values (
      acting_user_id,
      $1,
      'IN_PROGRESS',
      0,
      transition_time
    )
    on conflict on constraint user_patterns_user_id_pattern_id_key do nothing
    returning current_state.* into state_row;

    if not found then
      raise exception using
        errcode = '40001',
        message = 'Pattern state changed concurrently; retry the operation';
    end if;
  end if;

  insert into public.history_items (
    user_id,
    pattern_id,
    status,
    started_at
  )
  values (
    acting_user_id,
    $1,
    'IN_PROGRESS',
    transition_time
  );

  return next state_row;
  return;
end;
$function$;

create function public.restart_pattern(pattern_id uuid)
returns setof public.user_patterns
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  acting_user_id uuid := auth.uid();
  state_row public.user_patterns%rowtype;
  active_count integer;
  active_history_id uuid;
  transition_time timestamptz;
begin
  if acting_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication is required';
  end if;

  perform public._lock_eligible_pattern($1);

  select current_state.*
  into state_row
  from public.user_patterns as current_state
  where current_state.user_id = acting_user_id
    and current_state.pattern_id = $1
  for update;

  if not found then
    raise exception using
      errcode = '22023',
      message = 'Pattern has no current progress state to restart';
  end if;

  if state_row.status = 'NOT_STARTED' then
    raise exception using
      errcode = '22023',
      message = 'Not Started Patterns must use Start';
  end if;

  if state_row.status = 'IN_PROGRESS'
    and (state_row.started_at is null or state_row.completed_at is not null)
  then
    raise exception using
      errcode = '23514',
      message = 'Pattern current progress state is inconsistent';
  end if;

  if state_row.status = 'COMPLETED'
    and (
      state_row.percent_progress <> 100
      or state_row.completed_at is null
    )
  then
    raise exception using
      errcode = '23514',
      message = 'Pattern current progress state is inconsistent';
  end if;

  select pg_catalog.count(*)
  into active_count
  from public.history_items as history
  where history.user_id = acting_user_id
    and history.pattern_id = $1
    and history.status = 'IN_PROGRESS';

  if state_row.status = 'IN_PROGRESS' and active_count <> 1 then
    raise exception using
      errcode = '23514',
      message = 'In Progress Pattern must have exactly one active History occurrence';
  end if;

  if state_row.status = 'COMPLETED' and active_count <> 0 then
    raise exception using
      errcode = '23514',
      message = 'Completed Pattern cannot have an active History occurrence';
  end if;

  transition_time := pg_catalog.clock_timestamp();

  if state_row.status = 'IN_PROGRESS' then
    select history.id
    into active_history_id
    from public.history_items as history
    where history.user_id = acting_user_id
      and history.pattern_id = $1
      and history.status = 'IN_PROGRESS'
    for update;

    if not found then
      raise exception using
        errcode = '23514',
        message = 'In Progress Pattern has no active History occurrence';
    end if;

    update public.history_items as history
    set status = 'ABANDONED',
        ended_at = transition_time,
        completed_at = null
    where history.id = active_history_id
      and history.status = 'IN_PROGRESS';

    if not found then
      raise exception using
        errcode = '23514',
        message = 'Active Pattern History occurrence changed concurrently';
    end if;
  end if;

  update public.user_patterns as current_state
  set status = 'IN_PROGRESS',
      percent_progress = 0,
      started_at = transition_time,
      completed_at = null
  where current_state.id = state_row.id
  returning current_state.* into state_row;

  insert into public.history_items (
    user_id,
    pattern_id,
    status,
    started_at
  )
  values (
    acting_user_id,
    $1,
    'IN_PROGRESS',
    transition_time
  );

  return next state_row;
  return;
end;
$function$;

create function public.remove_pattern_from_progress(pattern_id uuid)
returns setof public.user_patterns
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  acting_user_id uuid := auth.uid();
  state_row public.user_patterns%rowtype;
  active_count integer;
  active_history_id uuid;
  transition_time timestamptz;
begin
  if acting_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication is required';
  end if;

  perform public._lock_eligible_pattern($1);

  select current_state.*
  into state_row
  from public.user_patterns as current_state
  where current_state.user_id = acting_user_id
    and current_state.pattern_id = $1
  for update;

  if not found or state_row.status <> 'IN_PROGRESS' then
    raise exception using
      errcode = '22023',
      message = 'Only In Progress Patterns can be removed from progress';
  end if;

  if state_row.started_at is null or state_row.completed_at is not null then
    raise exception using
      errcode = '23514',
      message = 'Pattern current progress state is inconsistent';
  end if;

  select pg_catalog.count(*)
  into active_count
  from public.history_items as history
  where history.user_id = acting_user_id
    and history.pattern_id = $1
    and history.status = 'IN_PROGRESS';

  if active_count <> 1 then
    raise exception using
      errcode = '23514',
      message = 'In Progress Pattern must have exactly one active History occurrence';
  end if;

  select history.id
  into active_history_id
  from public.history_items as history
  where history.user_id = acting_user_id
    and history.pattern_id = $1
    and history.status = 'IN_PROGRESS'
  for update;

  if not found then
    raise exception using
      errcode = '23514',
      message = 'In Progress Pattern has no active History occurrence';
  end if;

  transition_time := pg_catalog.clock_timestamp();

  update public.history_items as history
  set status = 'ABANDONED',
      ended_at = transition_time,
      completed_at = null
  where history.id = active_history_id
    and history.status = 'IN_PROGRESS';

  if not found then
    raise exception using
      errcode = '23514',
      message = 'Active Pattern History occurrence changed concurrently';
  end if;

  update public.user_patterns as current_state
  set status = 'NOT_STARTED',
      percent_progress = 0,
      started_at = null,
      completed_at = null
  where current_state.id = state_row.id
  returning current_state.* into state_row;

  return next state_row;
  return;
end;
$function$;

create function public.complete_pattern(pattern_id uuid)
returns setof public.user_patterns
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  acting_user_id uuid := auth.uid();
  state_row public.user_patterns%rowtype;
  active_count integer;
  active_history_id uuid;
  completion_time timestamptz;
begin
  if acting_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication is required';
  end if;

  perform public._lock_eligible_pattern($1);

  select current_state.*
  into state_row
  from public.user_patterns as current_state
  where current_state.user_id = acting_user_id
    and current_state.pattern_id = $1
  for update;

  if not found or state_row.status <> 'IN_PROGRESS' then
    raise exception using
      errcode = '22023',
      message = 'Only In Progress Patterns can be completed';
  end if;

  if state_row.started_at is null or state_row.completed_at is not null then
    raise exception using
      errcode = '23514',
      message = 'Pattern current progress state is inconsistent';
  end if;

  select pg_catalog.count(*)
  into active_count
  from public.history_items as history
  where history.user_id = acting_user_id
    and history.pattern_id = $1
    and history.status = 'IN_PROGRESS';

  if active_count <> 1 then
    raise exception using
      errcode = '23514',
      message = 'In Progress Pattern must have exactly one active History occurrence';
  end if;

  select history.id
  into active_history_id
  from public.history_items as history
  where history.user_id = acting_user_id
    and history.pattern_id = $1
    and history.status = 'IN_PROGRESS'
  for update;

  if not found then
    raise exception using
      errcode = '23514',
      message = 'In Progress Pattern has no active History occurrence';
  end if;

  completion_time := pg_catalog.clock_timestamp();

  update public.history_items as history
  set status = 'COMPLETED',
      ended_at = completion_time,
      completed_at = completion_time
  where history.id = active_history_id
    and history.status = 'IN_PROGRESS';

  if not found then
    raise exception using
      errcode = '23514',
      message = 'Active Pattern History occurrence changed concurrently';
  end if;

  update public.user_patterns as current_state
  set status = 'COMPLETED',
      percent_progress = 100,
      completed_at = completion_time
  where current_state.id = state_row.id
  returning current_state.* into state_row;

  return next state_row;
  return;
end;
$function$;

create function public.save_tutorial(tutorial_id uuid)
returns setof public.user_tutorials
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  acting_user_id uuid := auth.uid();
  state_row public.user_tutorials%rowtype;
  saved_at_time timestamptz;
begin
  if acting_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication is required';
  end if;

  perform public._lock_eligible_tutorial($1);
  saved_at_time := pg_catalog.clock_timestamp();

  insert into public.user_tutorials as current_state (
    user_id,
    tutorial_id
  )
  values (
    acting_user_id,
    $1
  )
  on conflict on constraint user_tutorials_user_id_tutorial_id_key do nothing
  returning current_state.* into state_row;

  if not found then
    select current_state.*
    into state_row
    from public.user_tutorials as current_state
    where current_state.user_id = acting_user_id
      and current_state.tutorial_id = $1
    for update;

    if not found then
      raise exception using
        errcode = '40001',
        message = 'Tutorial state changed concurrently; retry the operation';
    end if;

    if state_row.saved_at is null then
      update public.user_tutorials as current_state
      set saved_at = saved_at_time
      where current_state.id = state_row.id
      returning current_state.* into state_row;
    end if;
  else
    update public.user_tutorials as current_state
    set saved_at = saved_at_time
    where current_state.id = state_row.id
    returning current_state.* into state_row;
  end if;

  return next state_row;
  return;
end;
$function$;

create function public.remove_tutorial_from_saved(tutorial_id uuid)
returns setof public.user_tutorials
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  acting_user_id uuid := auth.uid();
  state_row public.user_tutorials%rowtype;
begin
  if acting_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication is required';
  end if;

  perform public._lock_eligible_tutorial($1);

  select current_state.*
  into state_row
  from public.user_tutorials as current_state
  where current_state.user_id = acting_user_id
    and current_state.tutorial_id = $1
  for update;

  if not found then
    return;
  end if;

  if state_row.saved_at is not null then
    update public.user_tutorials as current_state
    set saved_at = null
    where current_state.id = state_row.id
    returning current_state.* into state_row;
  end if;

  return next state_row;
  return;
end;
$function$;

create function public.start_tutorial(tutorial_id uuid)
returns setof public.user_tutorials
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  acting_user_id uuid := auth.uid();
  state_row public.user_tutorials%rowtype;
  has_state boolean;
  active_count integer;
  transition_time timestamptz;
begin
  if acting_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication is required';
  end if;

  perform public._lock_eligible_tutorial($1);

  select current_state.*
  into state_row
  from public.user_tutorials as current_state
  where current_state.user_id = acting_user_id
    and current_state.tutorial_id = $1
  for update;
  has_state := found;

  if has_state and state_row.status <> 'NOT_STARTED' then
    raise exception using
      errcode = '22023',
      message = 'Only Not Started Tutorials can be started';
  end if;

  select pg_catalog.count(*)
  into active_count
  from public.history_items as history
  where history.user_id = acting_user_id
    and history.tutorial_id = $1
    and history.status = 'IN_PROGRESS';

  if active_count <> 0 then
    raise exception using
      errcode = '23514',
      message = 'Tutorial already has an active History occurrence';
  end if;

  transition_time := pg_catalog.clock_timestamp();

  if has_state then
    update public.user_tutorials as current_state
    set status = 'IN_PROGRESS',
        percent_progress = 0,
        started_at = transition_time,
        completed_at = null
    where current_state.id = state_row.id
    returning current_state.* into state_row;
  else
    insert into public.user_tutorials as current_state (
      user_id,
      tutorial_id,
      status,
      percent_progress,
      started_at
    )
    values (
      acting_user_id,
      $1,
      'IN_PROGRESS',
      0,
      transition_time
    )
    on conflict on constraint user_tutorials_user_id_tutorial_id_key do nothing
    returning current_state.* into state_row;

    if not found then
      raise exception using
        errcode = '40001',
        message = 'Tutorial state changed concurrently; retry the operation';
    end if;
  end if;

  insert into public.history_items (
    user_id,
    tutorial_id,
    status,
    started_at
  )
  values (
    acting_user_id,
    $1,
    'IN_PROGRESS',
    transition_time
  );

  return next state_row;
  return;
end;
$function$;

create function public.restart_tutorial(tutorial_id uuid)
returns setof public.user_tutorials
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  acting_user_id uuid := auth.uid();
  state_row public.user_tutorials%rowtype;
  active_count integer;
  active_history_id uuid;
  transition_time timestamptz;
begin
  if acting_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication is required';
  end if;

  perform public._lock_eligible_tutorial($1);

  select current_state.*
  into state_row
  from public.user_tutorials as current_state
  where current_state.user_id = acting_user_id
    and current_state.tutorial_id = $1
  for update;

  if not found then
    raise exception using
      errcode = '22023',
      message = 'Tutorial has no current progress state to restart';
  end if;

  if state_row.status = 'NOT_STARTED' then
    raise exception using
      errcode = '22023',
      message = 'Not Started Tutorials must use Start';
  end if;

  if state_row.status = 'IN_PROGRESS'
    and (state_row.started_at is null or state_row.completed_at is not null)
  then
    raise exception using
      errcode = '23514',
      message = 'Tutorial current progress state is inconsistent';
  end if;

  if state_row.status = 'COMPLETED'
    and (
      state_row.percent_progress <> 100
      or state_row.completed_at is null
    )
  then
    raise exception using
      errcode = '23514',
      message = 'Tutorial current progress state is inconsistent';
  end if;

  select pg_catalog.count(*)
  into active_count
  from public.history_items as history
  where history.user_id = acting_user_id
    and history.tutorial_id = $1
    and history.status = 'IN_PROGRESS';

  if state_row.status = 'IN_PROGRESS' and active_count <> 1 then
    raise exception using
      errcode = '23514',
      message = 'In Progress Tutorial must have exactly one active History occurrence';
  end if;

  if state_row.status = 'COMPLETED' and active_count <> 0 then
    raise exception using
      errcode = '23514',
      message = 'Completed Tutorial cannot have an active History occurrence';
  end if;

  transition_time := pg_catalog.clock_timestamp();

  if state_row.status = 'IN_PROGRESS' then
    select history.id
    into active_history_id
    from public.history_items as history
    where history.user_id = acting_user_id
      and history.tutorial_id = $1
      and history.status = 'IN_PROGRESS'
    for update;

    if not found then
      raise exception using
        errcode = '23514',
        message = 'In Progress Tutorial has no active History occurrence';
    end if;

    update public.history_items as history
    set status = 'ABANDONED',
        ended_at = transition_time,
        completed_at = null
    where history.id = active_history_id
      and history.status = 'IN_PROGRESS';

    if not found then
      raise exception using
        errcode = '23514',
        message = 'Active Tutorial History occurrence changed concurrently';
    end if;
  end if;

  update public.user_tutorials as current_state
  set status = 'IN_PROGRESS',
      percent_progress = 0,
      started_at = transition_time,
      completed_at = null
  where current_state.id = state_row.id
  returning current_state.* into state_row;

  insert into public.history_items (
    user_id,
    tutorial_id,
    status,
    started_at
  )
  values (
    acting_user_id,
    $1,
    'IN_PROGRESS',
    transition_time
  );

  return next state_row;
  return;
end;
$function$;

create function public.remove_tutorial_from_progress(tutorial_id uuid)
returns setof public.user_tutorials
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  acting_user_id uuid := auth.uid();
  state_row public.user_tutorials%rowtype;
  active_count integer;
  active_history_id uuid;
  transition_time timestamptz;
begin
  if acting_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication is required';
  end if;

  perform public._lock_eligible_tutorial($1);

  select current_state.*
  into state_row
  from public.user_tutorials as current_state
  where current_state.user_id = acting_user_id
    and current_state.tutorial_id = $1
  for update;

  if not found or state_row.status <> 'IN_PROGRESS' then
    raise exception using
      errcode = '22023',
      message = 'Only In Progress Tutorials can be removed from progress';
  end if;

  if state_row.started_at is null or state_row.completed_at is not null then
    raise exception using
      errcode = '23514',
      message = 'Tutorial current progress state is inconsistent';
  end if;

  select pg_catalog.count(*)
  into active_count
  from public.history_items as history
  where history.user_id = acting_user_id
    and history.tutorial_id = $1
    and history.status = 'IN_PROGRESS';

  if active_count <> 1 then
    raise exception using
      errcode = '23514',
      message = 'In Progress Tutorial must have exactly one active History occurrence';
  end if;

  select history.id
  into active_history_id
  from public.history_items as history
  where history.user_id = acting_user_id
    and history.tutorial_id = $1
    and history.status = 'IN_PROGRESS'
  for update;

  if not found then
    raise exception using
      errcode = '23514',
      message = 'In Progress Tutorial has no active History occurrence';
  end if;

  transition_time := pg_catalog.clock_timestamp();

  update public.history_items as history
  set status = 'ABANDONED',
      ended_at = transition_time,
      completed_at = null
  where history.id = active_history_id
    and history.status = 'IN_PROGRESS';

  if not found then
    raise exception using
      errcode = '23514',
      message = 'Active Tutorial History occurrence changed concurrently';
  end if;

  update public.user_tutorials as current_state
  set status = 'NOT_STARTED',
      percent_progress = 0,
      started_at = null,
      completed_at = null
  where current_state.id = state_row.id
  returning current_state.* into state_row;

  return next state_row;
  return;
end;
$function$;

create function public.complete_tutorial(tutorial_id uuid)
returns setof public.user_tutorials
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  acting_user_id uuid := auth.uid();
  state_row public.user_tutorials%rowtype;
  active_count integer;
  active_history_id uuid;
  completion_time timestamptz;
begin
  if acting_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication is required';
  end if;

  perform public._lock_eligible_tutorial($1);

  select current_state.*
  into state_row
  from public.user_tutorials as current_state
  where current_state.user_id = acting_user_id
    and current_state.tutorial_id = $1
  for update;

  if not found or state_row.status <> 'IN_PROGRESS' then
    raise exception using
      errcode = '22023',
      message = 'Only In Progress Tutorials can be completed';
  end if;

  if state_row.started_at is null or state_row.completed_at is not null then
    raise exception using
      errcode = '23514',
      message = 'Tutorial current progress state is inconsistent';
  end if;

  select pg_catalog.count(*)
  into active_count
  from public.history_items as history
  where history.user_id = acting_user_id
    and history.tutorial_id = $1
    and history.status = 'IN_PROGRESS';

  if active_count <> 1 then
    raise exception using
      errcode = '23514',
      message = 'In Progress Tutorial must have exactly one active History occurrence';
  end if;

  select history.id
  into active_history_id
  from public.history_items as history
  where history.user_id = acting_user_id
    and history.tutorial_id = $1
    and history.status = 'IN_PROGRESS'
  for update;

  if not found then
    raise exception using
      errcode = '23514',
      message = 'In Progress Tutorial has no active History occurrence';
  end if;

  completion_time := pg_catalog.clock_timestamp();

  update public.history_items as history
  set status = 'COMPLETED',
      ended_at = completion_time,
      completed_at = completion_time
  where history.id = active_history_id
    and history.status = 'IN_PROGRESS';

  if not found then
    raise exception using
      errcode = '23514',
      message = 'Active Tutorial History occurrence changed concurrently';
  end if;

  update public.user_tutorials as current_state
  set status = 'COMPLETED',
      percent_progress = 100,
      completed_at = completion_time
  where current_state.id = state_row.id
  returning current_state.* into state_row;

  return next state_row;
  return;
end;
$function$;

alter function public._lock_eligible_pattern(uuid) owner to postgres;
alter function public._lock_eligible_tutorial(uuid) owner to postgres;
alter function public.save_pattern(uuid) owner to postgres;
alter function public.remove_pattern_from_saved(uuid) owner to postgres;
alter function public.start_pattern(uuid) owner to postgres;
alter function public.restart_pattern(uuid) owner to postgres;
alter function public.remove_pattern_from_progress(uuid) owner to postgres;
alter function public.complete_pattern(uuid) owner to postgres;
alter function public.save_tutorial(uuid) owner to postgres;
alter function public.remove_tutorial_from_saved(uuid) owner to postgres;
alter function public.start_tutorial(uuid) owner to postgres;
alter function public.restart_tutorial(uuid) owner to postgres;
alter function public.remove_tutorial_from_progress(uuid) owner to postgres;
alter function public.complete_tutorial(uuid) owner to postgres;

revoke all privileges on function public._lock_eligible_pattern(uuid)
  from public, anon, authenticated;
revoke all privileges on function public._lock_eligible_tutorial(uuid)
  from public, anon, authenticated;

revoke all privileges on function public.save_pattern(uuid)
  from public, anon, authenticated;
revoke all privileges on function public.remove_pattern_from_saved(uuid)
  from public, anon, authenticated;
revoke all privileges on function public.start_pattern(uuid)
  from public, anon, authenticated;
revoke all privileges on function public.restart_pattern(uuid)
  from public, anon, authenticated;
revoke all privileges on function public.remove_pattern_from_progress(uuid)
  from public, anon, authenticated;
revoke all privileges on function public.complete_pattern(uuid)
  from public, anon, authenticated;
revoke all privileges on function public.save_tutorial(uuid)
  from public, anon, authenticated;
revoke all privileges on function public.remove_tutorial_from_saved(uuid)
  from public, anon, authenticated;
revoke all privileges on function public.start_tutorial(uuid)
  from public, anon, authenticated;
revoke all privileges on function public.restart_tutorial(uuid)
  from public, anon, authenticated;
revoke all privileges on function public.remove_tutorial_from_progress(uuid)
  from public, anon, authenticated;
revoke all privileges on function public.complete_tutorial(uuid)
  from public, anon, authenticated;

grant execute on function public.save_pattern(uuid) to authenticated;
grant execute on function public.remove_pattern_from_saved(uuid) to authenticated;
grant execute on function public.start_pattern(uuid) to authenticated;
grant execute on function public.restart_pattern(uuid) to authenticated;
grant execute on function public.remove_pattern_from_progress(uuid) to authenticated;
grant execute on function public.complete_pattern(uuid) to authenticated;
grant execute on function public.save_tutorial(uuid) to authenticated;
grant execute on function public.remove_tutorial_from_saved(uuid) to authenticated;
grant execute on function public.start_tutorial(uuid) to authenticated;
grant execute on function public.restart_tutorial(uuid) to authenticated;
grant execute on function public.remove_tutorial_from_progress(uuid) to authenticated;
grant execute on function public.complete_tutorial(uuid) to authenticated;
