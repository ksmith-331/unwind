begin;

select extensions.plan(32);

select extensions.ok(
  to_regclass('public.user_patterns') is not null,
  'user_patterns table exists'
);

select extensions.ok(
  to_regclass('public.user_tutorials') is not null,
  'user_tutorials table exists'
);

select extensions.is(
  (
    select jsonb_agg(
      jsonb_build_object(
        'name', column_name,
        'type', data_type,
        'nullable', is_nullable
      )
      order by ordinal_position
    )
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'user_patterns'
  ),
  jsonb_build_array(
    jsonb_build_object('name', 'id', 'type', 'uuid', 'nullable', 'NO'),
    jsonb_build_object('name', 'user_id', 'type', 'uuid', 'nullable', 'NO'),
    jsonb_build_object('name', 'pattern_id', 'type', 'uuid', 'nullable', 'NO'),
    jsonb_build_object('name', 'status', 'type', 'USER-DEFINED', 'nullable', 'NO'),
    jsonb_build_object('name', 'percent_progress', 'type', 'numeric', 'nullable', 'NO'),
    jsonb_build_object(
      'name', 'saved_at',
      'type', 'timestamp with time zone',
      'nullable', 'YES'
    ),
    jsonb_build_object(
      'name', 'started_at',
      'type', 'timestamp with time zone',
      'nullable', 'YES'
    ),
    jsonb_build_object(
      'name', 'completed_at',
      'type', 'timestamp with time zone',
      'nullable', 'YES'
    ),
    jsonb_build_object(
      'name', 'created_at',
      'type', 'timestamp with time zone',
      'nullable', 'NO'
    ),
    jsonb_build_object(
      'name', 'updated_at',
      'type', 'timestamp with time zone',
      'nullable', 'NO'
    )
  ),
  'user_patterns has the expected columns, types, and nullability'
);

select extensions.is(
  (
    select jsonb_agg(
      jsonb_build_object(
        'name', column_name,
        'type', data_type,
        'nullable', is_nullable
      )
      order by ordinal_position
    )
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'user_tutorials'
  ),
  jsonb_build_array(
    jsonb_build_object('name', 'id', 'type', 'uuid', 'nullable', 'NO'),
    jsonb_build_object('name', 'user_id', 'type', 'uuid', 'nullable', 'NO'),
    jsonb_build_object('name', 'tutorial_id', 'type', 'uuid', 'nullable', 'NO'),
    jsonb_build_object('name', 'status', 'type', 'USER-DEFINED', 'nullable', 'NO'),
    jsonb_build_object('name', 'percent_progress', 'type', 'numeric', 'nullable', 'NO'),
    jsonb_build_object(
      'name', 'saved_at',
      'type', 'timestamp with time zone',
      'nullable', 'YES'
    ),
    jsonb_build_object(
      'name', 'started_at',
      'type', 'timestamp with time zone',
      'nullable', 'YES'
    ),
    jsonb_build_object(
      'name', 'completed_at',
      'type', 'timestamp with time zone',
      'nullable', 'YES'
    ),
    jsonb_build_object(
      'name', 'created_at',
      'type', 'timestamp with time zone',
      'nullable', 'NO'
    ),
    jsonb_build_object(
      'name', 'updated_at',
      'type', 'timestamp with time zone',
      'nullable', 'NO'
    )
  ),
  'user_tutorials has the expected columns, types, and nullability'
);

select extensions.is(
  (
    select count(*)::integer
    from information_schema.columns
    where table_schema = 'public'
      and column_name = 'status'
      and udt_name = 'project_status'
      and table_name in ('user_patterns', 'user_tutorials')
  ),
  2,
  'both status columns use project_status'
);

select extensions.is(
  (
    select count(*)::integer
    from pg_constraint as c
    where c.contype = 'p'
      and c.conrelid in (
        'public.user_patterns'::regclass,
        'public.user_tutorials'::regclass
      )
  ),
  2,
  'both tables have primary keys'
);

