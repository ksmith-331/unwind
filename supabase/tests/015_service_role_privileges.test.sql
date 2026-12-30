begin;

select extensions.no_plan();

create temporary table service_role_test_tables (name text primary key) on commit drop;
insert into service_role_test_tables (name)
values
  ('profiles'),
  ('project_types'),
  ('project_subtypes'),
  ('patterns'),
  ('tutorials'),
  ('user_patterns'),
  ('user_tutorials'),
  ('history_items'),
  ('reviews'),
  ('inventory_items'),
  ('vendors'),
  ('inventory_item_vendors'),
  ('inventory_item_media'),
  ('user_stats');

create temporary table service_role_test_rpcs (name text primary key) on commit drop;
insert into service_role_test_rpcs (name)
values
  ('start_pattern'),
  ('restart_pattern'),
  ('remove_pattern_from_progress'),
  ('complete_pattern'),
  ('save_pattern'),
  ('remove_pattern_from_saved'),
  ('start_tutorial'),
  ('restart_tutorial'),
  ('remove_tutorial_from_progress'),
  ('complete_tutorial'),
  ('save_tutorial'),
  ('remove_tutorial_from_saved');

select extensions.ok(
  has_schema_privilege('service_role', 'public', 'USAGE'),
  'service_role has USAGE on the public schema'
);

select extensions.ok(
  (
    select count(*) = 14
    from service_role_test_tables as expected
    where has_table_privilege('service_role', 'public.' || expected.name, 'SELECT')
  ),
  'service_role has SELECT on all 14 application tables'
);

select extensions.ok(
  (
    select count(*) = 14
    from service_role_test_tables as expected
    where has_table_privilege('service_role', 'public.' || expected.name, 'INSERT')
  ),
  'service_role has INSERT on all 14 application tables'
);

select extensions.ok(
  (
    select count(*) = 14
    from service_role_test_tables as expected
    where has_table_privilege('service_role', 'public.' || expected.name, 'UPDATE')
  ),
  'service_role has UPDATE on all 14 application tables'
);

select extensions.ok(
  (
    select count(*) = 14
    from service_role_test_tables as expected
    where has_table_privilege('service_role', 'public.' || expected.name, 'DELETE')
  ),
  'service_role has DELETE on all 14 application tables'
);

select extensions.ok(
  not exists (
    select 1
    from service_role_test_tables as expected
    where has_table_privilege('service_role', 'public.' || expected.name, 'TRUNCATE')
  ),
  'service_role has no TRUNCATE privilege on application tables'
);

select extensions.ok(
  has_table_privilege('service_role', 'public.public_profiles', 'SELECT')
    and not has_table_privilege('service_role', 'public.public_profiles', 'INSERT')
    and not has_table_privilege('service_role', 'public.public_profiles', 'UPDATE')
    and not has_table_privilege('service_role', 'public.public_profiles', 'DELETE'),
  'service_role can read the public profile view without write privileges'
);

select extensions.ok(
  (
    select count(*) = 12
    from service_role_test_rpcs as expected
    where has_function_privilege(
      'service_role',
      'public.' || expected.name || '(uuid)',
      'EXECUTE'
    )
  ),
  'service_role can execute all 12 public Saved/progress RPCs'
);

select extensions.ok(
  not exists (
    select 1
    from (values
      ('_lock_eligible_pattern'),
      ('_lock_eligible_tutorial'),
      ('is_eligible_remix_source')
    ) as helper(name)
    where has_function_privilege(
      'service_role',
      'public.' || helper.name || '(uuid)',
      'EXECUTE'
    )
  ),
  'service_role cannot directly execute internal eligibility/locking helpers'
);

select extensions.ok(
  has_function_privilege(
    'authenticated',
    'public.is_eligible_remix_source(uuid)',
    'EXECUTE'
  )
    and not has_function_privilege(
      'anon',
      'public.is_eligible_remix_source(uuid)',
      'EXECUTE'
    )
    and not has_function_privilege(
      'authenticated',
      'public._lock_eligible_pattern(uuid)',
      'EXECUTE'
    )
    and not has_function_privilege(
      'authenticated',
      'public._lock_eligible_tutorial(uuid)',
      'EXECUTE'
    ),
  'existing helper-function access remains limited to its intended callers'
);

select extensions.ok(
  not exists (
    select 1
    from service_role_test_tables as expected
    where has_table_privilege('anon', 'public.' || expected.name, 'SELECT')
       or has_table_privilege('anon', 'public.' || expected.name, 'INSERT')
       or has_table_privilege('anon', 'public.' || expected.name, 'UPDATE')
       or has_table_privilege('anon', 'public.' || expected.name, 'DELETE')
  ),
  'anon still has no application table access'
);

