begin;

select extensions.no_plan();

insert into auth.users (id, aud, role, email)
values
  (
    '00000000-0000-0000-0000-000000009701',
    'authenticated',
    'authenticated',
    'progress-transaction-a@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-000000009702',
    'authenticated',
    'authenticated',
    'progress-transaction-b@example.invalid'
  );

insert into public.profiles (id, username)
values
  ('00000000-0000-0000-0000-000000009701', 'progress-transaction-a'),
  ('00000000-0000-0000-0000-000000009702', 'progress-transaction-b');

insert into public.project_types (id, name)
values ('00000000-0000-0000-0000-000000009710', 'progress-transaction-type');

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
    '00000000-0000-0000-0000-000000009711',
    '00000000-0000-0000-0000-000000009710',
    'pattern-lifecycle',
    '00000000-0000-0000-0000-000000009701',
    'DRAFT',
    'PRIVATE',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009712',
    '00000000-0000-0000-0000-000000009710',
    'pattern-community',
    '00000000-0000-0000-0000-000000009702',
    'PUBLISHED',
    'PUBLIC',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009713',
    '00000000-0000-0000-0000-000000009710',
    'pattern-private',
    '00000000-0000-0000-0000-000000009702',
    'DRAFT',
    'PRIVATE',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009714',
    '00000000-0000-0000-0000-000000009710',
    'pattern-archived',
    '00000000-0000-0000-0000-000000009702',
    'PUBLISHED',
    'PUBLIC',
    now(),
    null
  ),
  (
    '00000000-0000-0000-0000-000000009715',
    '00000000-0000-0000-0000-000000009710',
    'pattern-abandoned-private',
    '00000000-0000-0000-0000-000000009701',
    'DRAFT',
    'PRIVATE',
    null,
    now()
  ),
  (
    '00000000-0000-0000-0000-000000009716',
    '00000000-0000-0000-0000-000000009710',
    'pattern-abandoned-public',
    '00000000-0000-0000-0000-000000009701',
    'PUBLISHED',
    'PUBLIC',
    null,
    now()
  ),
  (
    '00000000-0000-0000-0000-000000009717',
    '00000000-0000-0000-0000-000000009710',
    'pattern-save-not-started',
    '00000000-0000-0000-0000-000000009701',
    'DRAFT',
    'PRIVATE',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009718',
    '00000000-0000-0000-0000-000000009710',
    'pattern-save-in-progress',
    '00000000-0000-0000-0000-000000009701',
    'DRAFT',
    'PRIVATE',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009719',
    '00000000-0000-0000-0000-000000009710',
    'pattern-save-completed',
    '00000000-0000-0000-0000-000000009701',
    'DRAFT',
    'PRIVATE',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009720',
    '00000000-0000-0000-0000-000000009710',
    'pattern-missing-history',
    '00000000-0000-0000-0000-000000009701',
    'DRAFT',
    'PRIVATE',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009721',
    '00000000-0000-0000-0000-000000009710',
    'pattern-start-absent',
    '00000000-0000-0000-0000-000000009701',
    'DRAFT',
    'PRIVATE',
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
    '00000000-0000-0000-0000-000000009731',
    '00000000-0000-0000-0000-000000009710',
    'tutorial-lifecycle',
    '00000000-0000-0000-0000-000000009701',
    'DRAFT',
    'PRIVATE',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009732',
    '00000000-0000-0000-0000-000000009710',
    'tutorial-community',
    '00000000-0000-0000-0000-000000009702',
    'PUBLISHED',
    'PUBLIC',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009733',
    '00000000-0000-0000-0000-000000009710',
    'tutorial-private',
    '00000000-0000-0000-0000-000000009702',
    'DRAFT',
    'PRIVATE',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009734',
    '00000000-0000-0000-0000-000000009710',
    'tutorial-archived',
    '00000000-0000-0000-0000-000000009702',
    'PUBLISHED',
    'PUBLIC',
    now(),
    null
  ),
  (
    '00000000-0000-0000-0000-000000009735',
    '00000000-0000-0000-0000-000000009710',
    'tutorial-abandoned-private',
    '00000000-0000-0000-0000-000000009701',
    'DRAFT',
    'PRIVATE',
    null,
    now()
  ),
  (
    '00000000-0000-0000-0000-000000009736',
    '00000000-0000-0000-0000-000000009710',
    'tutorial-abandoned-public',
    '00000000-0000-0000-0000-000000009701',
    'PUBLISHED',
    'PUBLIC',
    null,
    now()
  ),
  (
    '00000000-0000-0000-0000-000000009737',
    '00000000-0000-0000-0000-000000009710',
    'tutorial-save-not-started',
    '00000000-0000-0000-0000-000000009701',
    'DRAFT',
    'PRIVATE',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009738',
    '00000000-0000-0000-0000-000000009710',
    'tutorial-save-in-progress',
    '00000000-0000-0000-0000-000000009701',
    'DRAFT',
    'PRIVATE',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009739',
    '00000000-0000-0000-0000-000000009710',
    'tutorial-save-completed',
    '00000000-0000-0000-0000-000000009701',
    'DRAFT',
    'PRIVATE',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009740',
    '00000000-0000-0000-0000-000000009710',
    'tutorial-missing-history',
    '00000000-0000-0000-0000-000000009701',
    'DRAFT',
    'PRIVATE',
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009741',
    '00000000-0000-0000-0000-000000009710',
    'tutorial-start-absent',
    '00000000-0000-0000-0000-000000009701',
    'DRAFT',
    'PRIVATE',
    null,
    null
  );