select extensions.is(
  (
    select count(*)::integer
    from information_schema.columns
    where table_schema = 'public'
      and table_name in ('user_patterns', 'user_tutorials')
      and column_name = 'percent_progress'
      and numeric_precision = 5
      and numeric_scale = 2
  ),
  2,
  'both percent_progress columns use numeric(5,2)'
);

insert into auth.users (id, aud, role, email)
values
  (
    '00000000-0000-0000-0000-000000000801',
    'authenticated',
    'authenticated',
    'state-test-creator@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-000000000802',
    'authenticated',
    'authenticated',
    'state-test-owner@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-000000000803',
    'authenticated',
    'authenticated',
    'state-test-cascade@example.invalid'
  );

insert into public.profiles (id, username)
values
  ('00000000-0000-0000-0000-000000000801', 'state-test-creator'),
  ('00000000-0000-0000-0000-000000000802', 'state-test-owner'),
  ('00000000-0000-0000-0000-000000000803', 'state-test-cascade');

insert into public.project_types (id, name)
values ('00000000-0000-0000-0000-000000000801', 'state-test-type');

insert into public.project_subtypes (id, project_type_id, name)
values (
  '00000000-0000-0000-0000-000000000811',
  '00000000-0000-0000-0000-000000000801',
  'state-test-subtype'
);

insert into public.patterns (id, project_type_id, name, created_by)
values
  (
    '00000000-0000-0000-0000-000000000901',
    '00000000-0000-0000-0000-000000000801',
    'state-test-pattern-base',
    '00000000-0000-0000-0000-000000000801'
  ),
  (
    '00000000-0000-0000-0000-000000000910',
    '00000000-0000-0000-0000-000000000801',
    'state-test-pattern-saved-not-started',
    '00000000-0000-0000-0000-000000000801'
  ),
  (
    '00000000-0000-0000-0000-000000000911',
    '00000000-0000-0000-0000-000000000801',
    'state-test-pattern-saved-in-progress',
    '00000000-0000-0000-0000-000000000801'
  ),
  (
    '00000000-0000-0000-0000-000000000912',
    '00000000-0000-0000-0000-000000000801',
    'state-test-pattern-saved-completed',
    '00000000-0000-0000-0000-000000000801'
  ),
  (
    '00000000-0000-0000-0000-000000000913',
    '00000000-0000-0000-0000-000000000801',
    'state-test-pattern-unsaved-not-started',
    '00000000-0000-0000-0000-000000000801'
  ),
  (
    '00000000-0000-0000-0000-000000000914',
    '00000000-0000-0000-0000-000000000801',
    'state-test-pattern-unsaved-in-progress',
    '00000000-0000-0000-0000-000000000801'
  ),
  (
    '00000000-0000-0000-0000-000000000915',
    '00000000-0000-0000-0000-000000000801',
    'state-test-pattern-unsaved-completed',
    '00000000-0000-0000-0000-000000000801'
  ),
  (
    '00000000-0000-0000-0000-000000000930',
    '00000000-0000-0000-0000-000000000801',
    'state-test-pattern-cascade',
    '00000000-0000-0000-0000-000000000801'
  );

