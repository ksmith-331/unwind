begin;

select extensions.no_plan();

select extensions.ok(
  exists (
    select 1
    from pg_catalog.pg_proc as function
    join pg_catalog.pg_namespace as schema
      on schema.oid = function.pronamespace
    where schema.nspname = 'public'
      and function.proname = 'complete_profile_setup'
      and function.pronargs = 1
      and function.proargnames = array['username']::text[]
      and function.prorettype = 'public.profiles'::regtype
      and function.prosecdef
      and function.proconfig @> array['search_path=pg_catalog']
  ),
  'account setup accepts only username and returns a profile under a fixed security-definer search path'
);

select extensions.ok(
  has_function_privilege(
    'authenticated',
    'public.complete_profile_setup(text)',
    'EXECUTE'
  )
    and not has_function_privilege(
      'anon',
      'public.complete_profile_setup(text)',
      'EXECUTE'
    )
    and not has_function_privilege(
      'service_role',
      'public.complete_profile_setup(text)',
      'EXECUTE'
    ),
  'only authenticated callers receive EXECUTE; service_role does not need the RPC'
);

select extensions.is(
  (
    select count(*)::integer
    from pg_catalog.pg_proc as function
    join pg_catalog.pg_namespace as schema
      on schema.oid = function.pronamespace
    cross join lateral pg_catalog.aclexplode(
      coalesce(
        function.proacl,
        pg_catalog.acldefault('f', function.proowner)
      )
    ) as grant_entry
    where schema.nspname = 'public'
      and function.proname = 'complete_profile_setup'
      and grant_entry.grantee = 0
      and grant_entry.privilege_type = 'EXECUTE'
  ),
  0,
  'PUBLIC has no EXECUTE privilege on the account-setup RPC'
);

select extensions.ok(
  not has_table_privilege('authenticated', 'public.profiles', 'INSERT')
    and not has_table_privilege('authenticated', 'public.user_stats', 'INSERT'),
  'account setup does not grant direct profile or Stats inserts'
);

insert into auth.users (
  id,
  aud,
  role,
  email,
  email_confirmed_at
)
values
  (
    '00000000-0000-0000-0000-00000000e201',
    'authenticated',
    'authenticated',
    'account-setup-unverified@example.invalid',
    null
  ),
  (
    '00000000-0000-0000-0000-00000000e202',
    'authenticated',
    'authenticated',
    'account-setup-defaults@example.invalid',
    '2026-12-11 00:00:00+00'
  ),
  (
    '00000000-0000-0000-0000-00000000e203',
    'authenticated',
    'authenticated',
    'account-setup-boundary@example.invalid',
    '2026-12-11 00:00:00+00'
  ),
  (
    '00000000-0000-0000-0000-00000000e204',
    'authenticated',
    'authenticated',
    'account-setup-thirty@example.invalid',
    '2026-12-11 00:00:00+00'
  ),
  (
    '00000000-0000-0000-0000-00000000e205',
    'authenticated',
    'authenticated',
    'account-setup-digits@example.invalid',
    '2026-12-11 00:00:00+00'
  ),
  (
    '00000000-0000-0000-0000-00000000e206',
    'authenticated',
    'authenticated',
    'account-setup-underscore@example.invalid',
    '2026-12-11 00:00:00+00'
  ),
  (
    '00000000-0000-0000-0000-00000000e207',
    'authenticated',
    'authenticated',
    'account-setup-hyphen@example.invalid',
    '2026-12-11 00:00:00+00'
  ),
  (
    '00000000-0000-0000-0000-00000000e208',
    'authenticated',
    'authenticated',
    'account-setup-trim@example.invalid',
    '2026-12-11 00:00:00+00'
  ),
  (
    '00000000-0000-0000-0000-00000000e209',
    'authenticated',
    'authenticated',
    'account-setup-atomic@example.invalid',
    '2026-12-11 00:00:00+00'
  ),
  (
    '00000000-0000-0000-0000-00000000e210',
    'authenticated',
    'authenticated',
    'account-setup-case-duplicate@example.invalid',
    '2026-12-11 00:00:00+00'
  );

set local role anon;

select extensions.throws_ok(
  $$select * from public.complete_profile_setup('anonymous_user')$$,
  '42501',
  null,
  'anon cannot execute account setup'
);

reset role;
set local role authenticated;

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-0000-0000-00000000e201',
  true
);

select extensions.throws_ok(
  $$select * from public.complete_profile_setup('unverified_user')$$,
  '42501',
  null,
  'unverified Auth users cannot complete profile setup'
);

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-0000-0000-00000000e202',
  true
);

select extensions.is(
  (public.complete_profile_setup('Kara_Smith')).id,
  '00000000-0000-0000-0000-00000000e202'::uuid,
  'a verified caller creates a profile whose ID is auth.uid()'
);

select extensions.is(
  (
    select username
    from public.profiles
    where id = '00000000-0000-0000-0000-00000000e202'
  ),
  'Kara_Smith',
  'the stored username preserves its supplied case'
);