insert into public.user_patterns (
  user_id,
  pattern_id,
  status,
  percent_progress,
  started_at,
  completed_at
)
values
  (
    '00000000-0000-0000-0000-000000009701',
    '00000000-0000-0000-0000-000000009717',
    'NOT_STARTED',
    0,
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009701',
    '00000000-0000-0000-0000-000000009718',
    'IN_PROGRESS',
    42.50,
    '2024-01-02 03:04:05+00',
    null
  ),
  (
    '00000000-0000-0000-0000-000000009701',
    '00000000-0000-0000-0000-000000009719',
    'COMPLETED',
    100,
    '2024-01-03 03:04:05+00',
    '2024-01-04 03:04:05+00'
  ),
  (
    '00000000-0000-0000-0000-000000009701',
    '00000000-0000-0000-0000-000000009720',
    'IN_PROGRESS',
    12.50,
    '2024-01-05 03:04:05+00',
    null
  ),
  (
    '00000000-0000-0000-0000-000000009702',
    '00000000-0000-0000-0000-000000009712',
    'NOT_STARTED',
    0,
    null,
    null
  );

insert into public.user_tutorials (
  user_id,
  tutorial_id,
  status,
  percent_progress,
  started_at,
  completed_at
)
values
  (
    '00000000-0000-0000-0000-000000009701',
    '00000000-0000-0000-0000-000000009737',
    'NOT_STARTED',
    0,
    null,
    null
  ),
  (
    '00000000-0000-0000-0000-000000009701',
    '00000000-0000-0000-0000-000000009738',
    'IN_PROGRESS',
    42.50,
    '2024-01-02 03:04:05+00',
    null
  ),
  (
    '00000000-0000-0000-0000-000000009701',
    '00000000-0000-0000-0000-000000009739',
    'COMPLETED',
    100,
    '2024-01-03 03:04:05+00',
    '2024-01-04 03:04:05+00'
  ),
  (
    '00000000-0000-0000-0000-000000009701',
    '00000000-0000-0000-0000-000000009740',
    'IN_PROGRESS',
    12.50,
    '2024-01-05 03:04:05+00',
    null
  ),
  (
    '00000000-0000-0000-0000-000000009702',
    '00000000-0000-0000-0000-000000009732',
    'NOT_STARTED',
    0,
    null,
    null
  );

insert into public.history_items (
  user_id,
  pattern_id,
  status,
  started_at
)
values (
  '00000000-0000-0000-0000-000000009701',
  '00000000-0000-0000-0000-000000009718',
  'IN_PROGRESS',
  '2024-01-02 03:04:05+00'
);

insert into public.history_items (
  user_id,
  pattern_id,
  status,
  started_at,
  ended_at,
  completed_at
)
values (
  '00000000-0000-0000-0000-000000009701',
  '00000000-0000-0000-0000-000000009719',
  'COMPLETED',
  '2024-01-03 03:04:05+00',
  '2024-01-04 03:04:05+00',
  '2024-01-04 03:04:05+00'
);

insert into public.history_items (
  user_id,
  pattern_id,
  status,
  started_at
)
values (
  '00000000-0000-0000-0000-000000009702',
  '00000000-0000-0000-0000-000000009712',
  'IN_PROGRESS',
  '2024-01-02 03:04:05+00'
);

insert into public.history_items (
  user_id,
  tutorial_id,
  status,
  started_at
)
values (
  '00000000-0000-0000-0000-000000009701',
  '00000000-0000-0000-0000-000000009738',
  'IN_PROGRESS',
  '2024-01-02 03:04:05+00'
);

insert into public.history_items (
  user_id,
  tutorial_id,
  status,
  started_at,
  ended_at,
  completed_at
)
values (
  '00000000-0000-0000-0000-000000009701',
  '00000000-0000-0000-0000-000000009739',
  'COMPLETED',
  '2024-01-03 03:04:05+00',
  '2024-01-04 03:04:05+00',
  '2024-01-04 03:04:05+00'
);

insert into public.history_items (
  user_id,
  tutorial_id,
  status,
  started_at
)
values (
  '00000000-0000-0000-0000-000000009702',
  '00000000-0000-0000-0000-000000009732',
  'IN_PROGRESS',
  '2024-01-02 03:04:05+00'
);

select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from pg_catalog.pg_proc as function
    join pg_catalog.pg_namespace as schema on schema.oid = function.pronamespace
    where schema.nspname = 'public'
      and function.proname = any (array[
        'start_pattern',
        'restart_pattern',
        'remove_pattern_from_progress',
        'complete_pattern',
        'save_pattern',
        'remove_pattern_from_saved',
        'start_tutorial',
        'restart_tutorial',
        'remove_tutorial_from_progress',
        'complete_tutorial',
        'save_tutorial',
        'remove_tutorial_from_saved'
      ])
  ),
  12,
  'all twelve Pattern and Tutorial RPCs are installed'
);

select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from pg_catalog.pg_proc as function
    join pg_catalog.pg_namespace as schema on schema.oid = function.pronamespace
    where schema.nspname = 'public'
      and function.proname = any (array[
        'start_pattern',
        'restart_pattern',
        'remove_pattern_from_progress',
        'complete_pattern',
        'save_pattern',
        'remove_pattern_from_saved',
        'start_tutorial',
        'restart_tutorial',
        'remove_tutorial_from_progress',
        'complete_tutorial',
        'save_tutorial',
        'remove_tutorial_from_saved'
      ])
      and function.pronargs = 1
      and function.proargnames[1] in ('pattern_id', 'tutorial_id')
  ),
  12,
  'RPCs accept only a content ID and never a caller-supplied user ID'
);