insert into public.tutorials (id, project_type_id, name, created_by)
values
  (
    '00000000-0000-0000-0000-000000000902',
    '00000000-0000-0000-0000-000000000801',
    'state-test-tutorial-base',
    '00000000-0000-0000-0000-000000000801'
  ),
  (
    '00000000-0000-0000-0000-000000000920',
    '00000000-0000-0000-0000-000000000801',
    'state-test-tutorial-saved-not-started',
    '00000000-0000-0000-0000-000000000801'
  ),
  (
    '00000000-0000-0000-0000-000000000921',
    '00000000-0000-0000-0000-000000000801',
    'state-test-tutorial-saved-in-progress',
    '00000000-0000-0000-0000-000000000801'
  ),
  (
    '00000000-0000-0000-0000-000000000922',
    '00000000-0000-0000-0000-000000000801',
    'state-test-tutorial-saved-completed',
    '00000000-0000-0000-0000-000000000801'
  ),
  (
    '00000000-0000-0000-0000-000000000923',
    '00000000-0000-0000-0000-000000000801',
    'state-test-tutorial-unsaved-not-started',
    '00000000-0000-0000-0000-000000000801'
  ),
  (
    '00000000-0000-0000-0000-000000000924',
    '00000000-0000-0000-0000-000000000801',
    'state-test-tutorial-unsaved-in-progress',
    '00000000-0000-0000-0000-000000000801'
  ),
  (
    '00000000-0000-0000-0000-000000000925',
    '00000000-0000-0000-0000-000000000801',
    'state-test-tutorial-unsaved-completed',
    '00000000-0000-0000-0000-000000000801'
  ),
  (
    '00000000-0000-0000-0000-000000000931',
    '00000000-0000-0000-0000-000000000801',
    'state-test-tutorial-cascade',
    '00000000-0000-0000-0000-000000000801'
  );

select extensions.is(
  (
    select count(*)::integer
    from pg_constraint as c
    where c.conrelid in (
      'public.user_patterns'::regclass,
      'public.user_tutorials'::regclass
    )
      and c.contype = 'f'
      and (
        (c.conname like 'user_%_user_id_fkey' and c.confdeltype = 'c')
        or (
          c.conname in (
            'user_patterns_pattern_id_fkey',
            'user_tutorials_tutorial_id_fkey'
          )
          and c.confdeltype = 'r'
        )
      )
  ),
  4,
  'user and content foreign keys have the required cascade/restrict behavior'
);

insert into public.user_patterns (user_id, pattern_id)
values (
  '00000000-0000-0000-0000-000000000802',
  '00000000-0000-0000-0000-000000000901'
);

insert into public.user_tutorials (user_id, tutorial_id)
values (
  '00000000-0000-0000-0000-000000000802',
  '00000000-0000-0000-0000-000000000902'
);

select extensions.is(
  (
    select count(*)::integer
    from public.user_patterns
    where user_id = '00000000-0000-0000-0000-000000000802'
      and pattern_id = '00000000-0000-0000-0000-000000000901'
      and status = 'NOT_STARTED'
      and percent_progress = 0
      and saved_at is null
  ),
  1,
  'user_patterns UUID, status, and percent_progress defaults work'
);

select extensions.is(
  (
    select count(*)::integer
    from public.user_tutorials
    where user_id = '00000000-0000-0000-0000-000000000802'
      and tutorial_id = '00000000-0000-0000-0000-000000000902'
      and status = 'NOT_STARTED'
      and percent_progress = 0
      and saved_at is null
  ),
  1,
  'user_tutorials UUID, status, and percent_progress defaults work'
);

select extensions.ok(
  (
    select created_at = transaction_timestamp()
      and updated_at = transaction_timestamp()
    from public.user_patterns
    where pattern_id = '00000000-0000-0000-0000-000000000901'
  ),
  'user_patterns created_at and updated_at default to now()'
);

select extensions.ok(
  (
    select created_at = transaction_timestamp()
      and updated_at = transaction_timestamp()
    from public.user_tutorials
    where tutorial_id = '00000000-0000-0000-0000-000000000902'
  ),
  'user_tutorials created_at and updated_at default to now()'
);

update public.user_patterns
set updated_at = '2000-01-01 00:00:00+00'
where pattern_id = '00000000-0000-0000-0000-000000000901';

update public.user_patterns
set percent_progress = 10.25
where pattern_id = '00000000-0000-0000-0000-000000000901';

select extensions.ok(
  (
    select updated_at > '2000-01-01 00:00:00+00'
      and updated_at = transaction_timestamp()
    from public.user_patterns
    where pattern_id = '00000000-0000-0000-0000-000000000901'
  ),
  'user_patterns updates advance updated_at'
);

update public.user_tutorials
set updated_at = '2000-01-01 00:00:00+00'
where tutorial_id = '00000000-0000-0000-0000-000000000902';

