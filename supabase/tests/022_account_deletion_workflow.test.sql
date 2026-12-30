begin;

select extensions.plan(24);

insert into auth.users (id, aud, role, email)
values
  (
    '00000000-0000-0000-0000-00000000d001',
    'authenticated',
    'authenticated',
    'delete-target@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-00000000d002',
    'authenticated',
    'authenticated',
    'delete-other@example.invalid'
  );

insert into public.profiles (id, username, avatar_path)
values
  (
    '00000000-0000-0000-0000-00000000d001',
    'delete-target',
    '00000000-0000-0000-0000-00000000d001/avatar-before-delete.png'
  ),
  (
    '00000000-0000-0000-0000-00000000d002',
    'delete-other',
    null
  );

insert into public.project_types (id, name)
values ('00000000-0000-0000-0000-00000000d010', 'delete-type');

insert into public.patterns (
  id,
  project_type_id,
  name,
  created_by,
  publication_status,
  visibility
)
values
  (
    '00000000-0000-0000-0000-00000000d101',
    '00000000-0000-0000-0000-00000000d010',
    'delete-target-public-pattern',
    '00000000-0000-0000-0000-00000000d001',
    'PUBLISHED',
    'PUBLIC'
  ),
  (
    '00000000-0000-0000-0000-00000000d102',
    '00000000-0000-0000-0000-00000000d010',
    'delete-target-private-pattern',
    '00000000-0000-0000-0000-00000000d001',
    'DRAFT',
    'PRIVATE'
  ),
  (
    '00000000-0000-0000-0000-00000000d103',
    '00000000-0000-0000-0000-00000000d010',
    'delete-target-private-with-remix',
    '00000000-0000-0000-0000-00000000d001',
    'DRAFT',
    'PRIVATE'
  ),
  (
    '00000000-0000-0000-0000-00000000d104',
    '00000000-0000-0000-0000-00000000d010',
    'delete-other-public-remix',
    '00000000-0000-0000-0000-00000000d002',
    'PUBLISHED',
    'PUBLIC'
  );

update public.patterns
set remixed_from_pattern_id = '00000000-0000-0000-0000-00000000d103'
where id = '00000000-0000-0000-0000-00000000d104';

insert into public.tutorials (
  id,
  project_type_id,
  name,
  created_by,
  publication_status,
  visibility
)
values
  (
    '00000000-0000-0000-0000-00000000d201',
    '00000000-0000-0000-0000-00000000d010',
    'delete-target-public-tutorial',
    '00000000-0000-0000-0000-00000000d001',
    'PUBLISHED',
    'PUBLIC'
  ),
  (
    '00000000-0000-0000-0000-00000000d202',
    '00000000-0000-0000-0000-00000000d010',
    'delete-target-private-tutorial',
    '00000000-0000-0000-0000-00000000d001',
    'DRAFT',
    'PRIVATE'
  );

insert into public.reviews (
  id,
  user_id,
  pattern_id,
  rating,
  review_text,
  image_path
)
values
  (
    '00000000-0000-0000-0000-00000000d301',
    '00000000-0000-0000-0000-00000000d001',
    '00000000-0000-0000-0000-00000000d101',
    5.0,
    'public review should remain',
    '00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-00000000d301/public.webp'
  ),
  (
    '00000000-0000-0000-0000-00000000d302',
    '00000000-0000-0000-0000-00000000d001',
    '00000000-0000-0000-0000-00000000d102',
    3.0,
    'private review should be deleted',
    '00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-00000000d302/private.webp'
  );

insert into public.inventory_items (id, user_id, name)
values (
  '00000000-0000-0000-0000-00000000d401',
  '00000000-0000-0000-0000-00000000d001',
  'delete-target-inventory'
);

insert into public.inventory_item_media (id, inventory_item_id, storage_path, display_order)
values
  (
    '00000000-0000-0000-0000-00000000d402',
    '00000000-0000-0000-0000-00000000d401',
    '00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-00000000d401/inventory-a.webp',
    0
  ),
  (
    '00000000-0000-0000-0000-00000000d403',
    '00000000-0000-0000-0000-00000000d401',
    '00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-00000000d401/inventory-b.webp',
    1
  );

insert into public.user_patterns (user_id, pattern_id)
values (
  '00000000-0000-0000-0000-00000000d001',
  '00000000-0000-0000-0000-00000000d101'
);

insert into public.user_tutorials (user_id, tutorial_id)
values (
  '00000000-0000-0000-0000-00000000d001',
  '00000000-0000-0000-0000-00000000d201'
);

insert into public.history_items (user_id, pattern_id)
values (
  '00000000-0000-0000-0000-00000000d001',
  '00000000-0000-0000-0000-00000000d101'
);

