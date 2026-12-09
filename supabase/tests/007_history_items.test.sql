begin;

select extensions.plan(33);

select extensions.ok(
  to_regclass('public.history_items') is not null,
  'history_items table exists'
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
      and table_name = 'history_items'
  ),
  jsonb_build_array(
    jsonb_build_object('name', 'id', 'type', 'uuid', 'nullable', 'NO'),
    jsonb_build_object('name', 'user_id', 'type', 'uuid', 'nullable', 'NO'),
    jsonb_build_object('name', 'pattern_id', 'type', 'uuid', 'nullable', 'YES'),
    jsonb_build_object('name', 'tutorial_id', 'type', 'uuid', 'nullable', 'YES'),
    jsonb_build_object('name', 'status', 'type', 'USER-DEFINED', 'nullable', 'NO'),
    jsonb_build_object(
      'name', 'started_at',
      'type', 'timestamp with time zone',
      'nullable', 'NO'
    ),
    jsonb_build_object(
      'name', 'ended_at',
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
    )
  ),
  'history_items columns have the expected types and nullability'
);

select extensions.ok(
  exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'history_items'
      and column_name = 'status'
      and udt_name = 'history_status'
  ),
  'status uses history_status'
);

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.history_items'::regclass
      and c.contype = 'p'
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.history_items'::regclass
            and a.attname = 'id'
        )
      ]::smallint[]
  ),
  'id is the history_items primary key'
);

insert into auth.users (id, aud, role, email)
values
  (
    '00000000-0000-0000-0000-000000001001',
    'authenticated',
    'authenticated',
    'history-test-owner@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-000000001002',
    'authenticated',
    'authenticated',
    'history-test-second-owner@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-000000001003',
    'authenticated',
    'authenticated',
    'history-test-cascade-owner@example.invalid'
  );

insert into public.profiles (id, username)
values
  ('00000000-0000-0000-0000-000000001001', 'history-test-owner'),
  ('00000000-0000-0000-0000-000000001002', 'history-test-second-owner'),
  ('00000000-0000-0000-0000-000000001003', 'history-test-cascade-owner');

insert into public.project_types (id, name)
values ('00000000-0000-0000-0000-000000001101', 'history-test-type');

insert into public.project_subtypes (id, project_type_id, name)
values (
  '00000000-0000-0000-0000-000000001111',
  '00000000-0000-0000-0000-000000001101',
  'history-test-subtype'
);

insert into public.patterns (id, project_type_id, name, created_by)
values
  (
    '00000000-0000-0000-0000-000000001201',
    '00000000-0000-0000-0000-000000001101',
    'history-test-pattern-a',
    '00000000-0000-0000-0000-000000001001'
  ),
  (
    '00000000-0000-0000-0000-000000001202',
    '00000000-0000-0000-0000-000000001101',
    'history-test-pattern-b',
    '00000000-0000-0000-0000-000000001001'
  );

insert into public.tutorials (id, project_type_id, name, created_by)
values
  (
    '00000000-0000-0000-0000-000000001301',
    '00000000-0000-0000-0000-000000001101',
    'history-test-tutorial-a',
    '00000000-0000-0000-0000-000000001001'
  ),
  (
    '00000000-0000-0000-0000-000000001302',
    '00000000-0000-0000-0000-000000001101',
    'history-test-tutorial-b',
    '00000000-0000-0000-0000-000000001001'
  );

insert into public.history_items (user_id, pattern_id)
values (
  '00000000-0000-0000-0000-000000001001',
  '00000000-0000-0000-0000-000000001201'
);

insert into public.history_items (user_id, tutorial_id)
values (
  '00000000-0000-0000-0000-000000001001',
  '00000000-0000-0000-0000-000000001301'
);

select extensions.ok(
  (
    select id is not null
      and status = 'IN_PROGRESS'
      and started_at = transaction_timestamp()
      and created_at = transaction_timestamp()
    from public.history_items
    where user_id = '00000000-0000-0000-0000-000000001001'
      and pattern_id = '00000000-0000-0000-0000-000000001201'
  ),
  'UUID, IN_PROGRESS status, started_at, and created_at defaults work'
);

select extensions.ok(
  (
    select status = 'IN_PROGRESS'
      and started_at = transaction_timestamp()
      and created_at = transaction_timestamp()
    from public.history_items
    where user_id = '00000000-0000-0000-0000-000000001001'
      and tutorial_id = '00000000-0000-0000-0000-000000001301'
  ),
  'Tutorial occurrence defaults work'
);