update public.user_tutorials
set percent_progress = 10.25
where tutorial_id = '00000000-0000-0000-0000-000000000902';

select extensions.ok(
  (
    select updated_at > '2000-01-01 00:00:00+00'
      and updated_at = transaction_timestamp()
    from public.user_tutorials
    where tutorial_id = '00000000-0000-0000-0000-000000000902'
  ),
  'user_tutorials updates advance updated_at'
);

select extensions.throws_ok(
  $query$
    insert into public.user_patterns (user_id, pattern_id)
    values (
      '00000000-0000-0000-0000-000000000899',
      '00000000-0000-0000-0000-000000000930'
    )
  $query$,
  '23503',
  'insert or update on table "user_patterns" violates foreign key constraint "user_patterns_user_id_fkey"',
  'user_patterns rejects an unknown profile'
);

select extensions.throws_ok(
  $query$
    insert into public.user_patterns (user_id, pattern_id)
    values (
      '00000000-0000-0000-0000-000000000802',
      '00000000-0000-0000-0000-000000000999'
    )
  $query$,
  '23503',
  'insert or update on table "user_patterns" violates foreign key constraint "user_patterns_pattern_id_fkey"',
  'user_patterns rejects an unknown Pattern'
);

select extensions.throws_ok(
  $query$
    insert into public.user_tutorials (user_id, tutorial_id)
    values (
      '00000000-0000-0000-0000-000000000899',
      '00000000-0000-0000-0000-000000000931'
    )
  $query$,
  '23503',
  'insert or update on table "user_tutorials" violates foreign key constraint "user_tutorials_user_id_fkey"',
  'user_tutorials rejects an unknown profile'
);

select extensions.throws_ok(
  $query$
    insert into public.user_tutorials (user_id, tutorial_id)
    values (
      '00000000-0000-0000-0000-000000000802',
      '00000000-0000-0000-0000-000000000998'
    )
  $query$,
  '23503',
  'insert or update on table "user_tutorials" violates foreign key constraint "user_tutorials_tutorial_id_fkey"',
  'user_tutorials rejects an unknown Tutorial'
);

insert into public.user_patterns (
  user_id,
  pattern_id,
  status,
  percent_progress,
  saved_at
)
values
  (
    '00000000-0000-0000-0000-000000000802',
    '00000000-0000-0000-0000-000000000910',
    'NOT_STARTED',
    12.50,
    transaction_timestamp()
  ),
  (
    '00000000-0000-0000-0000-000000000802',
    '00000000-0000-0000-0000-000000000911',
    'IN_PROGRESS',
    0,
    transaction_timestamp()
  ),
  (
    '00000000-0000-0000-0000-000000000802',
    '00000000-0000-0000-0000-000000000912',
    'COMPLETED',
    50,
    transaction_timestamp()
  ),
  (
    '00000000-0000-0000-0000-000000000802',
    '00000000-0000-0000-0000-000000000913',
    'NOT_STARTED',
    100,
    null
  ),
  (
    '00000000-0000-0000-0000-000000000802',
    '00000000-0000-0000-0000-000000000914',
    'IN_PROGRESS',
    10.25,
    null
  ),
  (
    '00000000-0000-0000-0000-000000000802',
    '00000000-0000-0000-0000-000000000915',
    'COMPLETED',
    0,
    null
  );

insert into public.user_tutorials (
  user_id,
  tutorial_id,
  status,
  percent_progress,
  saved_at
)
values
  (
    '00000000-0000-0000-0000-000000000802',
    '00000000-0000-0000-0000-000000000920',
    'NOT_STARTED',
    12.50,
    transaction_timestamp()
  ),
  (
    '00000000-0000-0000-0000-000000000802',
    '00000000-0000-0000-0000-000000000921',
    'IN_PROGRESS',
    0,
    transaction_timestamp()
  ),
  (
    '00000000-0000-0000-0000-000000000802',
    '00000000-0000-0000-0000-000000000922',
    'COMPLETED',
    50,
    transaction_timestamp()
  ),
  (
    '00000000-0000-0000-0000-000000000802',
    '00000000-0000-0000-0000-000000000923',
    'NOT_STARTED',
    100,
    null
  ),
  (
    '00000000-0000-0000-0000-000000000802',
    '00000000-0000-0000-0000-000000000924',
    'IN_PROGRESS',
    10.25,
    null
  ),
  (
    '00000000-0000-0000-0000-000000000802',
    '00000000-0000-0000-0000-000000000925',
    'COMPLETED',
    0,
    null
  );

