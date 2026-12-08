begin;

select extensions.plan(10);

select extensions.ok(
  to_regclass('public.profiles') is not null,
  'profiles table exists'
);

select extensions.is(
  (
    select jsonb_agg(
      jsonb_build_object(
        'name', column_name,
        'type', data_type,
        'nullable', is_nullable,
        'default', column_default
      )
      order by ordinal_position
    )
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
  ),
  jsonb_build_array(
    jsonb_build_object(
      'name', 'id',
      'type', 'uuid',
      'nullable', 'NO',
      'default', null
    ),
    jsonb_build_object(
      'name', 'username',
      'type', 'text',
      'nullable', 'NO',
      'default', null
    ),
    jsonb_build_object(
      'name', 'avatar_path',
      'type', 'text',
      'nullable', 'YES',
      'default', null
    ),
    jsonb_build_object(
      'name', 'is_anonymized',
      'type', 'boolean',
      'nullable', 'NO',
      'default', 'false'
    ),
    jsonb_build_object(
      'name', 'created_at',
      'type', 'timestamp with time zone',
      'nullable', 'NO',
      'default', 'now()'
    ),
    jsonb_build_object(
      'name', 'updated_at',
      'type', 'timestamp with time zone',
      'nullable', 'NO',
      'default', 'now()'
    )
  ),
  'profiles columns have the expected types, nullability, and defaults'
);

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.profiles'::regclass
      and c.contype = 'p'
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.profiles'::regclass
            and a.attname = 'id'
        )
      ]::smallint[]
  ),
  'id is the profiles primary key'
);

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.profiles'::regclass
      and c.contype = 'f'
      and c.confrelid = 'auth.users'::regclass
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.profiles'::regclass
            and a.attname = 'id'
        )
      ]::smallint[]
      and c.confkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'auth.users'::regclass
            and a.attname = 'id'
        )
      ]::smallint[]
      and c.confdeltype = 'r'
  ),
  'id references auth.users(id) with ON DELETE RESTRICT'
);

insert into auth.users (id, aud, role, email)
values
  (
    '00000000-0000-0000-0000-000000000201',
    'authenticated',
    'authenticated',
    'profiles-test-primary@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-000000000202',
    'authenticated',
    'authenticated',
    'profiles-test-duplicate@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-000000000203',
    'authenticated',
    'authenticated',
    'profiles-test-updated-at@example.invalid'
  );

select extensions.throws_ok(
  $query$
    insert into public.profiles (id, username)
    values ('00000000-0000-0000-0000-000000000299', 'orphan-profile')
  $query$,
  '23503',
  'insert or update on table "profiles" violates foreign key constraint "profiles_id_fkey"',
  'profiles rejects an ID with no auth.users row'
);

insert into public.profiles (id, username, avatar_path)
values (
  '00000000-0000-0000-0000-000000000201',
  'CaseSensitiveName',
  null
);

select extensions.throws_ok(
  $query$
    insert into public.profiles (id, username)
    values (
      '00000000-0000-0000-0000-000000000202',
      'casesensitivename'
    )
  $query$,
  '23505',
  'duplicate key value violates unique constraint "profiles_username_lower_idx"',
  'profiles rejects usernames that differ only by case'
);

select extensions.ok(
  (select avatar_path is null
   from public.profiles
   where id = '00000000-0000-0000-0000-000000000201'),
  'avatar_path accepts NULL'
);

select extensions.is(
  (select is_anonymized
   from public.profiles
   where id = '00000000-0000-0000-0000-000000000201'),
  false,
  'is_anonymized defaults to false'
);

select extensions.ok(
  (
    select created_at = transaction_timestamp()
      and updated_at = transaction_timestamp()
    from public.profiles
    where id = '00000000-0000-0000-0000-000000000201'
  ),
  'created_at and updated_at default to now()'
);

insert into public.profiles (id, username, updated_at)
values (
  '00000000-0000-0000-0000-000000000203',
  'updated-at-trigger-test',
  '2000-01-01 00:00:00+00'
);

update public.profiles
set username = 'updated-at-trigger-test-renamed'
where id = '00000000-0000-0000-0000-000000000203';

select extensions.ok(
  (
    select updated_at > '2000-01-01 00:00:00+00'
      and updated_at = transaction_timestamp()
    from public.profiles
    where id = '00000000-0000-0000-0000-000000000203'
  ),
  'updating a profile advances updated_at through the shared trigger'
);

select * from extensions.finish();

rollback;