select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from pg_catalog.pg_proc as function
    join pg_catalog.pg_namespace as schema on schema.oid = function.pronamespace
    where schema.nspname = 'public'
      and function.proname = any (array[
        'start_pattern',
        'restart_pattern',
        'remove_pattern_from_progress',
        'complete_pattern',
        'save_pattern',
        'remove_pattern_from_saved',
        'start_tutorial',
        'restart_tutorial',
        'remove_tutorial_from_progress',
        'complete_tutorial',
        'save_tutorial',
        'remove_tutorial_from_saved'
      ])
      and function.prosecdef
      and function.proconfig @> array['search_path=pg_catalog']
  ),
  12,
  'RPCs are SECURITY DEFINER with a fixed safe search_path'
);

select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from pg_catalog.pg_proc as function
    join pg_catalog.pg_namespace as schema on schema.oid = function.pronamespace
    where schema.nspname = 'public'
      and function.proname = any (array[
        'start_pattern',
        'restart_pattern',
        'remove_pattern_from_progress',
        'complete_pattern',
        'save_pattern',
        'remove_pattern_from_saved',
        'start_tutorial',
        'restart_tutorial',
        'remove_tutorial_from_progress',
        'complete_tutorial',
        'save_tutorial',
        'remove_tutorial_from_saved'
      ])
      and function.proretset
      and function.prorettype = case
        when function.proname like '%pattern%'
          then (select relation.reltype from pg_catalog.pg_class as relation
            where relation.oid = 'public.user_patterns'::regclass)
        else (select relation.reltype from pg_catalog.pg_class as relation
          where relation.oid = 'public.user_tutorials'::regclass)
      end
  ),
  12,
  'all RPCs return the caller-specific current-state row type'
);

select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from pg_catalog.pg_proc as function
    join pg_catalog.pg_namespace as schema on schema.oid = function.pronamespace
    where schema.nspname = 'public'
      and function.proname = any (array[
        'start_pattern',
        'restart_pattern',
        'remove_pattern_from_progress',
        'complete_pattern',
        'save_pattern',
        'remove_pattern_from_saved',
        'start_tutorial',
        'restart_tutorial',
        'remove_tutorial_from_progress',
        'complete_tutorial',
        'save_tutorial',
        'remove_tutorial_from_saved'
      ])
      and pg_catalog.has_function_privilege('authenticated', function.oid, 'EXECUTE')
  ),
  12,
  'authenticated has EXECUTE on every progress and Saved RPC'
);

select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from pg_catalog.pg_proc as function
    join pg_catalog.pg_namespace as schema on schema.oid = function.pronamespace
    where schema.nspname = 'public'
      and function.proname = any (array[
        'start_pattern',
        'restart_pattern',
        'remove_pattern_from_progress',
        'complete_pattern',
        'save_pattern',
        'remove_pattern_from_saved',
        'start_tutorial',
        'restart_tutorial',
        'remove_tutorial_from_progress',
        'complete_tutorial',
        'save_tutorial',
        'remove_tutorial_from_saved'
      ])
      and pg_catalog.has_function_privilege('anon', function.oid, 'EXECUTE')
  ),
  0,
  'anon has no EXECUTE privilege on any progress or Saved RPC'
);

select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from pg_catalog.pg_proc as function
    join pg_catalog.pg_namespace as schema on schema.oid = function.pronamespace
    cross join lateral pg_catalog.aclexplode(
      coalesce(
        function.proacl,
        pg_catalog.acldefault('f', function.proowner)
      )
    ) as grant_entry
    where schema.nspname = 'public'
      and function.proname = any (array[
        'start_pattern',
        'restart_pattern',
        'remove_pattern_from_progress',
        'complete_pattern',
        'save_pattern',
        'remove_pattern_from_saved',
        'start_tutorial',
        'restart_tutorial',
        'remove_tutorial_from_progress',
        'complete_tutorial',
        'save_tutorial',
        'remove_tutorial_from_saved'
      ])
      and grant_entry.grantee = 0
      and grant_entry.privilege_type = 'EXECUTE'
  ),
  0,
  'PUBLIC has no EXECUTE privilege on any progress or Saved RPC'
);