insert into public.user_stats (user_id, daily_streak, longest_streak)
values (
  '00000000-0000-0000-0000-00000000d001',
  2,
  5
);

select extensions.ok(
  has_function_privilege(
    'service_role',
    'public.perform_account_deletion_db(uuid,uuid)',
    'EXECUTE'
  )
    and not has_function_privilege(
      'authenticated',
      'public.perform_account_deletion_db(uuid,uuid)',
      'EXECUTE'
    ),
  'account deletion workflow function is executable only by service_role'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000d001', true);

select extensions.throws_ok(
  $query$
    select * from public.perform_account_deletion_db(
      '00000000-0000-0000-0000-00000000d001',
      '00000000-0000-0000-0000-00000000da11'
    )
  $query$,
  '42501',
  null,
  'authenticated users cannot execute service-only account deletion function'
);

set local role service_role;

select extensions.ok(
  has_function_privilege(
    'service_role',
    'public.issue_account_deletion_proof(uuid,uuid,text,timestamptz)',
    'EXECUTE'
  )
    and has_function_privilege(
      'service_role',
      'public.consume_account_deletion_proof(uuid,uuid,text)',
      'EXECUTE'
    ),
  'service role can issue and consume account deletion confirmation proofs'
);

select extensions.ok(
  public.issue_account_deletion_proof(
    '00000000-0000-0000-0000-00000000da21',
    '00000000-0000-0000-0000-00000000d001',
    'proof-hash-1',
    now() + interval '5 minutes'
  ) = '00000000-0000-0000-0000-00000000da21',
  'proof issuance returns the caller-provided proof ID'
);

select extensions.ok(
  public.consume_account_deletion_proof(
    '00000000-0000-0000-0000-00000000d001',
    '00000000-0000-0000-0000-00000000da21',
    'proof-hash-1'
  ),
  'proof can be consumed once when hash and user match'
);

select extensions.ok(
  not public.consume_account_deletion_proof(
    '00000000-0000-0000-0000-00000000d002',
    '00000000-0000-0000-0000-00000000da21',
    'proof-hash-1'
  ),
  'proof cannot be consumed by a different user'
);

select extensions.ok(
  not public.consume_account_deletion_proof(
    '00000000-0000-0000-0000-00000000d001',
    '00000000-0000-0000-0000-00000000da21',
    'proof-hash-1'
  ),
  'proof cannot be consumed twice'
);

with deletion_result as (
  select *
  from public.perform_account_deletion_db(
    '00000000-0000-0000-0000-00000000d001',
    '00000000-0000-0000-0000-00000000da31'
  )
)
select extensions.ok(
  exists (
    select 1
    from deletion_result
    where profile_avatar_path = '00000000-0000-0000-0000-00000000d001/avatar-before-delete.png'
      and inventory_image_paths = array[
        '00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-00000000d401/inventory-a.webp',
        '00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-00000000d401/inventory-b.webp'
      ]::text[]
      and already_applied = false
  ),
  'first execution returns cleanup paths before storage deletion and marks not-yet-applied state'
);

select extensions.ok(
  exists (
    select 1
    from public.patterns
    where id = '00000000-0000-0000-0000-00000000d101'
      and author_abandoned_at is not null
  )
    and exists (
      select 1
      from public.tutorials
      where id = '00000000-0000-0000-0000-00000000d201'
        and author_abandoned_at is not null
    ),
  'published public authored content is retained and marked abandoned'
);

select extensions.ok(
  not exists (
    select 1
    from public.patterns
    where id = '00000000-0000-0000-0000-00000000d102'
  )
    and not exists (
      select 1
      from public.tutorials
      where id = '00000000-0000-0000-0000-00000000d202'
    ),
  'private authored content without dependencies is deleted'
);

select extensions.ok(
  exists (
    select 1
    from public.patterns
    where id = '00000000-0000-0000-0000-00000000d103'
      and visibility = 'PRIVATE'
      and publication_status = 'DRAFT'
  ),
  'private authored content with required references is retained privately'
);

select extensions.ok(
  exists (
    select 1
    from public.reviews
    where id = '00000000-0000-0000-0000-00000000d301'
      and image_path = '00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-00000000d301/public.webp'
  )
    and not exists (
      select 1
      from public.reviews
      where id = '00000000-0000-0000-0000-00000000d302'
    ),
  'public review rows and image paths are retained while private-content reviews are removed'
);

select extensions.ok(
  not exists (select 1 from public.user_patterns where user_id = '00000000-0000-0000-0000-00000000d001')
    and not exists (select 1 from public.user_tutorials where user_id = '00000000-0000-0000-0000-00000000d001')
    and not exists (select 1 from public.history_items where user_id = '00000000-0000-0000-0000-00000000d001')
    and not exists (select 1 from public.user_stats where user_id = '00000000-0000-0000-0000-00000000d001')
    and not exists (select 1 from public.inventory_items where user_id = '00000000-0000-0000-0000-00000000d001'),
  'private user state, history, stats, and inventory rows are deleted'
);

select extensions.ok(
  exists (
    select 1
    from public.profiles
    where id = '00000000-0000-0000-0000-00000000d001'
      and is_anonymized = true
      and avatar_path is null
      and username like 'deleted-user-%'
  ),
  'profile is retained and anonymized'
);

select extensions.ok(
  exists (
    select 1
    from public.account_deletion_state as state
    where state.user_id = '00000000-0000-0000-0000-00000000d001'
      and state.phase = 'db_applied'
      and state.profile_avatar_path = '00000000-0000-0000-0000-00000000d001/avatar-before-delete.png'
      and state.inventory_image_paths = array[
        '00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-00000000d401/inventory-a.webp',
        '00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-00000000d401/inventory-b.webp'
      ]::text[]
  ),
  'cleanup metadata is persisted for retries after private rows are deleted'
);

with second_run as (
  select *
  from public.perform_account_deletion_db(
    '00000000-0000-0000-0000-00000000d001',
    '00000000-0000-0000-0000-00000000da32'
  )
)
select extensions.ok(
  exists (
    select 1
    from second_run
    where already_applied = true
      and profile_avatar_path = '00000000-0000-0000-0000-00000000d001/avatar-before-delete.png'
      and inventory_image_paths = array[
        '00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-00000000d401/inventory-a.webp',
        '00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-00000000d401/inventory-b.webp'
      ]::text[]
  ),
  'retries return persisted cleanup metadata without mutating retained content'
);

select public.finalize_account_deletion('00000000-0000-0000-0000-00000000d001');

select extensions.ok(
  exists (
    select 1
    from public.account_deletion_state as state
    where state.user_id = '00000000-0000-0000-0000-00000000d001'
      and state.phase = 'completed'
      and state.completed_at is not null
  ),
  'finalization marks the deletion workflow as completed'
);

insert into public.profiles (id, username, is_anonymized)
values (
  '00000000-0000-0000-0000-00000000d003',
  'delete-target-recovery',
  true
);

insert into public.account_deletion_state (user_id, phase)
values ('00000000-0000-0000-0000-00000000d003', 'db_applied');

set local role postgres;
delete from auth.users
where id = '00000000-0000-0000-0000-00000000d003';
set local role service_role;

select extensions.ok(
  public.recover_account_deletion_finalization_for_user('00000000-0000-0000-0000-00000000d003'),
  'recovery function reports success when a db_applied deletion can be finalized'
);

set local role postgres;
select extensions.ok(
  exists (
    select 1
    from public.account_deletion_state as state
    where state.user_id = '00000000-0000-0000-0000-00000000d003'
      and state.phase = 'completed'
      and state.completed_at is not null
  ),
  'server-side recovery finalizes db_applied deletion state when auth user no longer exists'
);
set local role service_role;

set local role postgres;
insert into auth.users (id, aud, role, email)
values (
  '00000000-0000-0000-0000-00000000d004',
  'authenticated',
  'authenticated',
  'delete-target-recovery-batch@example.invalid'
);
set local role service_role;

insert into public.profiles (id, username, is_anonymized)
values (
  '00000000-0000-0000-0000-00000000d004',
  'delete-target-recovery-batch',
  true
);

insert into public.account_deletion_state (user_id, phase)
values ('00000000-0000-0000-0000-00000000d004', 'db_applied');

select extensions.is(
  public.recover_pending_account_deletion_finalizations(10),
  0,
  'batch recovery skips db_applied rows while auth identity still exists'
);

set local role postgres;
delete from auth.users
where id = '00000000-0000-0000-0000-00000000d004';
set local role service_role;

select extensions.is(
  public.recover_pending_account_deletion_finalizations(10),
  1,
  'batch recovery finalizes exactly pending rows whose auth identity is gone'
);

set local role postgres;
select extensions.ok(
  exists (
    select 1
    from public.account_deletion_state as state
    where state.user_id = '00000000-0000-0000-0000-00000000d004'
      and state.phase = 'completed'
      and state.completed_at is not null
  ),
  'batch recovery updates only deletion state metadata and is idempotent on completed rows'
);
set local role service_role;

select extensions.is(
  public.recover_pending_account_deletion_finalizations(10),
  0,
  'batch recovery is idempotent after pending rows are finalized'
);

select extensions.ok(
  exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'review_images_select_visible_reviews'
      and qual ilike '%publication_status = ''PUBLISHED''%'
      and qual ilike '%visibility = ''PUBLIC''%'
      and qual ilike '%archived_at is null%'
  ),
  'review image visibility policy enforces published/public/non-archived content eligibility'
);

select * from extensions.finish();

rollback;
