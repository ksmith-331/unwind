begin;

select extensions.no_plan();

insert into auth.users (id, aud, role, email)
values
  (
    '00000000-0000-0000-0000-000000009001',
    'authenticated',
    'authenticated',
    'rls-test-a@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-000000009002',
    'authenticated',
    'authenticated',
    'rls-test-b@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-000000009003',
    'authenticated',
    'authenticated',
    'rls-test-c@example.invalid'
  );

insert into public.profiles (id, username, avatar_path, is_anonymized)
values
  (
    '00000000-0000-0000-0000-000000009001',
    'rls-test-a',
    'profiles/a.png',
    false
  ),
  (
    '00000000-0000-0000-0000-000000009002',
    'rls-test-b-original',
    'profiles/b-private.png',
    false
  ),
  (
    '00000000-0000-0000-0000-000000009003',
    'rls-test-c-private',
    'profiles/c-private.png',
    true
  );

insert into public.project_types (id, name)
values ('00000000-0000-0000-0000-000000009101', 'rls-test-type');

insert into public.project_subtypes (id, project_type_id, name)
values (
  '00000000-0000-0000-0000-000000009111',
  '00000000-0000-0000-0000-000000009101',
  'rls-test-subtype'
);

insert into public.patterns (
  id,
  project_type_id,
  name,
  created_by,
  publication_status,
  visibility,
  archived_at,
  author_abandoned_at
)
values
  (
    '00000000-0000-0000-0000-000000009201',
    '00000000-0000-0000-0000-000000009101',
    'rls-test-a-draft',
    '00000000-0000-0000-0000-000000009001',
    'DRAFT',
    'PRIVATE',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009202',
    '00000000-0000-0000-0000-000000009101',
    'rls-test-b-draft',
    '00000000-0000-0000-0000-000000009002',
    'DRAFT',
    'PRIVATE',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009203',
    '00000000-0000-0000-0000-000000009101',
    'rls-test-community-pattern',
    '00000000-0000-0000-0000-000000009002',
    'PUBLISHED',
    'PUBLIC',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009204',
    '00000000-0000-0000-0000-000000009101',
    'rls-test-private-pattern',
    '00000000-0000-0000-0000-000000009002',
    'PUBLISHED',
    'PRIVATE',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009205',
    '00000000-0000-0000-0000-000000009101',
    'rls-test-archived-pattern',
    '00000000-0000-0000-0000-000000009002',
    'PUBLISHED',
    'PUBLIC',
    now(),
    null
  ),
  (
    '00000000-0000-0000-0000-000000009206',
    '00000000-0000-0000-0000-000000009101',
    'rls-test-abandoned-pattern',
    '00000000-0000-0000-0000-000000009002',
    'PUBLISHED',
    'PUBLIC',
    null,
    now()
  ),
  (
    '00000000-0000-0000-0000-000000009207',
    '00000000-0000-0000-0000-000000009101',
    'rls-test-a-public-pattern',
    '00000000-0000-0000-0000-000000009001',
    'PUBLISHED',
    'PUBLIC',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009208',
    '00000000-0000-0000-0000-000000009101',
    'rls-test-c-public-pattern',
    '00000000-0000-0000-0000-000000009003',
    'PUBLISHED',
    'PUBLIC',
    null,
    null
  );

insert into public.tutorials (
  id,
  project_type_id,
  name,
  created_by,
  publication_status,
  visibility,
  archived_at,
  author_abandoned_at
)
values
  (
    '00000000-0000-0000-0000-000000009301',
    '00000000-0000-0000-0000-000000009101',
    'rls-test-community-tutorial',
    '00000000-0000-0000-0000-000000009002',
    'PUBLISHED',
    'PUBLIC',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009302',
    '00000000-0000-0000-0000-000000009101',
    'rls-test-b-draft-tutorial',
    '00000000-0000-0000-0000-000000009002',
    'DRAFT',
    'PRIVATE',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009303',
    '00000000-0000-0000-0000-000000009101',
    'rls-test-private-tutorial',
    '00000000-0000-0000-0000-000000009002',
    'PUBLISHED',
    'PRIVATE',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009304',
    '00000000-0000-0000-0000-000000009101',
    'rls-test-archived-tutorial',
    '00000000-0000-0000-0000-000000009002',
    'PUBLISHED',
    'PUBLIC',
    now(),
    null
  ),
  (
    '00000000-0000-0000-0000-000000009305',
    '00000000-0000-0000-0000-000000009101',
    'rls-test-a-draft-tutorial',
    '00000000-0000-0000-0000-000000009001',
    'DRAFT',
    'PRIVATE',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009306',
    '00000000-0000-0000-0000-000000009101',
    'rls-test-abandoned-tutorial',
    '00000000-0000-0000-0000-000000009002',
    'PUBLISHED',
    'PUBLIC',
    null,
    now()
  );

insert into public.user_patterns (user_id, pattern_id)
values
  (
    '00000000-0000-0000-0000-000000009001',
    '00000000-0000-0000-0000-000000009203'
  ),
  (
    '00000000-0000-0000-0000-000000009002',
    '00000000-0000-0000-0000-000000009203'
  );

insert into public.user_tutorials (user_id, tutorial_id)
values
  (
    '00000000-0000-0000-0000-000000009001',
    '00000000-0000-0000-0000-000000009301'
  ),
  (
    '00000000-0000-0000-0000-000000009002',
    '00000000-0000-0000-0000-000000009301'
  );