select extensions.ok(
  not has_table_privilege('authenticated', 'public.user_patterns', 'INSERT')
  and not has_table_privilege('authenticated', 'public.user_patterns', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.user_patterns', 'DELETE')
  and not has_table_privilege('authenticated', 'public.user_tutorials', 'INSERT')
  and not has_table_privilege('authenticated', 'public.user_tutorials', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.user_tutorials', 'DELETE')
  and not has_table_privilege('authenticated', 'public.history_items', 'INSERT')
  and not has_table_privilege('authenticated', 'public.history_items', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.history_items', 'DELETE'),
  'RPC access does not broaden direct current-state or History table privileges'
);

select extensions.ok(
  not pg_catalog.has_function_privilege(
    'authenticated',
    'public._lock_eligible_pattern(uuid)',
    'EXECUTE'
  )
  and not pg_catalog.has_function_privilege(
    'authenticated',
    'public._lock_eligible_tutorial(uuid)',
    'EXECUTE'
  ),
  'internal eligibility helpers are not executable by authenticated clients'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '', true);

select extensions.throws_ok(
  $$select * from public.save_pattern('00000000-0000-0000-0000-000000009711')$$,
  '42501',
  null,
  'unauthenticated authenticated-role calls are rejected'
);
select extensions.throws_ok(
  $$select * from public.save_tutorial('00000000-0000-0000-0000-000000009731')$$,
  '42501',
  null,
  'unauthenticated Tutorial RPC calls are rejected'
);

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-0000-0000-000000009701',
  true
);

select extensions.throws_ok(
  $$select * from public.save_pattern('00000000-0000-0000-0000-000000009713')$$,
  '42501',
  null,
  'Pattern operations reject inaccessible private content'
);
select extensions.throws_ok(
  $$select * from public.save_pattern('00000000-0000-0000-0000-000000009714')$$,
  '42501',
  null,
  'Pattern operations reject archived content'
);
select extensions.throws_ok(
  $$select * from public.save_pattern('00000000-0000-0000-0000-000000009715')$$,
  '42501',
  null,
  'an abandoned former Pattern creator has no owner-only access'
);
select extensions.is(
  (select user_id from public.save_pattern('00000000-0000-0000-0000-000000009716')),
  '00000000-0000-0000-0000-000000009701'::uuid,
  'abandoned public Patterns remain eligible under community rules'
);
select extensions.is(
  (select user_id from public.save_pattern('00000000-0000-0000-0000-000000009712')),
  '00000000-0000-0000-0000-000000009701'::uuid,
  'eligible community Patterns can be Saved as the authenticated caller'
);

select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.remove_pattern_from_saved('00000000-0000-0000-0000-000000009711')
  ),
  0,
  'removing Saved with no current Pattern row is a no-op'
);
select extensions.is(
  (
    select status
    from public.save_pattern('00000000-0000-0000-0000-000000009711')
  ),
  'NOT_STARTED'::public.project_status,
  'Save creates an absent Pattern relationship as Not Started'
);
select extensions.ok(
  (
    select saved_at is not null
    from public.user_patterns
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009711'
  ),
  'Save sets saved_at for a newly created Pattern relationship'
);
select extensions.is(
  (
    select saved_at
    from public.save_pattern('00000000-0000-0000-0000-000000009711')
  ),
  (
    select saved_at
    from public.save_pattern('00000000-0000-0000-0000-000000009711')
  ),
  'repeated Pattern Save preserves the original saved_at'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009711'
  ),
  0,
  'Pattern Save does not create History'
);

select extensions.ok(
  (
    select status = 'NOT_STARTED'
      and percent_progress = 0
      and saved_at is not null
      and started_at is null
      and completed_at is null
    from public.save_pattern('00000000-0000-0000-0000-000000009717')
  ),
  'Save preserves Not Started Pattern progress'
);

select extensions.ok(
  (
    select status = 'IN_PROGRESS'
      and percent_progress = 42.50
      and saved_at is not null
      and started_at = '2024-01-02 03:04:05+00'::timestamptz
      and completed_at is null
    from public.save_pattern('00000000-0000-0000-0000-000000009718')
  ),
  'Save preserves In Progress Pattern progress and timestamps'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009718'
  ),
  1,
  'Pattern Save does not create or alter existing History'
);

select extensions.ok(
  (
    select status = 'COMPLETED'
      and percent_progress = 100
      and saved_at is not null
      and started_at = '2024-01-03 03:04:05+00'::timestamptz
      and completed_at = '2024-01-04 03:04:05+00'::timestamptz
    from public.save_pattern('00000000-0000-0000-0000-000000009719')
  ),
  'Save preserves Completed Pattern progress and timestamps'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009719'
  ),
  1,
  'saving a Completed Pattern does not create History'
);

select extensions.ok(
  (
    select saved_at is null
      and status = 'IN_PROGRESS'
      and percent_progress = 42.50
      and started_at = '2024-01-02 03:04:05+00'::timestamptz
      and completed_at is null
    from public.remove_pattern_from_saved('00000000-0000-0000-0000-000000009718')
  ),
  'Remove from Saved preserves Pattern progress fields'
);
select extensions.is(
  (
    select count(*)::integer
    from public.remove_pattern_from_saved('00000000-0000-0000-0000-000000009718')
  ),
  1,
  'repeated Pattern removal from Saved is safe'
);
select extensions.is(
  (
    select count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009718'
  ),
  1,
  'removing a Pattern from Saved preserves History'
);

select extensions.ok(
  (
    select user_id = auth.uid()
      and status = 'IN_PROGRESS'
      and percent_progress = 0
      and saved_at is null
      and started_at is not null
      and completed_at is null
    from public.start_pattern('00000000-0000-0000-0000-000000009721')
  ),
  'Start creates an absent Pattern state for auth.uid()'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009721'
      and status = 'IN_PROGRESS'
  ),
  1,
  'Start creates exactly one active Pattern occurrence'
);

select extensions.ok(
  (
    select status = 'IN_PROGRESS'
      and percent_progress = 0
      and saved_at is not null
      and started_at is not null
      and completed_at is null
    from public.start_pattern('00000000-0000-0000-0000-000000009711')
  ),
  'Start moves a Saved Not Started Pattern to In Progress'
);
select extensions.ok(
  (
    select state.started_at = history.started_at
    from public.user_patterns as state
    join public.history_items as history
      on history.user_id = state.user_id
      and history.pattern_id = state.pattern_id
      and history.status = 'IN_PROGRESS'
    where state.user_id = auth.uid()
      and state.pattern_id = '00000000-0000-0000-0000-000000009711'
  ),
  'Pattern current-state and History start times are aligned'
);
select extensions.throws_ok(
  $$select * from public.start_pattern('00000000-0000-0000-0000-000000009711')$$,
  '22023',
  null,
  'Start while a Pattern is already In Progress fails'
);
select extensions.ok(
  (
    select status = 'IN_PROGRESS'
      and percent_progress = 0
      and saved_at is not null
      and started_at is not null
      and completed_at is null
    from public.user_patterns
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009711'
  ),
  'failed repeated Pattern Start leaves current state unchanged'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009711'
      and status = 'IN_PROGRESS'
  ),
  1,
  'failed repeated Pattern Start leaves one active occurrence'
);