select extensions.is(
  (
    select count(*)::integer
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'history_items'
      and column_name = 'updated_at'
  ),
  0,
  'history_items has no updated_at column'
);

select extensions.is(
  (
    select count(*)::integer
    from pg_constraint as c
    where c.conrelid = 'public.history_items'::regclass
      and c.contype = 'f'
      and (
        (c.conname = 'history_items_user_id_fkey' and c.confdeltype = 'c')
        or (
          c.conname in (
            'history_items_pattern_id_fkey',
            'history_items_tutorial_id_fkey'
          )
          and c.confdeltype = 'r'
        )
      )
  ),
  3,
  'History foreign keys cascade profiles and restrict content deletion'
);

select extensions.throws_ok(
  $query$
    insert into public.history_items (user_id, pattern_id)
    values (
      '00000000-0000-0000-0000-000000001099',
      '00000000-0000-0000-0000-000000001202'
    )
  $query$,
  '23503',
  'insert or update on table "history_items" violates foreign key constraint "history_items_user_id_fkey"',
  'history_items rejects an unknown profile'
);

select extensions.throws_ok(
  $query$
    insert into public.history_items (user_id, pattern_id)
    values (
      '00000000-0000-0000-0000-000000001001',
      '00000000-0000-0000-0000-000000001299'
    )
  $query$,
  '23503',
  'insert or update on table "history_items" violates foreign key constraint "history_items_pattern_id_fkey"',
  'history_items rejects an unknown Pattern'
);

select extensions.throws_ok(
  $query$
    insert into public.history_items (user_id, tutorial_id)
    values (
      '00000000-0000-0000-0000-000000001001',
      '00000000-0000-0000-0000-000000001399'
    )
  $query$,
  '23503',
  'insert or update on table "history_items" violates foreign key constraint "history_items_tutorial_id_fkey"',
  'history_items rejects an unknown Tutorial'
);

select extensions.ok(
  exists (
    select 1
    from public.history_items
    where user_id = '00000000-0000-0000-0000-000000001001'
      and pattern_id = '00000000-0000-0000-0000-000000001201'
      and tutorial_id is null
  ),
  'a Pattern-only occurrence succeeds'
);

select extensions.ok(
  exists (
    select 1
    from public.history_items
    where user_id = '00000000-0000-0000-0000-000000001001'
      and tutorial_id = '00000000-0000-0000-0000-000000001301'
      and pattern_id is null
  ),
  'a Tutorial-only occurrence succeeds'
);

select extensions.throws_ok(
  $query$
    insert into public.history_items (user_id, pattern_id, tutorial_id)
    values (
      '00000000-0000-0000-0000-000000001001',
      '00000000-0000-0000-0000-000000001201',
      '00000000-0000-0000-0000-000000001301'
    )
  $query$,
  '23514',
  'new row for relation "history_items" violates check constraint "history_items_exactly_one_content_check"',
  'an occurrence cannot reference both a Pattern and Tutorial'
);

select extensions.throws_ok(
  $query$
    insert into public.history_items (user_id)
    values ('00000000-0000-0000-0000-000000001001')
  $query$,
  '23514',
  'new row for relation "history_items" violates check constraint "history_items_exactly_one_content_check"',
  'an occurrence must reference either a Pattern or Tutorial'
);

select extensions.ok(
  (
    select status = 'IN_PROGRESS'
      and ended_at is null
      and completed_at is null
    from public.history_items
    where user_id = '00000000-0000-0000-0000-000000001001'
      and pattern_id = '00000000-0000-0000-0000-000000001201'
  ),
  'IN_PROGRESS occurrence with no end timestamps succeeds'
);

select extensions.throws_ok(
  $query$
    insert into public.history_items (
      user_id,
      pattern_id,
      status,
      ended_at
    )
    values (
      '00000000-0000-0000-0000-000000001001',
      '00000000-0000-0000-0000-000000001202',
      'IN_PROGRESS',
      now()
    )
  $query$,
  '23514',
  'new row for relation "history_items" violates check constraint "history_items_status_timestamps_check"',
  'IN_PROGRESS rejects ended_at'
);