insert into public.history_items (user_id, pattern_id)
values
  (
    '00000000-0000-0000-0000-000000009001',
    '00000000-0000-0000-0000-000000009203'
  ),
  (
    '00000000-0000-0000-0000-000000009001',
    '00000000-0000-0000-0000-000000009205'
  ),
  (
    '00000000-0000-0000-0000-000000009002',
    '00000000-0000-0000-0000-000000009203'
  );

insert into public.history_items (user_id, tutorial_id)
values
  (
    '00000000-0000-0000-0000-000000009001',
    '00000000-0000-0000-0000-000000009301'
  ),
  (
    '00000000-0000-0000-0000-000000009001',
    '00000000-0000-0000-0000-000000009304'
  ),
  (
    '00000000-0000-0000-0000-000000009002',
    '00000000-0000-0000-0000-000000009301'
  );

insert into public.reviews (user_id, pattern_id, rating, review_text)
values
  (
    '00000000-0000-0000-0000-000000009002',
    '00000000-0000-0000-0000-000000009203',
    4.5,
    'rls-test-public-review'
  ),
  (
    '00000000-0000-0000-0000-000000009001',
    '00000000-0000-0000-0000-000000009202',
    3.0,
    'rls-test-draft-review'
  ),
  (
    '00000000-0000-0000-0000-000000009001',
    '00000000-0000-0000-0000-000000009205',
    2.0,
    'rls-test-archived-review'
  );

insert into public.reviews (user_id, tutorial_id, rating, review_text)
values
  (
    '00000000-0000-0000-0000-000000009002',
    '00000000-0000-0000-0000-000000009301',
    4.0,
    'rls-test-public-tutorial-review'
  ),
  (
    '00000000-0000-0000-0000-000000009001',
    '00000000-0000-0000-0000-000000009304',
    2.5,
    'rls-test-archived-tutorial-review'
  );

insert into public.inventory_items (id, user_id, name)
values
  (
    '00000000-0000-0000-0000-000000009401',
    '00000000-0000-0000-0000-000000009001',
    'rls-test-a-inventory'
  ),
  (
    '00000000-0000-0000-0000-000000009402',
    '00000000-0000-0000-0000-000000009002',
    'rls-test-b-inventory'
  );

insert into public.vendors (id, name)
values
  ('00000000-0000-0000-0000-000000009411', 'rls-test-vendor-a'),
  ('00000000-0000-0000-0000-000000009412', 'rls-test-vendor-b');

insert into public.inventory_item_vendors (inventory_item_id, vendor_id)
values (
  '00000000-0000-0000-0000-000000009402',
  '00000000-0000-0000-0000-000000009411'
);

insert into public.inventory_item_media (id, inventory_item_id, storage_path)
values (
  '00000000-0000-0000-0000-000000009421',
  '00000000-0000-0000-0000-000000009402',
  'rls-test-b-media.png'
);

insert into public.user_stats (user_id, daily_streak)
values
  ('00000000-0000-0000-0000-000000009001', 2),
  ('00000000-0000-0000-0000-000000009002', 5);

select extensions.is(
  (
    select count(*)::integer
    from pg_class as relation
    join pg_namespace as schema on schema.oid = relation.relnamespace
    where schema.nspname = 'public'
      and relation.relname = any (array[
        'profiles',
        'project_types',
        'project_subtypes',
        'patterns',
        'tutorials',
        'user_patterns',
        'user_tutorials',
        'history_items',
        'reviews',
        'inventory_items',
        'vendors',
        'inventory_item_vendors',
        'inventory_item_media',
        'user_stats'
      ])
      and relation.relrowsecurity
  ),
  14,
  'RLS is enabled on all application tables'
);

select extensions.ok(
  exists (
    select 1
    from pg_class as relation
    join pg_roles as owner_role on owner_role.oid = relation.relowner
    where relation.oid = 'public.public_profiles'::regclass
      and owner_role.rolname = 'postgres'
      and owner_role.rolbypassrls
      and relation.reloptions @> array['security_barrier=true']
  ),
  'the public-profile projection is an owner-controlled security-barrier view'
);

select extensions.is(
  (
    select count(*)::integer
    from pg_class as relation
    join pg_namespace as schema on schema.oid = relation.relnamespace
    where schema.nspname = 'public'
      and relation.relname = any (array[
        'profiles',
        'project_types',
        'project_subtypes',
        'patterns',
        'tutorials',
        'user_patterns',
        'user_tutorials',
        'history_items',
        'reviews',
        'inventory_items',
        'vendors',
        'inventory_item_vendors',
        'inventory_item_media',
        'user_stats'
      ])
      and has_table_privilege('anon', relation.oid, 'select')
  ),
  0,
  'anon has no SELECT privilege on any application table'
);

select extensions.is(
  (
    select count(*)::integer
    from pg_class as relation
    join pg_namespace as schema on schema.oid = relation.relnamespace
    where schema.nspname = 'public'
      and relation.relname = any (array[
        'profiles',
        'project_types',
        'project_subtypes',
        'patterns',
        'tutorials',
        'user_patterns',
        'user_tutorials',
        'history_items',
        'reviews',
        'inventory_items',
        'vendors',
        'inventory_item_vendors',
        'inventory_item_media',
        'user_stats'
      ])
      and has_table_privilege('anon', relation.oid, 'insert')
  ),
  0,
  'anon has no INSERT privilege on any application table'
);