select extensions.ok(
  (
    select status = 'IN_PROGRESS'
      and percent_progress = 0
      and saved_at is not null
      and started_at is not null
      and completed_at is null
    from public.restart_pattern('00000000-0000-0000-0000-000000009711')
  ),
  'Restart while Pattern is In Progress resets it and preserves Saved'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009711'
      and status = 'ABANDONED'
      and ended_at = (
        select started_at
        from public.user_patterns
        where user_id = auth.uid()
          and pattern_id = '00000000-0000-0000-0000-000000009711'
      )
  ),
  1,
  'active Pattern restart abandons the previous occurrence at the new start time'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009711'
      and status = 'IN_PROGRESS'
  ),
  1,
  'active Pattern restart creates exactly one new occurrence'
);

select extensions.ok(
  (
    select saved_at is null
      and percent_progress = 0
      and started_at is not null
      and completed_at is null
    from public.remove_pattern_from_saved('00000000-0000-0000-0000-000000009711')
  ),
  'Pattern removal from Saved leaves In Progress state unchanged'
);
select extensions.ok(
  (
    select status = 'IN_PROGRESS'
      and percent_progress = 0
      and saved_at is not null
      and started_at is not null
      and completed_at is null
    from public.save_pattern('00000000-0000-0000-0000-000000009711')
  ),
  'Pattern Save while In Progress restores Saved without changing progress'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009711'
  ),
  2,
  'Pattern Save and removal do not add History occurrences'
);

select extensions.ok(
  (
    select status = 'NOT_STARTED'
      and percent_progress = 0
      and saved_at is not null
      and started_at is null
      and completed_at is null
    from public.remove_pattern_from_progress('00000000-0000-0000-0000-000000009711')
  ),
  'Remove from Pattern progress returns to Not Started and preserves Saved'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009711'
  ),
  2,
  'Remove from Pattern progress creates no occurrence'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009711'
      and status = 'ABANDONED'
  ),
  2,
  'Remove from Pattern progress closes its active occurrence as Abandoned'
);
select extensions.throws_ok(
  $$select * from public.remove_pattern_from_progress('00000000-0000-0000-0000-000000009711')$$,
  '22023',
  null,
  'removing a Not Started Pattern from progress is rejected'
);
select extensions.throws_ok(
  $$select * from public.restart_pattern('00000000-0000-0000-0000-000000009711')$$,
  '22023',
  null,
  'Restart rejects Not Started Patterns; Start is a separate operation'
);
select extensions.is(
  (
    select status
    from public.user_patterns
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009711'
  ),
  'NOT_STARTED'::public.project_status,
  'rejected Pattern Restart from Not Started has no side effects'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009711'
  ),
  2,
  'rejected Pattern Restart from Not Started leaves History unchanged'
);

select extensions.is(
  (
    select status
    from public.start_pattern('00000000-0000-0000-0000-000000009711')
  ),
  'IN_PROGRESS'::public.project_status,
  'Start can begin a Pattern again after removal from progress'
);

select extensions.ok(
  (
    select status = 'COMPLETED'
      and percent_progress = 100
      and saved_at is not null
      and started_at is not null
      and completed_at is not null
    from public.complete_pattern('00000000-0000-0000-0000-000000009711')
  ),
  'Complete moves an In Progress Pattern to Completed and preserves Saved'
);
select extensions.ok(
  (
    select history.status = 'COMPLETED'
      and history.ended_at = state.completed_at
      and history.completed_at = state.completed_at
    from public.user_patterns as state
    join public.history_items as history
      on history.user_id = state.user_id
      and history.pattern_id = state.pattern_id
      and history.status = 'COMPLETED'
    where state.user_id = auth.uid()
      and state.pattern_id = '00000000-0000-0000-0000-000000009711'
  ),
  'Pattern completion uses one consistent completion time'
);
select extensions.throws_ok(
  $$select * from public.complete_pattern('00000000-0000-0000-0000-000000009711')$$,
  '22023',
  null,
  'Complete rejects a Pattern that is no longer In Progress'
);
select extensions.throws_ok(
  $$select * from public.remove_pattern_from_progress('00000000-0000-0000-0000-000000009711')$$,
  '22023',
  null,
  'Remove from progress rejects a Completed Pattern'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009711'
      and status = 'COMPLETED'
  ),
  1,
  'failed Pattern completion/removal does not rewrite completed History'
);

select extensions.ok(
  (
    select saved_at is null
      and status = 'COMPLETED'
      and percent_progress = 100
      and started_at is not null
      and completed_at is not null
    from public.remove_pattern_from_saved('00000000-0000-0000-0000-000000009711')
  ),
  'Remove from Saved leaves Completed Pattern progress unchanged'
);
select extensions.is(
  (
    select count(*)::integer
    from public.remove_pattern_from_saved('00000000-0000-0000-0000-000000009711')
  ),
  1,
  'repeated removal of a Completed Pattern from Saved is safe'
);
select extensions.ok(
  (
    select status = 'COMPLETED'
      and percent_progress = 100
      and saved_at is not null
      and completed_at is not null
    from public.save_pattern('00000000-0000-0000-0000-000000009711')
  ),
  'Save on a Completed Pattern preserves Completed progress'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009711'
  ),
  3,
  'Completed Pattern Save and removal do not modify History'
);

