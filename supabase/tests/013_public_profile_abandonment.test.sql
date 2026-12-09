begin;

select extensions.no_plan();

insert into auth.users (id, aud, role, email)
values
  (
    '00000000-0000-0000-0000-000000009301',
    'authenticated',
    'authenticated',
    'profile-abandonment-a@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-000000009302',
    'authenticated',
    'authenticated',
    'profile-abandonment-b@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-000000009303',
    'authenticated',
    'authenticated',
    'profile-abandonment-c@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-000000009304',
    'authenticated',
    'authenticated',
    'profile-abandonment-d@example.invalid'
  );

insert into public.profiles (id, username, avatar_path, is_anonymized)
values
  (
    '00000000-0000-0000-0000-000000009301',
    'abandonment-owner',
    'avatars/abandonment-owner.png',
    false
  ),
  (
    '00000000-0000-0000-0000-000000009302',
    'active-content-owner',
    'avatars/active-content-owner.png',
    false
  ),
  (
    '00000000-0000-0000-0000-000000009303',
    'globally-anonymized-owner',
    'avatars/globally-anonymized-owner.png',
    true
  ),
  (
    '00000000-0000-0000-0000-000000009304',
    'tutorial-abandonment-owner',
    'avatars/tutorial-abandonment-owner.png',
    false
  );

insert into public.project_types (id, name)
values ('00000000-0000-0000-0000-000000009311', 'profile-abandonment-type');

insert into public.patterns (
  id,
  project_type_id,
  name,
  created_by,
  publication_status,
  visibility,
  author_abandoned_at
)
values
  (
    '00000000-0000-0000-0000-000000009321',
    '00000000-0000-0000-0000-000000009311',
    'abandonment-owner-active-pattern',
    '00000000-0000-0000-0000-000000009301',
    'PUBLISHED',
    'PUBLIC',
    null
  ),
  (
    '00000000-0000-0000-0000-000000009322',
    '00000000-0000-0000-0000-000000009311',
    'abandonment-owner-abandoned-pattern',
    '00000000-0000-0000-0000-000000009301',
    'PUBLISHED',
    'PUBLIC',
    now()
  ),
  (
    '00000000-0000-0000-0000-000000009323',
    '00000000-0000-0000-0000-000000009311',
    'active-content-owner-pattern',
    '00000000-0000-0000-0000-000000009302',
    'PUBLISHED',
    'PUBLIC',
    null
  ),
  (
    '00000000-0000-0000-0000-000000009324',
    '00000000-0000-0000-0000-000000009311',
    'globally-anonymized-owner-pattern',
    '00000000-0000-0000-0000-000000009303',
    'PUBLISHED',
    'PUBLIC',
    null
  );

insert into public.tutorials (
  id,
  project_type_id,
  name,
  created_by,
  publication_status,
  visibility,
  author_abandoned_at
)
values
  (
    '00000000-0000-0000-0000-000000009331',
    '00000000-0000-0000-0000-000000009311',
    'abandonment-owner-active-tutorial',
    '00000000-0000-0000-0000-000000009301',
    'PUBLISHED',
    'PUBLIC',
    null
  ),
  (
    '00000000-0000-0000-0000-000000009332',
    '00000000-0000-0000-0000-000000009311',
    'tutorial-abandonment-owner-active-tutorial',
    '00000000-0000-0000-0000-000000009304',
    'PUBLISHED',
    'PUBLIC',
    null
  ),
  (
    '00000000-0000-0000-0000-000000009333',
    '00000000-0000-0000-0000-000000009311',
    'tutorial-abandonment-owner-abandoned-tutorial',
    '00000000-0000-0000-0000-000000009304',
    'PUBLISHED',
    'PUBLIC',
    now()
  );

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009302', true);

select extensions.ok(
  exists (
    select 1
    from public.public_profiles
    where id = '00000000-0000-0000-0000-000000009303'
      and username = 'Anonymous User'
      and avatar_path is null
  ),
  'a globally anonymized profile is masked'
);

select extensions.ok(
  exists (
    select 1
    from public.public_profiles
    where id = '00000000-0000-0000-0000-000000009302'
      and username = 'active-content-owner'
      and avatar_path = 'avatars/active-content-owner.png'
  ),
  'a normal profile without abandoned content is not masked'
);

select extensions.ok(
  exists (
    select 1
    from public.public_profiles
    where id = '00000000-0000-0000-0000-000000009301'
      and username = 'abandonment-owner'
      and avatar_path = 'avatars/abandonment-owner.png'
  ),
  'abandoning a Pattern does not globally mask the creator profile'
);

select extensions.is(
  (
    select case
      when content.author_abandoned_at is not null then 'Anonymous User'
      else creator.username
    end
    from public.patterns as content
    join public.public_profiles as creator on creator.id = content.created_by
    where content.id = '00000000-0000-0000-0000-000000009321'
  ),
  'abandonment-owner',
  'an active Pattern retains normal creator attribution'
);

select extensions.is(
  (
    select case
      when content.author_abandoned_at is not null then 'Anonymous User'
      else creator.username
    end
    from public.patterns as content
    join public.public_profiles as creator on creator.id = content.created_by
    where content.id = '00000000-0000-0000-0000-000000009322'
  ),
  'Anonymous User',
  'an abandoned Pattern is represented as Anonymous User using its row flag'
);

select extensions.ok(
  exists (
    select 1
    from public.patterns as content
    join public.public_profiles as creator on creator.id = content.created_by
    where content.id = '00000000-0000-0000-0000-000000009322'
      and content.created_by = '00000000-0000-0000-0000-000000009301'
      and content.author_abandoned_at is not null
      and creator.username = 'abandonment-owner'
  ),
  'eligible content and the safe profile projection expose the fields needed for per-item attribution'
);

select extensions.is(
  (
    select case
      when content.author_abandoned_at is not null then 'Anonymous User'
      else creator.username
    end
    from public.tutorials as content
    join public.public_profiles as creator on creator.id = content.created_by
    where content.id = '00000000-0000-0000-0000-000000009331'
  ),
  'abandonment-owner',
  'the same creator active Tutorial retains normal attribution'
);

select extensions.is(
  (
    select case
      when content.author_abandoned_at is not null then 'Anonymous User'
      else creator.username
    end
    from public.tutorials as content
    join public.public_profiles as creator on creator.id = content.created_by
    where content.id = '00000000-0000-0000-0000-000000009333'
  ),
  'Anonymous User',
  'an abandoned Tutorial is anonymized at its own attribution layer'
);

select extensions.ok(
  exists (
    select 1
    from public.public_profiles
    where id = '00000000-0000-0000-0000-000000009304'
      and username = 'tutorial-abandonment-owner'
      and avatar_path = 'avatars/tutorial-abandonment-owner.png'
  ),
  'abandoning a Tutorial does not globally mask the creator profile'
);

select extensions.is(
  (
    select count(*)::integer
    from public.profiles
    where id = '00000000-0000-0000-0000-000000009301'
  ),
  0,
  'cross-user private profile reads remain blocked'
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
      and (
        has_table_privilege('anon', relation.oid, 'select')
        or has_table_privilege('anon', relation.oid, 'insert')
        or has_table_privilege('anon', relation.oid, 'update')
        or has_table_privilege('anon', relation.oid, 'delete')
      )
  ),
  0,
  'anon remains unable to access application tables'
);

select extensions.ok(
  not has_table_privilege('anon', 'public.public_profiles', 'select'),
  'anon remains unable to access the public-profile projection'
);

select * from extensions.finish();

rollback;