select extensions.is(
  (
    select count(*)::integer
    from pg_class as relation
    join pg_namespace as schema on schema.oid = relation.relnamespace
    where schema.nspname = 'public'
      and relation.relname = any (array[
        'profiles',
        'project_types',
        'project_subtypes',
        'patterns',
        'tutorials',
        'user_patterns',
        'user_tutorials',
        'history_items',
        'reviews',
        'inventory_items',
        'vendors',
        'inventory_item_vendors',
        'inventory_item_media',
        'user_stats'
      ])
      and has_table_privilege('anon', relation.oid, 'update')
  ),
  0,
  'anon has no UPDATE privilege on any application table'
);

select extensions.is(
  (
    select count(*)::integer
    from pg_class as relation
    join pg_namespace as schema on schema.oid = relation.relnamespace
    where schema.nspname = 'public'
      and relation.relname = any (array[
        'profiles',
        'project_types',
        'project_subtypes',
        'patterns',
        'tutorials',
        'user_patterns',
        'user_tutorials',
        'history_items',
        'reviews',
        'inventory_items',
        'vendors',
        'inventory_item_vendors',
        'inventory_item_media',
        'user_stats'
      ])
      and has_table_privilege('anon', relation.oid, 'delete')
  ),
  0,
  'anon has no DELETE privilege on any application table'
);