select extensions.ok(
  (
    select status = 'IN_PROGRESS'
      and percent_progress = 0
      and saved_at is not null
      and started_at is not null
      and completed_at is null
    from public.restart_pattern('00000000-0000-0000-0000-000000009711')
  ),
  'Restart after Pattern completion returns to In Progress and preserves Saved'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009711'
      and status = 'COMPLETED'
  ),
  1,
  'Restart after Pattern completion preserves its completed occurrence'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009711'
      and status = 'IN_PROGRESS'
  ),
  1,
  'Restart after Pattern completion creates one new active occurrence'
);

select extensions.throws_ok(
  $$select * from public.complete_pattern('00000000-0000-0000-0000-000000009720')$$,
  '23514',
  null,
  'Pattern completion fails if its required active History occurrence is missing'
);
select extensions.throws_ok(
  $$select * from public.restart_pattern('00000000-0000-0000-0000-000000009720')$$,
  '23514',
  null,
  'Pattern Restart fails if its required active History occurrence is missing'
);
select extensions.throws_ok(
  $$select * from public.remove_pattern_from_progress('00000000-0000-0000-0000-000000009720')$$,
  '23514',
  null,
  'Pattern removal from progress fails if its active History occurrence is missing'
);
select extensions.ok(
  (
    select status = 'IN_PROGRESS'
      and percent_progress = 12.50
      and started_at = '2024-01-05 03:04:05+00'::timestamptz
      and completed_at is null
    from public.user_patterns
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009720'
  ),
  'failed Pattern completion leaves current state unchanged'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009720'
  ),
  0,
  'failed Pattern completion leaves History unchanged'
);
select extensions.ok(
  pg_catalog.to_regclass('public.history_items_one_active_pattern_per_user_idx') is not null,
  'Pattern one-active-occurrence uniqueness index remains installed'
);

select extensions.throws_ok(
  $$select * from public.save_tutorial('00000000-0000-0000-0000-000000009733')$$,
  '42501',
  null,
  'Tutorial operations reject inaccessible private content'
);
select extensions.throws_ok(
  $$select * from public.save_tutorial('00000000-0000-0000-0000-000000009734')$$,
  '42501',
  null,
  'Tutorial operations reject archived content'
);
select extensions.throws_ok(
  $$select * from public.save_tutorial('00000000-0000-0000-0000-000000009735')$$,
  '42501',
  null,
  'an abandoned former Tutorial creator has no owner-only access'
);
select extensions.is(
  (select user_id from public.save_tutorial('00000000-0000-0000-0000-000000009736')),
  '00000000-0000-0000-0000-000000009701'::uuid,
  'abandoned public Tutorials remain eligible under community rules'
);
select extensions.is(
  (select user_id from public.start_tutorial('00000000-0000-0000-0000-000000009732')),
  '00000000-0000-0000-0000-000000009701'::uuid,
  'eligible community Tutorials can be started as the authenticated caller'
);

select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.remove_tutorial_from_saved('00000000-0000-0000-0000-000000009731')
  ),
  0,
  'removing Saved with no current Tutorial row is a no-op'
);
select extensions.is(
  (
    select status
    from public.save_tutorial('00000000-0000-0000-0000-000000009731')
  ),
  'NOT_STARTED'::public.project_status,
  'Save creates an absent Tutorial relationship as Not Started'
);
select extensions.ok(
  (
    select saved_at is not null
    from public.user_tutorials
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009731'
  ),
  'Save sets saved_at for a newly created Tutorial relationship'
);
select extensions.is(
  (
    select saved_at
    from public.save_tutorial('00000000-0000-0000-0000-000000009731')
  ),
  (
    select saved_at
    from public.save_tutorial('00000000-0000-0000-0000-000000009731')
  ),
  'repeated Tutorial Save preserves the original saved_at'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009731'
  ),
  0,
  'Tutorial Save does not create History'
);

select extensions.ok(
  (
    select status = 'NOT_STARTED'
      and percent_progress = 0
      and saved_at is not null
      and started_at is null
      and completed_at is null
    from public.save_tutorial('00000000-0000-0000-0000-000000009737')
  ),
  'Save preserves Not Started Tutorial progress'
);

select extensions.ok(
  (
    select status = 'IN_PROGRESS'
      and percent_progress = 42.50
      and saved_at is not null
      and started_at = '2024-01-02 03:04:05+00'::timestamptz
      and completed_at is null
    from public.save_tutorial('00000000-0000-0000-0000-000000009738')
  ),
  'Save preserves In Progress Tutorial progress and timestamps'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009738'
  ),
  1,
  'Tutorial Save does not create or alter existing History'
);

select extensions.ok(
  (
    select status = 'COMPLETED'
      and percent_progress = 100
      and saved_at is not null
      and started_at = '2024-01-03 03:04:05+00'::timestamptz
      and completed_at = '2024-01-04 03:04:05+00'::timestamptz
    from public.save_tutorial('00000000-0000-0000-0000-000000009739')
  ),
  'Save preserves Completed Tutorial progress and timestamps'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009739'
  ),
  1,
  'saving a Completed Tutorial does not create History'
);

