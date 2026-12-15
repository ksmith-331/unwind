begin;

select extensions.no_plan();

insert into auth.users (id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000009701', 'authenticated', 'authenticated', 'readmodel-author@example.invalid'),
  ('00000000-0000-0000-0000-000000009702', 'authenticated', 'authenticated', 'readmodel-viewer@example.invalid'),
  ('00000000-0000-0000-0000-000000009703', 'authenticated', 'authenticated', 'readmodel-anonymized@example.invalid'),
  ('00000000-0000-0000-0000-000000009704', 'authenticated', 'authenticated', 'readmodel-other@example.invalid');

insert into public.profiles (id, username, avatar_path, is_anonymized)
values
  ('00000000-0000-0000-0000-000000009701', 'readmodel-author', 'avatars/readmodel-author.png', false),
  ('00000000-0000-0000-0000-000000009702', 'readmodel-viewer', null, false),
  ('00000000-0000-0000-0000-000000009703', 'readmodel-anonymized', 'avatars/readmodel-anonymized.png', true),
  ('00000000-0000-0000-0000-000000009704', 'readmodel-other', null, false);

insert into public.project_types (id, name)
values ('00000000-0000-0000-0000-000000009711', 'read-model-type');

insert into public.patterns (
  id, project_type_id, name, created_by, publication_status, visibility,
  author_abandoned_at, archived_at
)
values
  ('00000000-0000-0000-0000-000000009721', '00000000-0000-0000-0000-000000009711', 'active-pattern', '00000000-0000-0000-0000-000000009701', 'PUBLISHED', 'PUBLIC', null, null),
  ('00000000-0000-0000-0000-000000009722', '00000000-0000-0000-0000-000000009711', 'abandoned-pattern', '00000000-0000-0000-0000-000000009701', 'PUBLISHED', 'PUBLIC', now(), null),
  ('00000000-0000-0000-0000-000000009723', '00000000-0000-0000-0000-000000009711', 'anonymized-owner-pattern', '00000000-0000-0000-0000-000000009703', 'PUBLISHED', 'PUBLIC', null, null),
  ('00000000-0000-0000-0000-000000009724', '00000000-0000-0000-0000-000000009711', 'private-draft-pattern', '00000000-0000-0000-0000-000000009701', 'DRAFT', 'PRIVATE', null, null),
  ('00000000-0000-0000-0000-000000009725', '00000000-0000-0000-0000-000000009711', 'archived-pattern', '00000000-0000-0000-0000-000000009701', 'PUBLISHED', 'PUBLIC', null, now()),
  ('00000000-0000-0000-0000-000000009726', '00000000-0000-0000-0000-000000009711', 'other-private-pattern', '00000000-0000-0000-0000-000000009704', 'DRAFT', 'PRIVATE', null, null);

insert into public.tutorials (
  id, project_type_id, name, created_by, publication_status, visibility,
  author_abandoned_at, archived_at
)
values
  ('00000000-0000-0000-0000-000000009731', '00000000-0000-0000-0000-000000009711', 'active-tutorial', '00000000-0000-0000-0000-000000009701', 'PUBLISHED', 'PUBLIC', null, null),
  ('00000000-0000-0000-0000-000000009732', '00000000-0000-0000-0000-000000009711', 'abandoned-tutorial', '00000000-0000-0000-0000-000000009701', 'PUBLISHED', 'PUBLIC', now(), null),
  ('00000000-0000-0000-0000-000000009733', '00000000-0000-0000-0000-000000009711', 'anonymized-owner-tutorial', '00000000-0000-0000-0000-000000009703', 'PUBLISHED', 'PUBLIC', null, null),
  ('00000000-0000-0000-0000-000000009734', '00000000-0000-0000-0000-000000009711', 'private-draft-tutorial', '00000000-0000-0000-0000-000000009701', 'DRAFT', 'PRIVATE', null, null),
  ('00000000-0000-0000-0000-000000009735', '00000000-0000-0000-0000-000000009711', 'archived-tutorial', '00000000-0000-0000-0000-000000009701', 'PUBLISHED', 'PUBLIC', null, now()),
  ('00000000-0000-0000-0000-000000009736', '00000000-0000-0000-0000-000000009711', 'other-private-tutorial', '00000000-0000-0000-0000-000000009704', 'DRAFT', 'PRIVATE', null, null);

-- Ratings 4.0, 5.0 and 4.5 average to 4.50 on the active Pattern.
insert into public.reviews (user_id, pattern_id, tutorial_id, rating)
values
  ('00000000-0000-0000-0000-000000009702', '00000000-0000-0000-0000-000000009721', null, 4.0),
  ('00000000-0000-0000-0000-000000009703', '00000000-0000-0000-0000-000000009721', null, 5.0),
  ('00000000-0000-0000-0000-000000009704', '00000000-0000-0000-0000-000000009721', null, 4.5),
  ('00000000-0000-0000-0000-000000009702', '00000000-0000-0000-0000-000000009725', null, 5.0),
  ('00000000-0000-0000-0000-000000009702', null, '00000000-0000-0000-0000-000000009731', 3.0),
  ('00000000-0000-0000-0000-000000009703', null, '00000000-0000-0000-0000-000000009731', 4.0),
  ('00000000-0000-0000-0000-000000009702', null, '00000000-0000-0000-0000-000000009735', 5.0);

-- No email or Auth metadata columns on any new read model.
select extensions.is(
  (
    select count(*)::integer
    from information_schema.columns
    where table_schema = 'public'
      and table_name in (
        'pattern_author_display',
        'tutorial_author_display',
        'pattern_review_summaries',
        'tutorial_review_summaries'
      )
      and column_name ~* 'email|auth|metadata|phone'
  ),
  0,
  'new read models expose no email or Auth metadata columns'
);

select extensions.ok(
  not has_table_privilege('anon', 'public.pattern_author_display', 'SELECT')
  and not has_table_privilege('anon', 'public.tutorial_author_display', 'SELECT')
  and not has_table_privilege('anon', 'public.pattern_review_summaries', 'SELECT')
  and not has_table_privilege('anon', 'public.tutorial_review_summaries', 'SELECT'),
  'anon cannot read the new read models'
);

select extensions.ok(
  not has_table_privilege('authenticated', 'public.pattern_author_display', 'INSERT')
  and not has_table_privilege('authenticated', 'public.pattern_review_summaries', 'UPDATE'),
  'authenticated cannot write the new read models'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009702', true);

-- Author display
select extensions.is(
  (select username from public.pattern_author_display where pattern_id = '00000000-0000-0000-0000-000000009721'),
  'readmodel-author',
  'an active Pattern author shows the public username'
);

select extensions.is(
  (select avatar_path from public.pattern_author_display where pattern_id = '00000000-0000-0000-0000-000000009721'),
  'avatars/readmodel-author.png',
  'an active Pattern author shows the avatar path'
);

select extensions.ok(
  (
    select creator_id = '00000000-0000-0000-0000-000000009701' and not is_anonymous
    from public.pattern_author_display
    where pattern_id = '00000000-0000-0000-0000-000000009721'
  ),
  'an active Pattern author exposes creator_id and is_anonymous = false'
);

select extensions.ok(
  (
    select username = 'Anonymous User'
      and avatar_path is null
      and creator_id is null
      and is_anonymous
    from public.pattern_author_display
    where pattern_id = '00000000-0000-0000-0000-000000009722'
  ),
  'an abandoned Pattern is Anonymous User without retained username, avatar, or creator_id'
);

select extensions.ok(
  (
    select username = 'Anonymous User'
      and avatar_path is null
      and creator_id is null
      and is_anonymous
    from public.pattern_author_display
    where pattern_id = '00000000-0000-0000-0000-000000009723'
  ),
  'a Pattern by an anonymized profile is Anonymous User'
);

select extensions.is(
  (select username from public.tutorial_author_display where tutorial_id = '00000000-0000-0000-0000-000000009731'),
  'readmodel-author',
  'an active Tutorial author shows the public username'
);

select extensions.ok(
  (
    select username = 'Anonymous User' and avatar_path is null and creator_id is null and is_anonymous
    from public.tutorial_author_display
    where tutorial_id = '00000000-0000-0000-0000-000000009732'
  ),
  'an abandoned Tutorial is Anonymous User'
);

select extensions.ok(
  (
    select username = 'Anonymous User' and is_anonymous
    from public.tutorial_author_display
    where tutorial_id = '00000000-0000-0000-0000-000000009733'
  ),
  'a Tutorial by an anonymized profile is Anonymous User'
);

select extensions.is(
  (
    select count(*)::integer
    from public.pattern_author_display
    where pattern_id in (
      '00000000-0000-0000-0000-000000009724',
      '00000000-0000-0000-0000-000000009725',
      '00000000-0000-0000-0000-000000009726'
    )
  ),
  0,
  'unreadable Pattern drafts, archived content, and other users private content leak no author row'
);

select extensions.is(
  (
    select count(*)::integer
    from public.tutorial_author_display
    where tutorial_id in (
      '00000000-0000-0000-0000-000000009734',
      '00000000-0000-0000-0000-000000009735',
      '00000000-0000-0000-0000-000000009736'
    )
  ),
  0,
  'unreadable Tutorial drafts, archived content, and other users private content leak no author row'
);

-- Review aggregates
select extensions.ok(
  (
    select review_count = 3 and average_rating = 4.50
    from public.pattern_review_summaries
    where pattern_id = '00000000-0000-0000-0000-000000009721'
  ),
  'readable Pattern aggregate has the correct count and average'
);

select extensions.ok(
  (
    select review_count = 2 and average_rating = 3.50
    from public.tutorial_review_summaries
    where tutorial_id = '00000000-0000-0000-0000-000000009731'
  ),
  'readable Tutorial aggregate has the correct count and average'
);

select extensions.ok(
  (
    select review_count = 0 and average_rating is null
    from public.pattern_review_summaries
    where pattern_id = '00000000-0000-0000-0000-000000009722'
  ),
  'a zero-review Pattern returns count 0 and NULL average'
);

select extensions.ok(
  (
    select review_count = 0 and average_rating is null
    from public.tutorial_review_summaries
    where tutorial_id = '00000000-0000-0000-0000-000000009732'
  ),
  'a zero-review Tutorial returns count 0 and NULL average'
);

select extensions.is(
  (
    select count(*)::integer
    from public.pattern_review_summaries
    where pattern_id in (
      '00000000-0000-0000-0000-000000009724',
      '00000000-0000-0000-0000-000000009725',
      '00000000-0000-0000-0000-000000009726'
    )
  ),
  0,
  'no Pattern aggregate leaks for another users private, draft, or archived content'
);

select extensions.is(
  (
    select count(*)::integer
    from public.tutorial_review_summaries
    where tutorial_id in (
      '00000000-0000-0000-0000-000000009734',
      '00000000-0000-0000-0000-000000009735',
      '00000000-0000-0000-0000-000000009736'
    )
  ),
  0,
  'no Tutorial aggregate leaks for another users private, draft, or archived content'
);

-- The owner can read their own private draft summary and author row.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009701', true);

select extensions.ok(
  (
    select review_count = 0 and average_rating is null
    from public.pattern_review_summaries
    where pattern_id = '00000000-0000-0000-0000-000000009724'
  )
  and exists (
    select 1 from public.pattern_author_display
    where pattern_id = '00000000-0000-0000-0000-000000009724'
      and username = 'readmodel-author'
  ),
  'the owner can read their own private draft through the read models'
);

-- Abandoned content (rows 9722 / 9732 were created abandoned above)
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009701', true);

update public.patterns
set name = 'renamed-after-abandonment'
where id = '00000000-0000-0000-0000-000000009722';

select extensions.is(
  (select name from public.patterns where id = '00000000-0000-0000-0000-000000009722'),
  'abandoned-pattern',
  'the former creator cannot edit abandoned Patterns'
);

update public.tutorials
set name = 'renamed-after-abandonment'
where id = '00000000-0000-0000-0000-000000009732';

select extensions.is(
  (select name from public.tutorials where id = '00000000-0000-0000-0000-000000009732'),
  'abandoned-tutorial',
  'the former creator cannot edit abandoned Tutorials'
);

select extensions.throws_ok(
  $$ update public.patterns
     set author_abandoned_at = now()
     where id = '00000000-0000-0000-0000-000000009721' $$,
  '42501',
  null,
  'ordinary clients cannot write author_abandoned_at'
);

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000009702', true);

select extensions.ok(
  exists (
    select 1
    from public.patterns
    where id = '00000000-0000-0000-0000-000000009722'
      and created_by = '00000000-0000-0000-0000-000000009701'
      and author_abandoned_at is not null
  )
  and exists (
    select 1
    from public.tutorials
    where id = '00000000-0000-0000-0000-000000009732'
      and created_by = '00000000-0000-0000-0000-000000009701'
      and author_abandoned_at is not null
  ),
  'abandoned published content stays stored and readable with created_by intact'
);

reset role;

select extensions.ok(
  not exists (
    select 1
    from pg_proc as proc
    join pg_namespace as ns on ns.oid = proc.pronamespace
    where ns.nspname = 'public'
      and proc.proname = 'abandon_authored_content'
  ),
  'no abandonment mutation is exposed to application clients yet'
);

select * from extensions.finish();

rollback;