select extensions.is(
  (
    select avatar_path
    from public.profiles
    where id = '00000000-0000-0000-0000-00000000e202'
  ),
  null::text,
  'new profiles start with a NULL avatar_path'
);

select extensions.is(
  (
    select is_anonymized
    from public.profiles
    where id = '00000000-0000-0000-0000-00000000e202'
  ),
  false,
  'new profiles start with is_anonymized false'
);

select extensions.is(
  (
    select user_id
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-00000000e202'
  ),
  '00000000-0000-0000-0000-00000000e202'::uuid,
  'the new Stats row belongs to auth.uid()'
);

select extensions.ok(
  exists (
    select 1
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-00000000e202'
      and daily_streak = 0
      and longest_streak = 0
      and last_activity_date is null
      and updated_at = transaction_timestamp()
  ),
  'new Stats rows use all schema defaults'
);

select extensions.set_eq(
  $query$
    select id
    from public.profiles
    where id = '00000000-0000-0000-0000-00000000e202'
  $query$,
  $expected$
    values ('00000000-0000-0000-0000-00000000e202'::uuid)
  $expected$,
  'authenticated callers can set up only the profile identified by auth.uid()'
);

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-0000-0000-00000000e210',
  true
);

select extensions.throws_ok(
  $$select * from public.complete_profile_setup('kara_smith')$$,
  '23505',
  null,
  'usernames differing only by case are rejected'
);

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-0000-0000-00000000e202',
  true
);

select extensions.throws_ok(
  $$select * from public.complete_profile_setup('another_name')$$,
  'P0001',
  null,
  'a caller with an existing profile cannot complete setup twice'
);

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-0000-0000-00000000e203',
  true
);

select extensions.throws_ok(
  $$select * from public.complete_profile_setup('ab')$$,
  '22023',
  null,
  'two-character usernames are rejected'
);

select extensions.throws_ok(
  $$select * from public.complete_profile_setup(pg_catalog.repeat('a', 31))$$,
  '22023',
  null,
  '31-character usernames are rejected'
);

select extensions.throws_ok(
  $$select * from public.complete_profile_setup('bad name')$$,
  '22023',
  null,
  'usernames containing spaces are rejected'
);

select extensions.throws_ok(
  $$select * from public.complete_profile_setup('bad!name')$$,
  '22023',
  null,
  'punctuation outside underscore and hyphen is rejected'
);

select extensions.is(
  (public.complete_profile_setup('abc')).id,
  '00000000-0000-0000-0000-00000000e203'::uuid,
  'three-character usernames are accepted'
);

select extensions.is(
  (
    select username
    from public.profiles
    where id = '00000000-0000-0000-0000-00000000e203'
  ),
  'abc',
  'ASCII letters are accepted'
);

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-0000-0000-00000000e204',
  true
);

select extensions.is(
  pg_catalog.char_length(
    (public.complete_profile_setup(pg_catalog.repeat('a', 30))).username
  ),
  30,
  '30-character usernames are accepted'
);

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-0000-0000-00000000e205',
  true
);

select extensions.is(
  (public.complete_profile_setup('123')).username,
  '123',
  'digits are accepted'
);

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-0000-0000-00000000e206',
  true
);

select extensions.is(
  (public.complete_profile_setup('ab_')).username,
  'ab_',
  'underscores are accepted'
);

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-0000-0000-00000000e207',
  true
);

select extensions.is(
  (public.complete_profile_setup('a-b')).username,
  'a-b',
  'hyphens are accepted'
);

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-0000-0000-00000000e208',
  true
);

select extensions.is(
  (public.complete_profile_setup('  Trim_Name  ')).username,
  'Trim_Name',
  'leading and trailing whitespace is trimmed before validation and storage'
);

reset role;

create function public.test_fail_account_setup_stats_insert()
returns trigger
language plpgsql
as $test$
begin
  if new.user_id = '00000000-0000-0000-0000-00000000e209'::uuid then
    raise exception using
      errcode = 'P0001',
      message = 'forced account-setup test failure';
  end if;

  return new;
end;
$test$;

create trigger test_fail_account_setup_stats_insert
before insert on public.user_stats
for each row
execute function public.test_fail_account_setup_stats_insert();

set local role authenticated;

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-0000-0000-00000000e209',
  true
);

select extensions.throws_ok(
  $$select * from public.complete_profile_setup('atomic_user')$$,
  'P0001',
  null,
  'a Stats insert failure aborts account setup'
);

select extensions.is(
  (
    select count(*)::integer
    from public.profiles
    where id = '00000000-0000-0000-0000-00000000e209'
  ),
  0,
  'a failed Stats insert leaves no partial profile'
);

select extensions.is(
  (
    select count(*)::integer
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-00000000e209'
  ),
  0,
  'a failed Stats insert leaves no partial Stats row'
);

reset role;
drop trigger test_fail_account_setup_stats_insert on public.user_stats;
drop function public.test_fail_account_setup_stats_insert();

select * from extensions.finish();

rollback;