select extensions.ok(
  (
    select saved_at is null
      and status = 'IN_PROGRESS'
      and percent_progress = 42.50
      and started_at = '2024-01-02 03:04:05+00'::timestamptz
      and completed_at is null
    from public.remove_tutorial_from_saved('00000000-0000-0000-0000-000000009738')
  ),
  'Remove from Saved preserves Tutorial progress fields'
);
select extensions.is(
  (
    select count(*)::integer
    from public.remove_tutorial_from_saved('00000000-0000-0000-0000-000000009738')
  ),
  1,
  'repeated Tutorial removal from Saved is safe'
);
select extensions.is(
  (
    select count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009738'
  ),
  1,
  'removing a Tutorial from Saved preserves History'
);

select extensions.ok(
  (
    select user_id = auth.uid()
      and status = 'IN_PROGRESS'
      and percent_progress = 0
      and saved_at is null
      and started_at is not null
      and completed_at is null
    from public.start_tutorial('00000000-0000-0000-0000-000000009741')
  ),
  'Start creates an absent Tutorial state for auth.uid()'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009741'
      and status = 'IN_PROGRESS'
  ),
  1,
  'Start creates exactly one active Tutorial occurrence'
);

select extensions.ok(
  (
    select status = 'IN_PROGRESS'
      and percent_progress = 0
      and saved_at is not null
      and started_at is not null
      and completed_at is null
    from public.start_tutorial('00000000-0000-0000-0000-000000009731')
  ),
  'Start moves a Saved Not Started Tutorial to In Progress'
);
select extensions.ok(
  (
    select state.started_at = history.started_at
    from public.user_tutorials as state
    join public.history_items as history
      on history.user_id = state.user_id
      and history.tutorial_id = state.tutorial_id
      and history.status = 'IN_PROGRESS'
    where state.user_id = auth.uid()
      and state.tutorial_id = '00000000-0000-0000-0000-000000009731'
  ),
  'Tutorial current-state and History start times are aligned'
);
select extensions.throws_ok(
  $$select * from public.start_tutorial('00000000-0000-0000-0000-000000009731')$$,
  '22023',
  null,
  'Start while a Tutorial is already In Progress fails'
);
select extensions.ok(
  (
    select status = 'IN_PROGRESS'
      and percent_progress = 0
      and saved_at is not null
      and started_at is not null
      and completed_at is null
    from public.user_tutorials
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009731'
  ),
  'failed repeated Tutorial Start leaves current state unchanged'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009731'
      and status = 'IN_PROGRESS'
  ),
  1,
  'failed repeated Tutorial Start leaves one active occurrence'
);

select extensions.ok(
  (
    select status = 'IN_PROGRESS'
      and percent_progress = 0
      and saved_at is not null
      and started_at is not null
      and completed_at is null
    from public.restart_tutorial('00000000-0000-0000-0000-000000009731')
  ),
  'Restart while Tutorial is In Progress resets it and preserves Saved'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009731'
      and status = 'ABANDONED'
      and ended_at = (
        select started_at
        from public.user_tutorials
        where user_id = auth.uid()
          and tutorial_id = '00000000-0000-0000-0000-000000009731'
      )
  ),
  1,
  'active Tutorial restart abandons the previous occurrence at the new start time'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009731'
      and status = 'IN_PROGRESS'
  ),
  1,
  'active Tutorial restart creates exactly one new occurrence'
);

select extensions.ok(
  (
    select saved_at is null
      and percent_progress = 0
      and started_at is not null
      and completed_at is null
    from public.remove_tutorial_from_saved('00000000-0000-0000-0000-000000009731')
  ),
  'Tutorial removal from Saved leaves In Progress state unchanged'
);
select extensions.ok(
  (
    select status = 'IN_PROGRESS'
      and percent_progress = 0
      and saved_at is not null
      and started_at is not null
      and completed_at is null
    from public.save_tutorial('00000000-0000-0000-0000-000000009731')
  ),
  'Tutorial Save while In Progress restores Saved without changing progress'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009731'
  ),
  2,
  'Tutorial Save and removal do not add History occurrences'
);

select extensions.ok(
  (
    select status = 'NOT_STARTED'
      and percent_progress = 0
      and saved_at is not null
      and started_at is null
      and completed_at is null
    from public.remove_tutorial_from_progress('00000000-0000-0000-0000-000000009731')
  ),
  'Remove from Tutorial progress returns to Not Started and preserves Saved'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009731'
  ),
  2,
  'Remove from Tutorial progress creates no occurrence'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009731'
      and status = 'ABANDONED'
  ),
  2,
  'Remove from Tutorial progress closes its active occurrence as Abandoned'
);
select extensions.throws_ok(
  $$select * from public.remove_tutorial_from_progress('00000000-0000-0000-0000-000000009731')$$,
  '22023',
  null,
  'removing a Not Started Tutorial from progress is rejected'
);
select extensions.throws_ok(
  $$select * from public.restart_tutorial('00000000-0000-0000-0000-000000009731')$$,
  '22023',
  null,
  'Restart rejects Not Started Tutorials; Start is a separate operation'
);
select extensions.is(
  (
    select status
    from public.user_tutorials
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009731'
  ),
  'NOT_STARTED'::public.project_status,
  'rejected Tutorial Restart from Not Started has no side effects'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009731'
  ),
  2,
  'rejected Tutorial Restart from Not Started leaves History unchanged'
);

select extensions.is(
  (
    select status
    from public.start_tutorial('00000000-0000-0000-0000-000000009731')
  ),
  'IN_PROGRESS'::public.project_status,
  'Start can begin a Tutorial again after removal from progress'
);

