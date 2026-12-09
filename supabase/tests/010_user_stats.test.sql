begin;

select extensions.plan(20);

select extensions.ok(
  to_regclass('public.user_stats') is not null,
  'user_stats table exists'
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
      and table_name = 'user_stats'
  ),
  jsonb_build_array(
    jsonb_build_object('name', 'user_id', 'type', 'uuid', 'nullable', 'NO', 'default', null),
    jsonb_build_object('name', 'daily_streak', 'type', 'integer', 'nullable', 'NO', 'default', '0'),
    jsonb_build_object('name', 'longest_streak', 'type', 'integer', 'nullable', 'NO', 'default', '0'),
    jsonb_build_object('name', 'last_activity_date', 'type', 'date', 'nullable', 'YES', 'default', null),
    jsonb_build_object(
      'name', 'updated_at',
      'type', 'timestamp with time zone',
      'nullable', 'NO',
      'default', 'now()'
    )
  ),
  'user_stats columns have the expected types, nullability, and defaults'
);

select extensions.ok(
  not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'user_stats'
      and column_name = 'id'
  ),
  'user_stats has no separate id column'
);

select extensions.ok(
  not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'user_stats'
      and column_name in (
        'projects_completed',
        'patterns_created',
        'tutorials_created',
        'tutorials_completed',
        'reviews_created',
        'project_types_made',
        'materials_logged'
      )
  ),
  'derived statistics are not persisted as columns'
);

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.user_stats'::regclass
      and c.contype = 'p'
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.user_stats'::regclass
            and a.attname = 'user_id'
        )
      ]::smallint[]
  ),
  'user_id is the user_stats primary key'
);

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.user_stats'::regclass
      and c.contype = 'f'
      and c.confrelid = 'public.profiles'::regclass
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.user_stats'::regclass
            and a.attname = 'user_id'
        )
      ]::smallint[]
      and c.confkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.profiles'::regclass
            and a.attname = 'id'
        )
      ]::smallint[]
      and c.confdeltype = 'c'
  ),
  'user_id references profiles(id) with ON DELETE CASCADE'
);

insert into auth.users (id, aud, role, email)
values
  (
    '00000000-0000-0000-0000-000000003101',
    'authenticated',
    'authenticated',
    'user-stats-defaults@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-000000003102',
    'authenticated',
    'authenticated',
    'user-stats-zero@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-000000003103',
    'authenticated',
    'authenticated',
    'user-stats-values@example.invalid'
  );

insert into public.profiles (id, username)
values
  ('00000000-0000-0000-0000-000000003101', 'user-stats-defaults'),
  ('00000000-0000-0000-0000-000000003102', 'user-stats-zero'),
  ('00000000-0000-0000-0000-000000003103', 'user-stats-values');

insert into public.user_stats (user_id)
values ('00000000-0000-0000-0000-000000003101');

insert into public.user_stats (user_id, daily_streak, longest_streak)
values ('00000000-0000-0000-0000-000000003102', 0, 0);

insert into public.user_stats (
  user_id,
  daily_streak,
  longest_streak,
  last_activity_date,
  updated_at
)
values (
  '00000000-0000-0000-0000-000000003103',
  5,
  12,
  '2026-12-08',
  '2000-01-01 00:00:00+00'
);

select extensions.ok(
  exists (
    select 1
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-000000003101'
  ),
  'a valid profile can have a Stats row'
);

select extensions.is(
  (
    select daily_streak
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-000000003101'
  ),
  0,
  'daily_streak defaults to zero'
);

select extensions.is(
  (
    select longest_streak
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-000000003101'
  ),
  0,
  'longest_streak defaults to zero'
);

select extensions.ok(
  exists (
    select 1
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-000000003102'
      and daily_streak = 0
  )
  and exists (
    select 1
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-000000003103'
      and daily_streak > 0
  ),
  'daily_streak accepts zero and positive integers'
);

select extensions.ok(
  exists (
    select 1
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-000000003102'
      and longest_streak = 0
  )
  and exists (
    select 1
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-000000003103'
      and longest_streak > 0
  ),
  'longest_streak accepts zero and positive integers'
);

select extensions.throws_ok(
  $query$
    insert into public.user_stats (user_id)
    values ('00000000-0000-0000-0000-000000003199')
  $query$,
  '23503',
  'insert or update on table "user_stats" violates foreign key constraint "user_stats_user_id_fkey"',
  'user_stats rejects an unknown profile'
);

select extensions.throws_ok(
  $query$
    insert into public.user_stats (user_id)
    values ('00000000-0000-0000-0000-000000003101')
  $query$,
  '23505',
  'duplicate key value violates unique constraint "user_stats_pkey"',
  'a profile cannot have more than one Stats row'
);

select extensions.throws_ok(
  $query$
    update public.user_stats
    set daily_streak = -1
    where user_id = '00000000-0000-0000-0000-000000003103'
  $query$,
  '23514',
  'new row for relation "user_stats" violates check constraint "user_stats_daily_streak_check"',
  'negative daily_streak is rejected'
);

select extensions.throws_ok(
  $query$
    update public.user_stats
    set longest_streak = -1
    where user_id = '00000000-0000-0000-0000-000000003103'
  $query$,
  '23514',
  'new row for relation "user_stats" violates check constraint "user_stats_longest_streak_check"',
  'negative longest_streak is rejected'
);

select extensions.ok(
  (
    select last_activity_date is null
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-000000003102'
  ),
  'last_activity_date accepts NULL'
);

select extensions.is(
  (
    select last_activity_date
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-000000003103'
  ),
  '2026-12-08'::date,
  'last_activity_date accepts a calendar date'
);

select extensions.ok(
  (
    select updated_at = transaction_timestamp()
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-000000003101'
  ),
  'updated_at defaults to now()'
);

update public.user_stats
set daily_streak = 6
where user_id = '00000000-0000-0000-0000-000000003103';

select extensions.ok(
  (
    select updated_at > '2000-01-01 00:00:00+00'
      and updated_at = transaction_timestamp()
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-000000003103'
  ),
  'updating Stats advances updated_at through the shared trigger'
);

delete from public.profiles
where id = '00000000-0000-0000-0000-000000003102';

select extensions.ok(
  not exists (
    select 1
    from public.user_stats
    where user_id = '00000000-0000-0000-0000-000000003102'
  ),
  'deleting the owning profile cascades its Stats row'
);

select * from extensions.finish();

rollback;