select extensions.ok(
  (
    select count(*) = 12
    from service_role_test_rpcs as expected
    where not has_function_privilege(
      'anon',
      'public.' || expected.name || '(uuid)',
      'EXECUTE'
    )
      and has_function_privilege(
        'authenticated',
        'public.' || expected.name || '(uuid)',
        'EXECUTE'
      )
      and has_function_privilege(
        'service_role',
        'public.' || expected.name || '(uuid)',
        'EXECUTE'
      )
      and not exists (
        select 1
        from aclexplode(coalesce(
          (
            select function_info.proacl
            from pg_catalog.pg_proc as function_info
            where function_info.oid = to_regprocedure(
              'public.' || expected.name || '(uuid)'
            )
          ),
          acldefault(
            'f',
            (
              select function_info.proowner
              from pg_catalog.pg_proc as function_info
              where function_info.oid = to_regprocedure(
                'public.' || expected.name || '(uuid)'
              )
            )
          )
        )) as acl
        where acl.grantee = 0 and acl.privilege_type = 'EXECUTE'
      )
  ),
  'RPC execution remains available to authenticated, unavailable to anon, and not granted to PUBLIC'
);

select extensions.ok(
  has_function_privilege(
    'service_role',
    'public.perform_account_deletion_db(uuid,uuid)',
    'EXECUTE'
  )
    and has_function_privilege(
      'service_role',
      'public.issue_account_deletion_proof(uuid,uuid,text,timestamptz)',
      'EXECUTE'
    )
    and has_function_privilege(
      'service_role',
      'public.consume_account_deletion_proof(uuid,uuid,text)',
      'EXECUTE'
    )
    and has_function_privilege(
      'service_role',
      'public.finalize_account_deletion(uuid)',
      'EXECUTE'
    )
    and has_function_privilege(
      'service_role',
      'public.recover_account_deletion_finalization_for_user(uuid)',
      'EXECUTE'
    )
    and has_function_privilege(
      'service_role',
      'public.recover_pending_account_deletion_finalizations(integer)',
      'EXECUTE'
    )
    and not has_function_privilege(
      'authenticated',
      'public.perform_account_deletion_db(uuid,uuid)',
      'EXECUTE'
    )
    and not has_function_privilege(
      'authenticated',
      'public.issue_account_deletion_proof(uuid,uuid,text,timestamptz)',
      'EXECUTE'
    )
    and not has_function_privilege(
      'authenticated',
      'public.recover_pending_account_deletion_finalizations(integer)',
      'EXECUTE'
    ),
  'account deletion RPCs remain restricted to service_role'
);

select extensions.ok(
  (
    select count(*) = 14
    from service_role_test_tables as expected
    where has_table_privilege('authenticated', 'public.' || expected.name, 'SELECT')
  ),
  'authenticated retains SELECT on all 14 application tables'
);

select extensions.ok(
  has_table_privilege('authenticated', 'public.public_profiles', 'SELECT'),
  'authenticated retains SELECT on the public profile view'
);

select extensions.ok(
  (
    select count(*) = 14
    from service_role_test_tables as expected
    join pg_catalog.pg_class as relation on relation.relname = expected.name
    join pg_catalog.pg_namespace as schema on schema.oid = relation.relnamespace
    where schema.nspname = 'public'
      and relation.relkind = 'r'
      and relation.relrowsecurity
  ),
  'RLS remains enabled on all 14 application tables'
);

select extensions.ok(
  has_table_privilege('authenticated', 'public.profiles', 'SELECT')
    and has_column_privilege('authenticated', 'public.profiles', 'username', 'UPDATE')
    and has_column_privilege('authenticated', 'public.profiles', 'avatar_path', 'UPDATE')
    and not has_column_privilege('authenticated', 'public.profiles', 'is_anonymized', 'UPDATE')
    and has_column_privilege('authenticated', 'public.patterns', 'name', 'INSERT')
    and has_column_privilege('authenticated', 'public.patterns', 'name', 'UPDATE')
    and not has_column_privilege('authenticated', 'public.patterns', 'archived_at', 'UPDATE')
    and not has_column_privilege('authenticated', 'public.patterns', 'publication_status', 'UPDATE')
    and has_column_privilege('authenticated', 'public.tutorials', 'name', 'INSERT')
    and not has_column_privilege('authenticated', 'public.tutorials', 'archived_at', 'UPDATE')
    and not has_table_privilege('authenticated', 'public.user_patterns', 'INSERT')
    and not has_table_privilege('authenticated', 'public.user_patterns', 'UPDATE')
    and not has_table_privilege('authenticated', 'public.user_tutorials', 'INSERT')
    and not has_table_privilege('authenticated', 'public.user_tutorials', 'UPDATE')
    and not has_table_privilege('authenticated', 'public.history_items', 'INSERT')
    and not has_table_privilege('authenticated', 'public.history_items', 'UPDATE')
    and not has_table_privilege('authenticated', 'public.project_types', 'INSERT')
    and not has_table_privilege('authenticated', 'public.project_subtypes', 'UPDATE')
    and not has_table_privilege('authenticated', 'public.vendors', 'INSERT')
    and has_table_privilege('authenticated', 'public.reviews', 'DELETE')
    and has_table_privilege('authenticated', 'public.inventory_items', 'DELETE')
    and not has_table_privilege('authenticated', 'public.user_stats', 'UPDATE'),
  'authenticated ordinary-client grants and restricted fields remain unchanged'
);

select * from extensions.finish();

rollback;