select extensions.ok(
  (
    select status = 'COMPLETED'
      and percent_progress = 100
      and saved_at is not null
      and started_at is not null
      and completed_at is not null
    from public.complete_tutorial('00000000-0000-0000-0000-000000009731')
  ),
  'Complete moves an In Progress Tutorial to Completed and preserves Saved'
);
select extensions.ok(
  (
    select history.status = 'COMPLETED'
      and history.ended_at = state.completed_at
      and history.completed_at = state.completed_at
    from public.user_tutorials as state
    join public.history_items as history
      on history.user_id = state.user_id
      and history.tutorial_id = state.tutorial_id
      and history.status = 'COMPLETED'
    where state.user_id = auth.uid()
      and state.tutorial_id = '00000000-0000-0000-0000-000000009731'
  ),
  'Tutorial completion uses one consistent completion time'
);
select extensions.throws_ok(
  $$select * from public.complete_tutorial('00000000-0000-0000-0000-000000009731')$$,
  '22023',
  null,
  'Complete rejects a Tutorial that is no longer In Progress'
);
select extensions.throws_ok(
  $$select * from public.remove_tutorial_from_progress('00000000-0000-0000-0000-000000009731')$$,
  '22023',
  null,
  'Remove from progress rejects a Completed Tutorial'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009731'
      and status = 'COMPLETED'
  ),
  1,
  'failed Tutorial completion/removal does not rewrite completed History'
);

select extensions.ok(
  (
    select saved_at is null
      and status = 'COMPLETED'
      and percent_progress = 100
      and started_at is not null
      and completed_at is not null
    from public.remove_tutorial_from_saved('00000000-0000-0000-0000-000000009731')
  ),
  'Remove from Saved leaves Completed Tutorial progress unchanged'
);
select extensions.is(
  (
    select count(*)::integer
    from public.remove_tutorial_from_saved('00000000-0000-0000-0000-000000009731')
  ),
  1,
  'repeated removal of a Completed Tutorial from Saved is safe'
);
select extensions.ok(
  (
    select status = 'COMPLETED'
      and percent_progress = 100
      and saved_at is not null
      and completed_at is not null
    from public.save_tutorial('00000000-0000-0000-0000-000000009731')
  ),
  'Save on a Completed Tutorial preserves Completed progress'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009731'
  ),
  3,
  'Completed Tutorial Save and removal do not modify History'
);

select extensions.ok(
  (
    select status = 'IN_PROGRESS'
      and percent_progress = 0
      and saved_at is not null
      and started_at is not null
      and completed_at is null
    from public.restart_tutorial('00000000-0000-0000-0000-000000009731')
  ),
  'Restart after Tutorial completion returns to In Progress and preserves Saved'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009731'
      and status = 'COMPLETED'
  ),
  1,
  'Restart after Tutorial completion preserves its completed occurrence'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009731'
      and status = 'IN_PROGRESS'
  ),
  1,
  'Restart after Tutorial completion creates one new active occurrence'
);

select extensions.throws_ok(
  $$select * from public.complete_tutorial('00000000-0000-0000-0000-000000009740')$$,
  '23514',
  null,
  'Tutorial completion fails if its required active History occurrence is missing'
);
select extensions.throws_ok(
  $$select * from public.restart_tutorial('00000000-0000-0000-0000-000000009740')$$,
  '23514',
  null,
  'Tutorial Restart fails if its required active History occurrence is missing'
);
select extensions.throws_ok(
  $$select * from public.remove_tutorial_from_progress('00000000-0000-0000-0000-000000009740')$$,
  '23514',
  null,
  'Tutorial removal from progress fails if its active History occurrence is missing'
);
select extensions.ok(
  (
    select status = 'IN_PROGRESS'
      and percent_progress = 12.50
      and started_at = '2024-01-05 03:04:05+00'::timestamptz
      and completed_at is null
    from public.user_tutorials
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009740'
  ),
  'failed Tutorial completion leaves current state unchanged'
);
select extensions.is(
  (
    select pg_catalog.count(*)::integer
    from public.history_items
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009740'
  ),
  0,
  'failed Tutorial completion leaves History unchanged'
);
select extensions.ok(
  pg_catalog.to_regclass('public.history_items_one_active_tutorial_per_user_idx') is not null,
  'Tutorial one-active-occurrence uniqueness index remains installed'
);

select extensions.ok(
  exists (
    select 1
    from public.user_patterns
    where user_id = auth.uid()
      and pattern_id = '00000000-0000-0000-0000-000000009712'
      and saved_at is not null
  ),
  'community Pattern operation creates state only for auth.uid()'
);
select extensions.ok(
  exists (
    select 1
    from public.user_tutorials
    where user_id = auth.uid()
      and tutorial_id = '00000000-0000-0000-0000-000000009732'
      and status = 'IN_PROGRESS'
  ),
  'community Tutorial operation creates state only for auth.uid()'
);

reset role;

select extensions.ok(
  exists (
    select 1
    from public.user_patterns
    where user_id = '00000000-0000-0000-0000-000000009702'
      and pattern_id = '00000000-0000-0000-0000-000000009712'
      and status = 'NOT_STARTED'
      and saved_at is null
  ),
  'Pattern RPCs do not mutate another user''s current-state row'
);
select extensions.ok(
  exists (
    select 1
    from public.user_tutorials
    where user_id = '00000000-0000-0000-0000-000000009702'
      and tutorial_id = '00000000-0000-0000-0000-000000009732'
      and status = 'NOT_STARTED'
      and saved_at is null
  ),
  'Tutorial RPCs do not mutate another user''s current-state row'
);

select * from extensions.finish();

rollback;