select extensions.throws_ok(
  $query$
    insert into public.history_items (
      user_id,
      pattern_id,
      status,
      completed_at
    )
    values (
      '00000000-0000-0000-0000-000000001001',
      '00000000-0000-0000-0000-000000001202',
      'IN_PROGRESS',
      now()
    )
  $query$,
  '23514',
  'new row for relation "history_items" violates check constraint "history_items_status_timestamps_check"',
  'IN_PROGRESS rejects completed_at'
);

insert into public.history_items (
  user_id,
  pattern_id,
  status,
  ended_at,
  completed_at
)
values
  (
    '00000000-0000-0000-0000-000000001001',
    '00000000-0000-0000-0000-000000001201',
    'COMPLETED',
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000001001',
    '00000000-0000-0000-0000-000000001201',
    'COMPLETED',
    now(),
    now()
  );

select extensions.is(
  (
    select count(*)::integer
    from public.history_items
    where user_id = '00000000-0000-0000-0000-000000001001'
      and pattern_id = '00000000-0000-0000-0000-000000001201'
      and status = 'COMPLETED'
      and ended_at is not null
      and completed_at is not null
  ),
  2,
  'valid COMPLETED occurrences succeed and may repeat'
);

select extensions.throws_ok(
  $query$
    insert into public.history_items (
      user_id,
      pattern_id,
      status,
      completed_at
    )
    values (
      '00000000-0000-0000-0000-000000001001',
      '00000000-0000-0000-0000-000000001202',
      'COMPLETED',
      now()
    )
  $query$,
  '23514',
  'new row for relation "history_items" violates check constraint "history_items_status_timestamps_check"',
  'COMPLETED requires ended_at'
);

select extensions.throws_ok(
  $query$
    insert into public.history_items (
      user_id,
      pattern_id,
      status,
      ended_at
    )
    values (
      '00000000-0000-0000-0000-000000001001',
      '00000000-0000-0000-0000-000000001202',
      'COMPLETED',
      now()
    )
  $query$,
  '23514',
  'new row for relation "history_items" violates check constraint "history_items_status_timestamps_check"',
  'COMPLETED requires completed_at'
);

insert into public.history_items (
  user_id,
  pattern_id,
  status,
  ended_at
)
values
  (
    '00000000-0000-0000-0000-000000001001',
    '00000000-0000-0000-0000-000000001201',
    'ABANDONED',
    now()
  ),
  (
    '00000000-0000-0000-0000-000000001001',
    '00000000-0000-0000-0000-000000001201',
    'ABANDONED',
    now()
  );

select extensions.is(
  (
    select count(*)::integer
    from public.history_items
    where user_id = '00000000-0000-0000-0000-000000001001'
      and pattern_id = '00000000-0000-0000-0000-000000001201'
      and status = 'ABANDONED'
      and ended_at is not null
      and completed_at is null
  ),
  2,
  'valid ABANDONED occurrences succeed and may repeat'
);

select extensions.throws_ok(
  $query$
    insert into public.history_items (
      user_id,
      pattern_id,
      status
    )
    values (
      '00000000-0000-0000-0000-000000001001',
      '00000000-0000-0000-0000-000000001202',
      'ABANDONED'
    )
  $query$,
  '23514',
  'new row for relation "history_items" violates check constraint "history_items_status_timestamps_check"',
  'ABANDONED requires ended_at'
);

select extensions.throws_ok(
  $query$
    insert into public.history_items (
      user_id,
      pattern_id,
      status,
      ended_at,
      completed_at
    )
    values (
      '00000000-0000-0000-0000-000000001001',
      '00000000-0000-0000-0000-000000001202',
      'ABANDONED',
      now(),
      now()
    )
  $query$,
  '23514',
  'new row for relation "history_items" violates check constraint "history_items_status_timestamps_check"',
  'ABANDONED rejects completed_at'
);

select extensions.throws_ok(
  $query$
    insert into public.history_items (user_id, pattern_id)
    values (
      '00000000-0000-0000-0000-000000001001',
      '00000000-0000-0000-0000-000000001201'
    )
  $query$,
  '23505',
  'duplicate key value violates unique constraint "history_items_one_active_pattern_per_user_idx"',
  'a user cannot have a second active occurrence for the same Pattern'
);

select extensions.throws_ok(
  $query$
    insert into public.history_items (user_id, tutorial_id)
    values (
      '00000000-0000-0000-0000-000000001001',
      '00000000-0000-0000-0000-000000001301'
    )
  $query$,
  '23505',
  'duplicate key value violates unique constraint "history_items_one_active_tutorial_per_user_idx"',
  'a user cannot have a second active occurrence for the same Tutorial'
);