select extensions.ok(
  (
    select count(*) = 6
      and count(*) filter (
        where saved_at is not null and status = 'NOT_STARTED'
      ) = 1
      and count(*) filter (
        where saved_at is not null and status = 'IN_PROGRESS'
      ) = 1
      and count(*) filter (
        where saved_at is not null and status = 'COMPLETED'
      ) = 1
      and count(*) filter (
        where saved_at is null and status = 'NOT_STARTED'
      ) = 1
      and count(*) filter (
        where saved_at is null and status = 'IN_PROGRESS'
      ) = 1
      and count(*) filter (
        where saved_at is null and status = 'COMPLETED'
      ) = 1
      and min(percent_progress) = 0
      and max(percent_progress) = 100
      and bool_or(percent_progress = 10.25)
      and bool_or(percent_progress = 50)
      and bool_or(percent_progress = 12.50)
    from public.user_patterns
    where pattern_id between
      '00000000-0000-0000-0000-000000000910'::uuid
      and '00000000-0000-0000-0000-000000000915'::uuid
  ),
  'user_patterns permits all Saved/progress combinations and valid progress values'
);

select extensions.ok(
  (
    select count(*) = 6
      and count(*) filter (
        where saved_at is not null and status = 'NOT_STARTED'
      ) = 1
      and count(*) filter (
        where saved_at is not null and status = 'IN_PROGRESS'
      ) = 1
      and count(*) filter (
        where saved_at is not null and status = 'COMPLETED'
      ) = 1
      and count(*) filter (
        where saved_at is null and status = 'NOT_STARTED'
      ) = 1
      and count(*) filter (
        where saved_at is null and status = 'IN_PROGRESS'
      ) = 1
      and count(*) filter (
        where saved_at is null and status = 'COMPLETED'
      ) = 1
      and min(percent_progress) = 0
      and max(percent_progress) = 100
      and bool_or(percent_progress = 10.25)
      and bool_or(percent_progress = 50)
      and bool_or(percent_progress = 12.50)
    from public.user_tutorials
    where tutorial_id between
      '00000000-0000-0000-0000-000000000920'::uuid
      and '00000000-0000-0000-0000-000000000925'::uuid
  ),
  'user_tutorials permits all Saved/progress combinations and valid progress values'
);

select extensions.ok(
  (
    select count(*) = 6
      and bool_and(started_at is null)
      and bool_and(completed_at is null)
    from public.user_patterns
    where pattern_id between
      '00000000-0000-0000-0000-000000000910'::uuid
      and '00000000-0000-0000-0000-000000000915'::uuid
  ),
  'user_patterns allows NULL started_at and completed_at'
);

select extensions.ok(
  (
    select count(*) = 6
      and bool_and(started_at is null)
      and bool_and(completed_at is null)
    from public.user_tutorials
    where tutorial_id between
      '00000000-0000-0000-0000-000000000920'::uuid
      and '00000000-0000-0000-0000-000000000925'::uuid
  ),
  'user_tutorials allows NULL started_at and completed_at'
);

select extensions.throws_ok(
  $query$
    insert into public.user_patterns (
      user_id,
      pattern_id,
      percent_progress
    )
    values (
      '00000000-0000-0000-0000-000000000802',
      '00000000-0000-0000-0000-000000000930',
      -0.01
    )
  $query$,
  '23514',
  'new row for relation "user_patterns" violates check constraint "user_patterns_percent_progress_check"',
  'user_patterns rejects progress below zero'
);

