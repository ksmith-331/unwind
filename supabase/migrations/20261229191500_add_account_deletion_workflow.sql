alter table public.profiles
  drop constraint if exists profiles_id_fkey;

create table public.account_deletion_proofs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null
    references public.profiles(id) on delete cascade,
  proof_hash text not null,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index account_deletion_proofs_user_id_idx
  on public.account_deletion_proofs (user_id);

create index account_deletion_proofs_expires_at_idx
  on public.account_deletion_proofs (expires_at);

create table public.account_deletion_state (
  user_id uuid primary key
    references public.profiles(id) on delete restrict,
  phase text not null
    check (phase in ('db_applied', 'completed')),
  profile_avatar_path text,
  inventory_image_paths text[] not null default array[]::text[],
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_account_deletion_state_updated_at
before update on public.account_deletion_state
for each row
execute function public.set_updated_at();

alter table public.account_deletion_proofs enable row level security;
alter table public.account_deletion_state enable row level security;

create function public.issue_account_deletion_proof(
  proof_id uuid,
  verified_user_id uuid,
  next_proof_hash text,
  next_expires_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
begin
  if proof_id is null then
    raise exception using
      errcode = '22023',
      message = 'A proof ID is required';
  end if;

  if verified_user_id is null then
    raise exception using
      errcode = '22023',
      message = 'A verified user ID is required';
  end if;

  if next_proof_hash is null or pg_catalog.length(pg_catalog.btrim(next_proof_hash)) = 0 then
    raise exception using
      errcode = '22023',
      message = 'A proof hash is required';
  end if;

  if next_expires_at <= pg_catalog.clock_timestamp() then
    raise exception using
      errcode = '22023',
      message = 'Proof expiry must be in the future';
  end if;

  if not exists (
    select 1
    from public.profiles as profile
    where profile.id = verified_user_id
  ) then
    raise exception using
      errcode = 'P0002',
      message = 'Profile not found';
  end if;

  delete from public.account_deletion_proofs as proof
  where proof.user_id = verified_user_id;

  insert into public.account_deletion_proofs (
    id,
    user_id,
    proof_hash,
    expires_at
  )
  values (
    proof_id,
    verified_user_id,
    next_proof_hash,
    next_expires_at
  );

  return proof_id;
end;
$function$;

create function public.consume_account_deletion_proof(
  verified_user_id uuid,
  proof_id uuid,
  expected_proof_hash text
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  consumed_count integer;
begin
  if verified_user_id is null or proof_id is null then
    return false;
  end if;

  if expected_proof_hash is null or pg_catalog.length(pg_catalog.btrim(expected_proof_hash)) = 0 then
    return false;
  end if;

  update public.account_deletion_proofs as proof
  set consumed_at = pg_catalog.clock_timestamp()
  where proof.id = proof_id
    and proof.user_id = verified_user_id
    and proof.proof_hash = expected_proof_hash
    and proof.consumed_at is null
    and proof.expires_at > pg_catalog.clock_timestamp();

  get diagnostics consumed_count = row_count;
  return consumed_count = 1;
end;
$function$;

create function public.perform_account_deletion_db(
  verified_user_id uuid,
  operation_nonce uuid
)
returns table (
  profile_avatar_path text,
  inventory_image_paths text[],
  already_applied boolean
)
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  state_row public.account_deletion_state%rowtype;
  stored_profile_avatar_path text;
  stored_inventory_image_paths text[];
begin
  if verified_user_id is null then
    raise exception using
      errcode = '22023',
      message = 'A verified user ID is required';
  end if;

  if operation_nonce is null then
    raise exception using
      errcode = '22023',
      message = 'An operation nonce is required';
  end if;

  if not exists (
    select 1
    from public.profiles as profile
    where profile.id = verified_user_id
  ) then
    raise exception using
      errcode = 'P0002',
      message = 'Profile not found';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('account-delete:' || verified_user_id::text, 0)
  );

  select deletion_state.*
  into state_row
  from public.account_deletion_state as deletion_state
  where deletion_state.user_id = verified_user_id
  for update;

  if found and state_row.phase in ('db_applied', 'completed') then
    profile_avatar_path := state_row.profile_avatar_path;
    inventory_image_paths := state_row.inventory_image_paths;
    already_applied := true;
    return next;
    return;
  end if;

  select profile.avatar_path
  into stored_profile_avatar_path
  from public.profiles as profile
  where profile.id = verified_user_id
  for update;

  select coalesce(
    array_agg(item_media.storage_path order by item_media.storage_path),
    array[]::text[]
  )
  into stored_inventory_image_paths
  from public.inventory_item_media as item_media
  join public.inventory_items as item
    on item.id = item_media.inventory_item_id
  where item.user_id = verified_user_id;

  update public.patterns as pattern
  set author_abandoned_at = coalesce(pattern.author_abandoned_at, pg_catalog.clock_timestamp())
  where pattern.created_by = verified_user_id
    and pattern.publication_status = 'PUBLISHED'
    and pattern.visibility = 'PUBLIC';

  update public.tutorials as tutorial
  set author_abandoned_at = coalesce(tutorial.author_abandoned_at, pg_catalog.clock_timestamp())
  where tutorial.created_by = verified_user_id
    and tutorial.publication_status = 'PUBLISHED'
    and tutorial.visibility = 'PUBLIC';

  delete from public.reviews as review
  where review.user_id = verified_user_id
    and (
      exists (
        select 1
        from public.patterns as pattern
        where pattern.id = review.pattern_id
          and (
            pattern.publication_status <> 'PUBLISHED'
            or pattern.visibility <> 'PUBLIC'
          )
      )
      or exists (
        select 1
        from public.tutorials as tutorial
        where tutorial.id = review.tutorial_id
          and (
            tutorial.publication_status <> 'PUBLISHED'
            or tutorial.visibility <> 'PUBLIC'
          )
      )
    );

  delete from public.patterns as pattern
  where pattern.created_by = verified_user_id
    and (
      pattern.publication_status <> 'PUBLISHED'
      or pattern.visibility <> 'PUBLIC'
    )
    and not exists (
      select 1
      from public.patterns as child_pattern
      where child_pattern.remixed_from_pattern_id = pattern.id
    )
    and not exists (
      select 1
      from public.user_patterns as user_pattern
      where user_pattern.pattern_id = pattern.id
    )
    and not exists (
      select 1
      from public.history_items as history_item
      where history_item.pattern_id = pattern.id
    )
    and not exists (
      select 1
      from public.reviews as review
      where review.pattern_id = pattern.id
    );

  delete from public.tutorials as tutorial
  where tutorial.created_by = verified_user_id
    and (
      tutorial.publication_status <> 'PUBLISHED'
      or tutorial.visibility <> 'PUBLIC'
    )
    and not exists (
      select 1
      from public.user_tutorials as user_tutorial
      where user_tutorial.tutorial_id = tutorial.id
    )
    and not exists (
      select 1
      from public.history_items as history_item
      where history_item.tutorial_id = tutorial.id
    )
    and not exists (
      select 1
      from public.reviews as review
      where review.tutorial_id = tutorial.id
    );

  delete from public.user_patterns
  where user_id = verified_user_id;

  delete from public.user_tutorials
  where user_id = verified_user_id;

  delete from public.history_items
  where user_id = verified_user_id;

  delete from public.user_stats
  where user_id = verified_user_id;

  delete from public.inventory_items
  where user_id = verified_user_id;

  update public.profiles as profile
  set
    username = 'deleted-user-'
      || pg_catalog.substring(verified_user_id::text, 1, 8)
      || '-'
      || pg_catalog.substring(operation_nonce::text, 1, 8),
    avatar_path = null,
    is_anonymized = true
  where profile.id = verified_user_id;

  insert into public.account_deletion_state (
    user_id,
    phase,
    profile_avatar_path,
    inventory_image_paths,
    completed_at
  )
  values (
    verified_user_id,
    'db_applied',
    stored_profile_avatar_path,
    stored_inventory_image_paths,
    null
  )
  on conflict (user_id) do update
  set
    phase = 'db_applied',
    profile_avatar_path = excluded.profile_avatar_path,
    inventory_image_paths = excluded.inventory_image_paths,
    completed_at = null;

  profile_avatar_path := stored_profile_avatar_path;
  inventory_image_paths := stored_inventory_image_paths;
  already_applied := false;
  return next;
  return;
end;
$function$;

create function public.finalize_account_deletion(
  verified_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = pg_catalog
as $function$
begin
  if verified_user_id is null then
    raise exception using
      errcode = '22023',
      message = 'A verified user ID is required';
  end if;

  update public.account_deletion_state as deletion_state
  set
    phase = 'completed',
    completed_at = pg_catalog.clock_timestamp()
  where deletion_state.user_id = verified_user_id
    and deletion_state.phase = 'db_applied';
end;
$function$;

create function public.recover_account_deletion_finalization_for_user(
  verified_user_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  finalized_count integer;
begin
  if verified_user_id is null then
    return false;
  end if;

  update public.account_deletion_state as deletion_state
  set
    phase = 'completed',
    completed_at = coalesce(deletion_state.completed_at, pg_catalog.clock_timestamp())
  where deletion_state.user_id = verified_user_id
    and deletion_state.phase = 'db_applied'
    and not exists (
      select 1
      from auth.users as auth_user
      where auth_user.id = verified_user_id
    );

  get diagnostics finalized_count = row_count;

  if finalized_count = 1 then
    return true;
  end if;

  return exists (
    select 1
    from public.account_deletion_state as deletion_state
    where deletion_state.user_id = verified_user_id
      and deletion_state.phase = 'completed'
  );
end;
$function$;

create function public.recover_pending_account_deletion_finalizations(
  max_rows integer default 100
)
returns integer
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  finalized_count integer;
begin
  with candidates as (
    select deletion_state.user_id
    from public.account_deletion_state as deletion_state
    where deletion_state.phase = 'db_applied'
      and not exists (
        select 1
        from auth.users as auth_user
        where auth_user.id = deletion_state.user_id
      )
    order by deletion_state.created_at
    limit greatest(1, coalesce(max_rows, 100))
    for update of deletion_state
  )
  update public.account_deletion_state as deletion_state
  set
    phase = 'completed',
    completed_at = coalesce(deletion_state.completed_at, pg_catalog.clock_timestamp())
  where deletion_state.user_id in (select user_id from candidates);

  get diagnostics finalized_count = row_count;
  return finalized_count;
end;
$function$;

alter function public.issue_account_deletion_proof(uuid, uuid, text, timestamptz) owner to postgres;
alter function public.consume_account_deletion_proof(uuid, uuid, text) owner to postgres;
alter function public.perform_account_deletion_db(uuid, uuid) owner to postgres;
alter function public.finalize_account_deletion(uuid) owner to postgres;
alter function public.recover_account_deletion_finalization_for_user(uuid) owner to postgres;
alter function public.recover_pending_account_deletion_finalizations(integer) owner to postgres;

revoke all privileges on table public.account_deletion_proofs
  from public, anon, authenticated;
revoke all privileges on table public.account_deletion_state
  from public, anon, authenticated;

grant select, insert, update, delete on table public.account_deletion_proofs to service_role;
grant select, insert, update, delete on table public.account_deletion_state to service_role;

revoke all privileges on function public.issue_account_deletion_proof(uuid, uuid, text, timestamptz)
  from public, anon, authenticated;
revoke all privileges on function public.consume_account_deletion_proof(uuid, uuid, text)
  from public, anon, authenticated;
revoke all privileges on function public.perform_account_deletion_db(uuid, uuid)
  from public, anon, authenticated;
revoke all privileges on function public.finalize_account_deletion(uuid)
  from public, anon, authenticated;
revoke all privileges on function public.recover_account_deletion_finalization_for_user(uuid)
  from public, anon, authenticated;
revoke all privileges on function public.recover_pending_account_deletion_finalizations(integer)
  from public, anon, authenticated;

grant execute on function public.issue_account_deletion_proof(uuid, uuid, text, timestamptz)
  to service_role;
grant execute on function public.consume_account_deletion_proof(uuid, uuid, text)
  to service_role;
grant execute on function public.perform_account_deletion_db(uuid, uuid)
  to service_role;
grant execute on function public.finalize_account_deletion(uuid)
  to service_role;
grant execute on function public.recover_account_deletion_finalization_for_user(uuid)
  to service_role;
grant execute on function public.recover_pending_account_deletion_finalizations(integer)
  to service_role;