insert into public.history_items (user_id, pattern_id, tutorial_id)
values
  (
    '00000000-0000-0000-0000-000000001002',
    '00000000-0000-0000-0000-000000001201',
    null
  ),
  (
    '00000000-0000-0000-0000-000000001002',
    null,
    '00000000-0000-0000-0000-000000001301'
  );

select extensions.ok(
  (
    select count(*) = 2
    from public.history_items
    where user_id = '00000000-0000-0000-0000-000000001002'
      and status = 'IN_PROGRESS'
      and (
        pattern_id = '00000000-0000-0000-0000-000000001201'
        or tutorial_id = '00000000-0000-0000-0000-000000001301'
      )
  ),
  'different users may have active occurrences for the same content'
);

insert into public.history_items (user_id, pattern_id, tutorial_id)
values
  (
    '00000000-0000-0000-0000-000000001001',
    '00000000-0000-0000-0000-000000001202',
    null
  ),
  (
    '00000000-0000-0000-0000-000000001001',
    null,
    '00000000-0000-0000-0000-000000001302'
  );

select extensions.ok(
  (
    select count(*) = 2
    from public.history_items
    where user_id = '00000000-0000-0000-0000-000000001001'
      and status = 'IN_PROGRESS'
      and (
        pattern_id = '00000000-0000-0000-0000-000000001202'
        or tutorial_id = '00000000-0000-0000-0000-000000001302'
      )
  ),
  'one user may have active occurrences for different content'
);

select extensions.ok(
  (
    select count(*) filter (
        where status = 'IN_PROGRESS'
      ) = 1
      and count(*) filter (where status = 'COMPLETED') = 2
      and count(*) filter (where status = 'ABANDONED') = 2
    from public.history_items
    where user_id = '00000000-0000-0000-0000-000000001001'
      and pattern_id = '00000000-0000-0000-0000-000000001201'
  ),
  'active Pattern occurrence coexists with older completed and abandoned occurrences'
);

insert into public.history_items (
  user_id,
  tutorial_id,
  status,
  ended_at,
  completed_at
)
values
  (
    '00000000-0000-0000-0000-000000001001',
    '00000000-0000-0000-0000-000000001301',
    'COMPLETED',
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000001001',
    '00000000-0000-0000-0000-000000001301',
    'COMPLETED',
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000001001',
    '00000000-0000-0000-0000-000000001301',
    'ABANDONED',
    now(),
    null
  ),
  (
    '00000000-0000-0000-0000-000000001001',
    '00000000-0000-0000-0000-000000001301',
    'ABANDONED',
    now(),
    null
  );

select extensions.ok(
  (
    select count(*) filter (where status = 'IN_PROGRESS') = 1
      and count(*) filter (where status = 'COMPLETED') = 2
      and count(*) filter (where status = 'ABANDONED') = 2
    from public.history_items
    where user_id = '00000000-0000-0000-0000-000000001001'
      and tutorial_id = '00000000-0000-0000-0000-000000001301'
  ),
  'active Tutorial occurrence coexists with older completed and abandoned occurrences'
);

insert into public.history_items (user_id, pattern_id)
values (
  '00000000-0000-0000-0000-000000001003',
  '00000000-0000-0000-0000-000000001202'
);

insert into public.history_items (user_id, tutorial_id)
values (
  '00000000-0000-0000-0000-000000001003',
  '00000000-0000-0000-0000-000000001302'
);

delete from public.profiles
where id = '00000000-0000-0000-0000-000000001003';

select extensions.is(
  (
    select count(*)::integer
    from public.history_items
    where user_id = '00000000-0000-0000-0000-000000001003'
  ),
  0,
  'deleting an owning profile cascades History occurrences'
);

select extensions.throws_ok(
  $query$
    delete from public.patterns
    where id = '00000000-0000-0000-0000-000000001201'
  $query$,
  '23503',
  'update or delete on table "patterns" violates foreign key constraint "history_items_pattern_id_fkey" on table "history_items"',
  'a Pattern referenced by History cannot be deleted'
);

select extensions.throws_ok(
  $query$
    delete from public.tutorials
    where id = '00000000-0000-0000-0000-000000001301'
  $query$,
  '23503',
  'update or delete on table "tutorials" violates foreign key constraint "history_items_tutorial_id_fkey" on table "history_items"',
  'a Tutorial referenced by History cannot be deleted'
);

select * from extensions.finish();

rollback;