select extensions.ok(
  not has_table_privilege('anon', 'public.public_profiles', 'select'),
  'anon cannot read the public-profile projection'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009001', true);

select extensions.is(
  (select count(*)::integer from public.profiles),
  1,
  'a user reads only their own full profile row'
);

select extensions.is(
  (
    select count(*)::integer
    from public.profiles
    where id = '00000000-0000-0000-0000-000000009002'
  ),
  0,
  'a user cannot read another profile through the base table'
);

select extensions.ok(
  has_table_privilege('authenticated', 'public.profiles', 'select')
    and has_column_privilege('authenticated', 'public.profiles', 'username', 'update')
    and has_column_privilege('authenticated', 'public.profiles', 'avatar_path', 'update')
    and not has_table_privilege('authenticated', 'public.profiles', 'insert')
    and not has_table_privilege('authenticated', 'public.profiles', 'delete')
    and not has_column_privilege('authenticated', 'public.profiles', 'is_anonymized', 'update')
    and not has_column_privilege('authenticated', 'public.profiles', 'id', 'update')
    and not has_column_privilege('authenticated', 'public.profiles', 'created_at', 'update')
    and not has_column_privilege('authenticated', 'public.profiles', 'updated_at', 'update'),
  'profile grants allow only owner-read and username/avatar updates'
);

select extensions.is(
  (
    select count(*)::integer
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'public_profiles'
  ),
  3,
  'the safe public-profile projection exposes only three columns'
);

select extensions.ok(
  has_function_privilege(
    'authenticated',
    'public.is_eligible_remix_source(uuid)',
    'execute'
  )
    and not has_function_privilege(
      'anon',
      'public.is_eligible_remix_source(uuid)',
      'execute'
    ),
  'only authenticated users can execute the narrow Remix-source validator'
);

select extensions.ok(
  exists (
    select 1
    from public.public_profiles
    where id = '00000000-0000-0000-0000-000000009003'
      and username = 'Anonymous User'
      and avatar_path is null
  ),
  'the public-profile projection masks anonymized identity and avatar'
);

select extensions.ok(
  exists (
    select 1
    from public.public_profiles
    where id = '00000000-0000-0000-0000-000000009001'
      and username = 'rls-test-a'
      and avatar_path = 'profiles/a.png'
  ),
  'the public-profile projection exposes approved attribution fields'
);

update public.profiles
set username = 'rls-test-a-updated',
    avatar_path = 'profiles/a-updated.png'
where id = '00000000-0000-0000-0000-000000009001';

select extensions.ok(
  exists (
    select 1
    from public.profiles
    where id = '00000000-0000-0000-0000-000000009001'
      and username = 'rls-test-a-updated'
      and avatar_path = 'profiles/a-updated.png'
  ),
  'a profile owner can update username and avatar path'
);

update public.profiles
set username = 'rls-test-b-changed'
where id = '00000000-0000-0000-0000-000000009002';

select extensions.is(
  (
    select username
    from public.public_profiles
    where id = '00000000-0000-0000-0000-000000009002'
  ),
  'rls-test-b-original',
  'a user cannot modify another profile'
);

select extensions.throws_ok(
  $query$
    update public.profiles
    set is_anonymized = true
    where id = '00000000-0000-0000-0000-000000009001'
  $query$,
  '42501',
  null,
  'a profile owner cannot set is_anonymized directly'
);

select extensions.throws_ok(
  $query$
    delete from public.profiles
    where id = '00000000-0000-0000-0000-000000009001'
  $query$,
  '42501',
  null,
  'ordinary users cannot delete profiles'
);

select extensions.is(
  (select count(*)::integer from public.project_types),
  1,
  'authenticated users can read all Project Types'
);

select extensions.is(
  (select count(*)::integer from public.project_subtypes),
  1,
  'authenticated users can read all Project Subtypes'
);

select extensions.ok(
  not has_table_privilege('authenticated', 'public.project_types', 'insert')
    and not has_table_privilege('authenticated', 'public.project_types', 'update')
    and not has_table_privilege('authenticated', 'public.project_types', 'delete')
    and not has_table_privilege('authenticated', 'public.project_subtypes', 'insert')
    and not has_table_privilege('authenticated', 'public.project_subtypes', 'update')
    and not has_table_privilege('authenticated', 'public.project_subtypes', 'delete'),
  'ordinary users cannot mutate Project Types or Subtypes'
);

select extensions.is(
  (select count(*)::integer from public.vendors),
  2,
  'authenticated users can read all Vendors'
);

select extensions.ok(
  not has_table_privilege('authenticated', 'public.vendors', 'insert')
    and not has_table_privilege('authenticated', 'public.vendors', 'update')
    and not has_table_privilege('authenticated', 'public.vendors', 'delete'),
  'ordinary users cannot mutate Vendors'
);

select extensions.is(
  (
    select count(*)::integer
    from public.patterns
    where id in (
      '00000000-0000-0000-0000-000000009203',
      '00000000-0000-0000-0000-000000009206',
      '00000000-0000-0000-0000-000000009207'
    )
  ),
  3,
  'eligible community Patterns and abandoned public Patterns are readable'
);

select extensions.is(
  (
    select count(*)::integer
    from public.patterns
    where id in (
      '00000000-0000-0000-0000-000000009202',
      '00000000-0000-0000-0000-000000009204',
      '00000000-0000-0000-0000-000000009205'
    )
  ),
  0,
  'Draft, Private, and archived Patterns owned by others are hidden'
);

select extensions.is(
  (
    select count(*)::integer
    from public.patterns
    where id = '00000000-0000-0000-0000-000000009201'
  ),
  1,
  'a creator can read their own Draft and Private Pattern'
);

insert into public.patterns (project_type_id, name, created_by)
values (
  '00000000-0000-0000-0000-000000009101',
  'rls-test-inserted-pattern',
  auth.uid()
);

select extensions.ok(
  exists (
    select 1
    from public.patterns
    where name = 'rls-test-inserted-pattern'
      and created_by = auth.uid()
      and publication_status = 'DRAFT'
      and visibility = 'PRIVATE'
      and author_abandoned_at is null
      and archived_at is null
      and archive_reason is null
  ),
  'a creator can insert only a self-owned Draft and Private Pattern'
);

select extensions.throws_ok(
  $query$
    insert into public.patterns (project_type_id, name, created_by)
    values (
      '00000000-0000-0000-0000-000000009101',
      'rls-test-foreign-pattern',
      '00000000-0000-0000-0000-000000009002'
    )
  $query$,
  '42501',
  null,
  'a user cannot insert a Pattern as another creator'
);

select extensions.throws_ok(
  $query$
    insert into public.patterns (
      project_type_id,
      name,
      created_by,
      publication_status
    )
    values (
      '00000000-0000-0000-0000-000000009101',
      'rls-test-published-pattern',
      auth.uid(),
      'PUBLISHED'
    )
  $query$,
  '42501',
  null,
  'a user cannot directly publish a Pattern on insert'
);

update public.patterns
set name = 'rls-test-a-draft-updated'
where id = '00000000-0000-0000-0000-000000009201';

select extensions.is(
  (
    select name
    from public.patterns
    where id = '00000000-0000-0000-0000-000000009201'
  ),
  'rls-test-a-draft-updated',
  'a Pattern owner can update ordinary content fields'
);

select extensions.ok(
  has_column_privilege('authenticated', 'public.patterns', 'name', 'update')
    and not has_column_privilege('authenticated', 'public.patterns', 'created_by', 'update')
    and not has_column_privilege('authenticated', 'public.patterns', 'remixed_from_pattern_id', 'update')
    and not has_column_privilege('authenticated', 'public.patterns', 'publication_status', 'update')
    and not has_column_privilege('authenticated', 'public.patterns', 'visibility', 'update')
    and not has_column_privilege('authenticated', 'public.patterns', 'author_abandoned_at', 'update')
    and not has_column_privilege('authenticated', 'public.patterns', 'archived_at', 'update')
    and not has_column_privilege('authenticated', 'public.patterns', 'archive_reason', 'update')
    and not has_column_privilege('authenticated', 'public.patterns', 'created_at', 'update')
    and not has_column_privilege('authenticated', 'public.patterns', 'updated_at', 'update')
    and not has_table_privilege('authenticated', 'public.patterns', 'delete'),
  'Pattern grants exclude lifecycle, moderation, identity, timestamps, and delete'
);

select extensions.ok(
  has_column_privilege('authenticated', 'public.patterns', 'created_by', 'insert')
    and not has_column_privilege('authenticated', 'public.patterns', 'publication_status', 'insert')
    and not has_column_privilege('authenticated', 'public.patterns', 'visibility', 'insert')
    and not has_column_privilege('authenticated', 'public.patterns', 'author_abandoned_at', 'insert')
    and not has_column_privilege('authenticated', 'public.patterns', 'archived_at', 'insert')
    and not has_column_privilege('authenticated', 'public.patterns', 'archive_reason', 'insert'),
  'Pattern inserts cannot set lifecycle, publication, or moderation fields'
);

update public.patterns
set name = 'rls-test-unauthorized-pattern-change'
where id = '00000000-0000-0000-0000-000000009203';

select extensions.is(
  (
    select name
    from public.patterns
    where id = '00000000-0000-0000-0000-000000009203'
  ),
  'rls-test-community-pattern',
  'another user cannot update a Pattern'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009002', true);

update public.patterns
set name = 'rls-test-abandoned-pattern-changed'
where id = '00000000-0000-0000-0000-000000009206';

select extensions.is(
  (
    select name
    from public.patterns
    where id = '00000000-0000-0000-0000-000000009206'
  ),
  'rls-test-abandoned-pattern',
  'an abandoned Pattern owner cannot edit it'
);

select extensions.is(
  (
    select count(*)::integer
    from public.patterns
    where id = '00000000-0000-0000-0000-000000009205'
  ),
  0,
  'an owner cannot read their archived Pattern'
);

select extensions.is(
  (
    select count(*)::integer
    from public.public_profiles
    where id = '00000000-0000-0000-0000-000000009002'
      and username = 'rls-test-b-original'
      and avatar_path = 'profiles/b-private.png'
  ),
  1,
  'content abandonment does not mask the creator profile projection'
);

select extensions.throws_ok(
  $query$
    update public.patterns
    set archived_at = now()
    where id = '00000000-0000-0000-0000-000000009203'
  $query$,
  '42501',
  null,
  'ordinary users cannot archive a Pattern'
);

select extensions.ok(
  not has_table_privilege('authenticated', 'public.patterns', 'delete'),
  'ordinary users cannot delete Patterns'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009001', true);

insert into public.patterns (
  project_type_id,
  name,
  created_by,
  remixed_from_pattern_id
)
values (
  '00000000-0000-0000-0000-000000009101',
  'rls-test-valid-remix',
  auth.uid(),
  '00000000-0000-0000-0000-000000009203'
);

select extensions.ok(
  exists (
    select 1
    from public.patterns
    where name = 'rls-test-valid-remix'
      and remixed_from_pattern_id = '00000000-0000-0000-0000-000000009203'
      and created_by = auth.uid()
  ),
  'a Pattern may be remixed from an eligible public Pattern owned by someone else'
);

select extensions.throws_ok(
  $query$
    insert into public.patterns (
      project_type_id,
      name,
      created_by,
      remixed_from_pattern_id
    )
    values (
      '00000000-0000-0000-0000-000000009101',
      'rls-test-owned-source-remix',
      auth.uid(),
      '00000000-0000-0000-0000-000000009207'
    )
  $query$,
  '42501',
  null,
  'a user cannot Remix their own Pattern through the current Remix path'
);

select extensions.throws_ok(
  $query$
    insert into public.patterns (
      project_type_id,
      name,
      created_by,
      remixed_from_pattern_id
    )
    values (
      '00000000-0000-0000-0000-000000009101',
      'rls-test-private-source-remix',
      auth.uid(),
      '00000000-0000-0000-0000-000000009204'
    )
  $query$,
  '42501',
  null,
  'a user cannot Remix a Private Pattern'
);

select extensions.throws_ok(
  $query$
    insert into public.patterns (
      project_type_id,
      name,
      created_by,
      remixed_from_pattern_id
    )
    values (
      '00000000-0000-0000-0000-000000009101',
      'rls-test-archived-source-remix',
      auth.uid(),
      '00000000-0000-0000-0000-000000009205'
    )
  $query$,
  '42501',
  null,
  'a user cannot Remix an archived Pattern'
);

select extensions.is(
  (
    select count(*)::integer
    from public.tutorials
    where id = '00000000-0000-0000-0000-000000009301'
  ),
  1,
  'eligible community Tutorials are readable'
);

select extensions.is(
  (
    select count(*)::integer
    from public.tutorials
    where id in (
      '00000000-0000-0000-0000-000000009302',
      '00000000-0000-0000-0000-000000009303',
      '00000000-0000-0000-0000-000000009304'
    )
  ),
  0,
  'Draft, Private, and archived Tutorials owned by others are hidden'
);

insert into public.tutorials (project_type_id, name, created_by)
values (
  '00000000-0000-0000-0000-000000009101',
  'rls-test-inserted-tutorial',
  auth.uid()
);

select extensions.ok(
  exists (
    select 1
    from public.tutorials
    where name = 'rls-test-inserted-tutorial'
      and created_by = auth.uid()
      and publication_status = 'DRAFT'
      and visibility = 'PRIVATE'
      and author_abandoned_at is null
      and archived_at is null
      and archive_reason is null
  ),
  'a creator can insert only a self-owned Draft and Private Tutorial'
);

select extensions.throws_ok(
  $query$
    insert into public.tutorials (project_type_id, name, created_by)
    values (
      '00000000-0000-0000-0000-000000009101',
      'rls-test-foreign-tutorial',
      '00000000-0000-0000-0000-000000009002'
    )
  $query$,
  '42501',
  null,
  'a user cannot insert a Tutorial as another creator'
);

select extensions.throws_ok(
  $query$
    insert into public.tutorials (
      project_type_id,
      name,
      created_by,
      publication_status
    )
    values (
      '00000000-0000-0000-0000-000000009101',
      'rls-test-published-tutorial',
      auth.uid(),
      'PUBLISHED'
    )
  $query$,
  '42501',
  null,
  'a user cannot directly publish a Tutorial on insert'
);

update public.tutorials
set name = 'rls-test-a-draft-tutorial-updated'
where id = '00000000-0000-0000-0000-000000009305';

select extensions.is(
  (
    select name
    from public.tutorials
    where id = '00000000-0000-0000-0000-000000009305'
  ),
  'rls-test-a-draft-tutorial-updated',
  'a Tutorial owner can update ordinary content fields'
);

select extensions.ok(
  not has_column_privilege('authenticated', 'public.tutorials', 'created_by', 'update')
    and not has_column_privilege('authenticated', 'public.tutorials', 'publication_status', 'update')
    and not has_column_privilege('authenticated', 'public.tutorials', 'visibility', 'update')
    and not has_column_privilege('authenticated', 'public.tutorials', 'author_abandoned_at', 'update')
    and not has_column_privilege('authenticated', 'public.tutorials', 'archived_at', 'update')
    and not has_column_privilege('authenticated', 'public.tutorials', 'archive_reason', 'update')
    and not has_column_privilege('authenticated', 'public.tutorials', 'created_at', 'update')
    and not has_column_privilege('authenticated', 'public.tutorials', 'updated_at', 'update')
    and not has_table_privilege('authenticated', 'public.tutorials', 'delete'),
  'Tutorial grants exclude lifecycle, moderation, identity, timestamps, and delete'
);

select extensions.ok(
  not has_column_privilege('authenticated', 'public.tutorials', 'publication_status', 'insert')
    and not has_column_privilege('authenticated', 'public.tutorials', 'visibility', 'insert')
    and not has_column_privilege('authenticated', 'public.tutorials', 'author_abandoned_at', 'insert')
    and not has_column_privilege('authenticated', 'public.tutorials', 'archived_at', 'insert')
    and not has_column_privilege('authenticated', 'public.tutorials', 'archive_reason', 'insert'),
  'Tutorial inserts cannot set lifecycle, publication, or moderation fields'
);

update public.tutorials
set name = 'rls-test-unauthorized-tutorial-change'
where id = '00000000-0000-0000-0000-000000009301';

select extensions.is(
  (
    select name
    from public.tutorials
    where id = '00000000-0000-0000-0000-000000009301'
  ),
  'rls-test-community-tutorial',
  'another user cannot update a Tutorial'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009002', true);

update public.tutorials
set name = 'rls-test-abandoned-tutorial-changed'
where id = '00000000-0000-0000-0000-000000009306';

select extensions.is(
  (
    select name
    from public.tutorials
    where id = '00000000-0000-0000-0000-000000009306'
  ),
  'rls-test-abandoned-tutorial',
  'an abandoned Tutorial owner cannot edit it'
);

select extensions.is(
  (
    select count(*)::integer
    from public.tutorials
    where id = '00000000-0000-0000-0000-000000009304'
  ),
  0,
  'an owner cannot read their archived Tutorial'
);

select extensions.ok(
  not has_table_privilege('authenticated', 'public.tutorials', 'delete'),
  'ordinary users cannot delete Tutorials'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009001', true);

select extensions.is(
  (
    select count(*)::integer
    from public.user_patterns
  ),
  1,
  'a user reads only their own Pattern state'
);

select extensions.is(
  (
    select count(*)::integer
    from public.user_tutorials
  ),
  1,
  'a user reads only their own Tutorial state'
);

select extensions.ok(
  not has_table_privilege('authenticated', 'public.user_patterns', 'insert')
    and not has_table_privilege('authenticated', 'public.user_patterns', 'update')
    and not has_table_privilege('authenticated', 'public.user_patterns', 'delete')
    and not has_table_privilege('authenticated', 'public.user_tutorials', 'insert')
    and not has_table_privilege('authenticated', 'public.user_tutorials', 'update')
    and not has_table_privilege('authenticated', 'public.user_tutorials', 'delete'),
  'ordinary clients cannot directly mutate Pattern or Tutorial state'
);

select extensions.is(
  (
    select count(*)::integer
    from public.history_items
    where pattern_id is not null
  ),
  1,
  'History shows caller-owned Pattern occurrences but excludes archived sources'
);

select extensions.is(
  (
    select count(*)::integer
    from public.history_items
    where tutorial_id is not null
  ),
  1,
  'History shows caller-owned Tutorial occurrences but excludes archived sources'
);

select extensions.ok(
  not has_table_privilege('authenticated', 'public.history_items', 'insert')
    and not has_table_privilege('authenticated', 'public.history_items', 'update')
    and not has_table_privilege('authenticated', 'public.history_items', 'delete'),
  'ordinary clients cannot directly mutate History'
);

select extensions.is(
  (
    select count(*)::integer
    from public.reviews
    where review_text in (
      'rls-test-public-review',
      'rls-test-public-tutorial-review'
    )
  ),
  2,
  'Reviews on eligible public Patterns and Tutorials are readable'
);

select extensions.is(
  (
    select count(*)::integer
    from public.reviews
    where review_text in (
      'rls-test-draft-review',
      'rls-test-archived-review',
      'rls-test-archived-tutorial-review'
    )
  ),
  0,
  'Draft and archived-content Reviews are hidden, including from their author'
);

insert into public.reviews (user_id, pattern_id, rating, review_text)
values (
  auth.uid(),
  '00000000-0000-0000-0000-000000009203',
  4.0,
  'rls-test-new-author-review'
);

select extensions.is(
  (
    select count(*)::integer
    from public.reviews
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009203'
      and review_text = 'rls-test-new-author-review'
  ),
  1,
  'a user can create a Review as themselves for eligible content'
);

select extensions.throws_ok(
  $query$
    insert into public.reviews (user_id, pattern_id, rating)
    values (
      '00000000-0000-0000-0000-000000009002',
      '00000000-0000-0000-0000-000000009203',
      4.0
    )
  $query$,
  '42501',
  null,
  'a user cannot create a Review as another user'
);

select extensions.throws_ok(
  $query$
    insert into public.reviews (user_id, pattern_id, rating)
    values (
      auth.uid(),
      '00000000-0000-0000-0000-000000009202',
      4.0
    )
  $query$,
  '42501',
  null,
  'a user cannot Review Draft or otherwise ineligible content'
);

update public.reviews
set rating = 4.5,
    review_text = 'rls-test-updated-author-review'
where user_id = auth.uid()
  and pattern_id = '00000000-0000-0000-0000-000000009203'
  and review_text = 'rls-test-new-author-review';

select extensions.ok(
  exists (
    select 1
    from public.reviews
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009203'
      and rating = 4.5
      and review_text = 'rls-test-updated-author-review'
  ),
  'a Review author can update rating and review text'
);

select extensions.ok(
  has_column_privilege('authenticated', 'public.reviews', 'rating', 'update')
    and has_column_privilege('authenticated', 'public.reviews', 'review_text', 'update')
    and has_column_privilege('authenticated', 'public.reviews', 'image_path', 'update')
    and not has_column_privilege('authenticated', 'public.reviews', 'id', 'update')
    and not has_column_privilege('authenticated', 'public.reviews', 'user_id', 'update')
    and not has_column_privilege('authenticated', 'public.reviews', 'pattern_id', 'update')
    and not has_column_privilege('authenticated', 'public.reviews', 'tutorial_id', 'update')
    and not has_column_privilege('authenticated', 'public.reviews', 'created_at', 'update')
    and not has_column_privilege('authenticated', 'public.reviews', 'updated_at', 'update'),
  'Review grants permit only rating, review-text, and image-path updates'
);

select extensions.throws_ok(
  $query$
    update public.reviews
    set pattern_id = '00000000-0000-0000-0000-000000009207'
    where user_id = auth.uid()
      and review_text = 'rls-test-updated-author-review'
  $query$,
  '42501',
  null,
  'a Review author cannot change its target'
);

select extensions.ok(
  not has_table_privilege('authenticated', 'public.reviews', 'insert')
    and has_table_privilege('authenticated', 'public.reviews', 'delete'),
  'Review privileges expose only authorized insert and delete operations'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009002', true);

update public.reviews
set rating = 1.0
where user_id = '00000000-0000-0000-0000-000000009001'
  and review_text = 'rls-test-updated-author-review';

delete from public.reviews
where user_id = '00000000-0000-0000-0000-000000009001'
  and review_text = 'rls-test-updated-author-review';

select extensions.ok(
  exists (
    select 1
    from public.reviews
    where user_id = '00000000-0000-0000-0000-000000009001'
      and review_text = 'rls-test-updated-author-review'
      and rating = 4.5
  ),
  'another user cannot edit or delete a Review'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009001', true);

delete from public.reviews
where user_id = auth.uid()
  and review_text = 'rls-test-updated-author-review';

select extensions.is(
  (
    select count(*)::integer
    from public.reviews
    where user_id = auth.uid()
      and review_text = 'rls-test-updated-author-review'
  ),
  0,
  'a Review author can delete their own Review'
);

select extensions.is(
  (
    select count(*)::integer
    from public.inventory_items
  ),
  1,
  'an Inventory owner reads only their own items'
);

insert into public.inventory_items (user_id, name)
values (auth.uid(), 'rls-test-inventory-created');

select extensions.is(
  (
    select count(*)::integer
    from public.inventory_items
    where name = 'rls-test-inventory-created'
  ),
  1,
  'an Inventory owner can insert an item as themselves'
);

update public.inventory_items
set name = 'rls-test-inventory-updated'
where name = 'rls-test-inventory-created';

select extensions.is(
  (
    select count(*)::integer
    from public.inventory_items
    where name = 'rls-test-inventory-updated'
  ),
  1,
  'an Inventory owner can update their item'
);

delete from public.inventory_items
where name = 'rls-test-inventory-updated';

select extensions.is(
  (
    select count(*)::integer
    from public.inventory_items
    where name = 'rls-test-inventory-updated'
  ),
  0,
  'an Inventory owner can delete their item'
);

select extensions.throws_ok(
  $query$
    insert into public.inventory_items (user_id, name)
    values (
      '00000000-0000-0000-0000-000000009002',
      'rls-test-inventory-foreign-insert'
    )
  $query$,
  '42501',
  null,
  'an Inventory owner cannot insert an item for another user'
);

update public.inventory_items
set name = 'rls-test-cross-user-update'
where id = '00000000-0000-0000-0000-000000009402';

delete from public.inventory_items
where id = '00000000-0000-0000-0000-000000009402';

select extensions.is(
  (
    select count(*)::integer
    from public.inventory_items
    where id = '00000000-0000-0000-0000-000000009402'
  ),
  0,
  'an Inventory owner cannot read an item owned by another user'
);

reset role;

select extensions.ok(
  exists (
    select 1
    from public.inventory_items
    where id = '00000000-0000-0000-0000-000000009402'
      and user_id = '00000000-0000-0000-0000-000000009002'
      and name = 'rls-test-b-inventory'
  ),
  'cross-user Inventory reads, updates, and deletes are denied'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009001', true);

select extensions.ok(
  not has_column_privilege('authenticated', 'public.inventory_items', 'id', 'update')
    and not has_column_privilege('authenticated', 'public.inventory_items', 'user_id', 'update')
    and not has_column_privilege('authenticated', 'public.inventory_items', 'created_at', 'update')
    and not has_column_privilege('authenticated', 'public.inventory_items', 'updated_at', 'update'),
  'Inventory owners cannot reassign identity, ownership, or timestamps'
);

insert into public.inventory_item_vendors (inventory_item_id, vendor_id)
values (
  '00000000-0000-0000-0000-000000009401',
  '00000000-0000-0000-0000-000000009412'
);

select extensions.is(
  (
    select count(*)::integer
    from public.inventory_item_vendors
    where inventory_item_id = '00000000-0000-0000-0000-000000009401'
  ),
  1,
  'an Inventory owner can add a Vendor association to their item'
);

delete from public.inventory_item_vendors
where inventory_item_id = '00000000-0000-0000-0000-000000009401'
  and vendor_id = '00000000-0000-0000-0000-000000009412';

select extensions.is(
  (
    select count(*)::integer
    from public.inventory_item_vendors
    where inventory_item_id = '00000000-0000-0000-0000-000000009401'
  ),
  0,
  'an Inventory owner can remove a Vendor association'
);

select extensions.is(
  (
    select count(*)::integer
    from public.inventory_item_vendors
    where inventory_item_id = '00000000-0000-0000-0000-000000009402'
  ),
  0,
  'cross-user Vendor associations are hidden'
);

select extensions.ok(
  not has_table_privilege('authenticated', 'public.inventory_item_vendors', 'update')
    and has_column_privilege('authenticated', 'public.inventory_item_vendors', 'inventory_item_id', 'insert')
    and has_column_privilege('authenticated', 'public.inventory_item_vendors', 'vendor_id', 'insert')
    and has_table_privilege('authenticated', 'public.inventory_item_vendors', 'delete'),
  'Vendor associations use delete-and-insert rather than UPDATE'
);

select extensions.throws_ok(
  $query$
    insert into public.inventory_item_vendors (inventory_item_id, vendor_id)
    values (
      '00000000-0000-0000-0000-000000009402',
      '00000000-0000-0000-0000-000000009412'
    )
  $query$,
  '42501',
  null,
  'an Inventory owner cannot add an association to an item owned by another user'
);

delete from public.inventory_item_vendors
where inventory_item_id = '00000000-0000-0000-0000-000000009402'
  and vendor_id = '00000000-0000-0000-0000-000000009411';

reset role;

select extensions.ok(
  exists (
    select 1
    from public.inventory_item_vendors
    where inventory_item_id = '00000000-0000-0000-0000-000000009402'
      and vendor_id = '00000000-0000-0000-0000-000000009411'
  ),
  'an Inventory owner cannot delete a Vendor association on an item owned by someone else'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009001', true);

insert into public.inventory_item_media (inventory_item_id, storage_path, display_order)
values (
  '00000000-0000-0000-0000-000000009401',
  'rls-test-a-media.png',
  0
);

select extensions.is(
  (
    select count(*)::integer
    from public.inventory_item_media
    where storage_path = 'rls-test-a-media.png'
  ),
  1,
  'an Inventory owner can insert and read their media metadata'
);

update public.inventory_item_media
set storage_path = 'rls-test-a-media-updated.png'
where storage_path = 'rls-test-a-media.png';

select extensions.is(
  (
    select count(*)::integer
    from public.inventory_item_media
    where storage_path = 'rls-test-a-media-updated.png'
  ),
  1,
  'an Inventory owner can update their media metadata'
);

delete from public.inventory_item_media
where storage_path = 'rls-test-a-media-updated.png';

select extensions.is(
  (
    select count(*)::integer
    from public.inventory_item_media
    where storage_path = 'rls-test-a-media-updated.png'
  ),
  0,
  'an Inventory owner can delete their media metadata'
);

select extensions.is(
  (
    select count(*)::integer
    from public.inventory_item_media
    where id = '00000000-0000-0000-0000-000000009421'
  ),
  0,
  'cross-user media metadata is hidden'
);

select extensions.throws_ok(
  $query$
    insert into public.inventory_item_media (inventory_item_id, storage_path)
    values (
      '00000000-0000-0000-0000-000000009402',
      'rls-test-cross-user-media.png'
    )
  $query$,
  '42501',
  null,
  'an Inventory owner cannot insert media for an item owned by another user'
);

update public.inventory_item_media
set storage_path = 'rls-test-cross-user-media-updated.png'
where id = '00000000-0000-0000-0000-000000009421';

delete from public.inventory_item_media
where id = '00000000-0000-0000-0000-000000009421';

reset role;

select extensions.ok(
  exists (
    select 1
    from public.inventory_item_media
    where id = '00000000-0000-0000-0000-000000009421'
      and storage_path = 'rls-test-b-media.png'
  ),
  'an Inventory owner cannot update or delete media metadata for an item owned by someone else'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009001', true);

select extensions.ok(
  not has_column_privilege('authenticated', 'public.inventory_item_media', 'id', 'update')
    and not has_column_privilege('authenticated', 'public.inventory_item_media', 'inventory_item_id', 'update')
    and not has_column_privilege('authenticated', 'public.inventory_item_media', 'created_at', 'update'),
  'media metadata owners cannot change identity, parent, or timestamps'
);

select extensions.is(
  (select daily_streak from public.user_stats),
  2,
  'a user reads only their own Stats row'
);

select extensions.ok(
  not has_table_privilege('authenticated', 'public.user_stats', 'insert')
    and not has_table_privilege('authenticated', 'public.user_stats', 'update')
    and not has_table_privilege('authenticated', 'public.user_stats', 'delete'),
  'ordinary clients cannot directly mutate Stats'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009002', true);

select extensions.is(
  (
    select count(*)::integer
    from public.user_patterns
  ),
  1,
  'a second user reads only their own Pattern state'
);

select extensions.is(
  (
    select count(*)::integer
    from public.history_items
    where pattern_id is not null
  ),
  1,
  'a second user reads only their own History'
);

select extensions.is(
  (
    select count(*)::integer
    from public.user_stats
  ),
  1,
  'a second user reads only their own Stats'
);

select extensions.ok(
  exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and not is_anonymized
      and username = 'rls-test-b-original'
  ),
  'a profile owner can read their full profile'
);

select * from extensions.finish();

rollback;