select extensions.throws_ok(
  $query$
    insert into public.user_patterns (
      user_id,
      pattern_id,
      percent_progress
    )
    values (
      '00000000-0000-0000-0000-000000000802',
      '00000000-0000-0000-0000-000000000930',
      100.01
    )
  $query$,
  '23514',
  'new row for relation "user_patterns" violates check constraint "user_patterns_percent_progress_check"',
  'user_patterns rejects progress above one hundred'
);

select extensions.throws_ok(
  $query$
    insert into public.user_tutorials (
      user_id,
      tutorial_id,
      percent_progress
    )
    values (
      '00000000-0000-0000-0000-000000000802',
      '00000000-0000-0000-0000-000000000931',
      -0.01
    )
  $query$,
  '23514',
  'new row for relation "user_tutorials" violates check constraint "user_tutorials_percent_progress_check"',
  'user_tutorials rejects progress below zero'
);

select extensions.throws_ok(
  $query$
    insert into public.user_tutorials (
      user_id,
      tutorial_id,
      percent_progress
    )
    values (
      '00000000-0000-0000-0000-000000000802',
      '00000000-0000-0000-0000-000000000931',
      100.01
    )
  $query$,
  '23514',
  'new row for relation "user_tutorials" violates check constraint "user_tutorials_percent_progress_check"',
  'user_tutorials rejects progress above one hundred'
);

select extensions.throws_ok(
  $query$
    insert into public.user_patterns (user_id, pattern_id)
    values (
      '00000000-0000-0000-0000-000000000802',
      '00000000-0000-0000-0000-000000000901'
    )
  $query$,
  '23505',
  'duplicate key value violates unique constraint "user_patterns_user_id_pattern_id_key"',
  'user_patterns rejects duplicate user/content pairs'
);

select extensions.throws_ok(
  $query$
    insert into public.user_tutorials (user_id, tutorial_id)
    values (
      '00000000-0000-0000-0000-000000000802',
      '00000000-0000-0000-0000-000000000902'
    )
  $query$,
  '23505',
  'duplicate key value violates unique constraint "user_tutorials_user_id_tutorial_id_key"',
  'user_tutorials rejects duplicate user/content pairs'
);

select extensions.throws_ok(
  $query$
    delete from public.patterns
    where id = '00000000-0000-0000-0000-000000000901'
  $query$,
  '23503',
  'update or delete on table "patterns" violates foreign key constraint "user_patterns_pattern_id_fkey" on table "user_patterns"',
  'deleting a Pattern referenced by user state is restricted'
);

select extensions.throws_ok(
  $query$
    delete from public.tutorials
    where id = '00000000-0000-0000-0000-000000000902'
  $query$,
  '23503',
  'update or delete on table "tutorials" violates foreign key constraint "user_tutorials_tutorial_id_fkey" on table "user_tutorials"',
  'deleting a Tutorial referenced by user state is restricted'
);

insert into public.user_patterns (user_id, pattern_id, saved_at)
values (
  '00000000-0000-0000-0000-000000000803',
  '00000000-0000-0000-0000-000000000930',
  transaction_timestamp()
);

insert into public.user_tutorials (user_id, tutorial_id, saved_at)
values (
  '00000000-0000-0000-0000-000000000803',
  '00000000-0000-0000-0000-000000000931',
  transaction_timestamp()
);

delete from public.profiles
where id = '00000000-0000-0000-0000-000000000803';

select extensions.is(
  (
    select count(*)::integer
    from public.user_patterns
    where user_id = '00000000-0000-0000-0000-000000000803'
  ),
  0,
  'deleting a profile cascades its user_patterns rows'
);

select extensions.is(
  (
    select count(*)::integer
    from public.user_tutorials
    where user_id = '00000000-0000-0000-0000-000000000803'
  ),
  0,
  'deleting a profile cascades its user_tutorials rows'
);

select * from extensions.finish();

rollback;
