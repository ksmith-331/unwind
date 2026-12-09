begin;

select extensions.plan(27);

select extensions.ok(
  to_regclass('public.tutorials') is not null,
  'tutorials table exists'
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
      and table_name = 'tutorials'
  ),
  jsonb_build_array(
    jsonb_build_object('name', 'id', 'type', 'uuid', 'nullable', 'NO'),
    jsonb_build_object('name', 'project_type_id', 'type', 'uuid', 'nullable', 'NO'),
    jsonb_build_object('name', 'project_subtype_id', 'type', 'uuid', 'nullable', 'YES'),
    jsonb_build_object('name', 'name', 'type', 'text', 'nullable', 'NO'),
    jsonb_build_object('name', 'description', 'type', 'text', 'nullable', 'YES'),
    jsonb_build_object('name', 'difficulty', 'type', 'smallint', 'nullable', 'YES'),
    jsonb_build_object('name', 'created_by', 'type', 'uuid', 'nullable', 'NO'),
    jsonb_build_object(
      'name', 'publication_status',
      'type', 'USER-DEFINED',
      'nullable', 'NO'
    ),
    jsonb_build_object('name', 'visibility', 'type', 'USER-DEFINED', 'nullable', 'NO'),
    jsonb_build_object('name', 'preview_media_path', 'type', 'text', 'nullable', 'YES'),
    jsonb_build_object(
      'name', 'author_abandoned_at',
      'type', 'timestamp with time zone',
      'nullable', 'YES'
    ),
    jsonb_build_object(
      'name', 'archived_at',
      'type', 'timestamp with time zone',
      'nullable', 'YES'
    ),
    jsonb_build_object('name', 'archive_reason', 'type', 'text', 'nullable', 'YES'),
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
  'tutorials columns have the expected PostgreSQL types and nullability'
);

select extensions.is(
  (
    select count(*)::integer
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'tutorials'
      and (
        (column_name = 'publication_status' and udt_name = 'publication_status')
        or (column_name = 'visibility' and udt_name = 'content_visibility')
      )
  ),
  2,
  'publication and visibility columns use their corresponding enums'
);

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.tutorials'::regclass
      and c.contype = 'p'
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.tutorials'::regclass
            and a.attname = 'id'
        )
      ]::smallint[]
  ),
  'id is the tutorials primary key'
);

insert into auth.users (id, aud, role, email)
values (
  '00000000-0000-0000-0000-000000000601',
  'authenticated',
  'authenticated',
  'tutorials-test-owner@example.invalid'
);

insert into public.profiles (id, username)
values ('00000000-0000-0000-0000-000000000601', 'tutorials-test-owner');

insert into public.project_types (id, name)
values
  ('00000000-0000-0000-0000-000000000601', 'tutorials-test-type-a'),
  ('00000000-0000-0000-0000-000000000602', 'tutorials-test-type-b'),
  ('00000000-0000-0000-0000-000000000603', 'tutorials-test-type-c');

insert into public.project_subtypes (id, project_type_id, name)
values
  (
    '00000000-0000-0000-0000-000000000611',
    '00000000-0000-0000-0000-000000000601',
    'tutorials-test-subtype-a'
  ),
  (
    '00000000-0000-0000-0000-000000000612',
    '00000000-0000-0000-0000-000000000602',
    'tutorials-test-subtype-b'
  );

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.tutorials'::regclass
      and c.contype = 'f'
      and c.confrelid = 'public.project_types'::regclass
      and c.confdeltype = 'r'
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.tutorials'::regclass
            and a.attname = 'project_type_id'
        )
      ]::smallint[]
  ),
  'project_type_id references project_types with ON DELETE RESTRICT'
);

select extensions.throws_ok(
  $query$
    insert into public.tutorials (project_type_id, name, created_by)
    values (
      '00000000-0000-0000-0000-000000000699',
      'tutorials-test-invalid-type',
      '00000000-0000-0000-0000-000000000601'
    )
  $query$,
  '23503',
  'insert or update on table "tutorials" violates foreign key constraint "tutorials_project_type_id_fkey"',
  'project_type_id rejects an unknown project type'
);

insert into public.tutorials (
  id,
  project_type_id,
  project_subtype_id,
  name,
  created_by
)
values (
  '00000000-0000-0000-0000-000000000701',
  '00000000-0000-0000-0000-000000000601',
  null,
  'tutorials-test-null-subtype',
  '00000000-0000-0000-0000-000000000601'
);

select extensions.ok(
  (
    select project_subtype_id is null
    from public.tutorials
    where id = '00000000-0000-0000-0000-000000000701'
  ),
  'project_subtype_id accepts NULL'
);

insert into public.tutorials (
  id,
  project_type_id,
  project_subtype_id,
  name,
  created_by
)
values (
  '00000000-0000-0000-0000-000000000702',
  '00000000-0000-0000-0000-000000000601',
  '00000000-0000-0000-0000-000000000611',
  'tutorials-test-valid-taxonomy',
  '00000000-0000-0000-0000-000000000601'
);

select extensions.ok(
  exists (
    select 1
    from public.tutorials
    where id = '00000000-0000-0000-0000-000000000702'
      and project_type_id = '00000000-0000-0000-0000-000000000601'
      and project_subtype_id = '00000000-0000-0000-0000-000000000611'
  ),
  'a valid project subtype and project type pairing succeeds'
);

select extensions.throws_ok(
  $query$
    insert into public.tutorials (
      project_type_id,
      project_subtype_id,
      name,
      created_by
    )
    values (
      '00000000-0000-0000-0000-000000000602',
      '00000000-0000-0000-0000-000000000611',
      'tutorials-test-mismatched-taxonomy',
      '00000000-0000-0000-0000-000000000601'
    )
  $query$,
  '23503',
  'insert or update on table "tutorials" violates foreign key constraint "tutorials_project_subtype_project_type_key"',
  'a subtype belonging to another project type is rejected'
);

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.tutorials'::regclass
      and c.contype = 'f'
      and c.confrelid = 'public.profiles'::regclass
      and c.confdeltype = 'r'
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.tutorials'::regclass
            and a.attname = 'created_by'
        )
      ]::smallint[]
  ),
  'created_by references profiles with ON DELETE RESTRICT'
);

insert into public.tutorials (
  id,
  project_type_id,
  name,
  difficulty,
  created_by
)
values (
  '00000000-0000-0000-0000-000000000703',
  '00000000-0000-0000-0000-000000000601',
  'tutorials-test-null-difficulty',
  null,
  '00000000-0000-0000-0000-000000000601'
);

select extensions.ok(
  (
    select difficulty is null
    from public.tutorials
    where id = '00000000-0000-0000-0000-000000000703'
  ),
  'difficulty accepts NULL'
);

insert into public.tutorials (
  id,
  project_type_id,
  name,
  difficulty,
  created_by
)
values
  (
    '00000000-0000-0000-0000-000000000704',
    '00000000-0000-0000-0000-000000000601',
    'tutorials-test-difficulty-one',
    1,
    '00000000-0000-0000-0000-000000000601'
  ),
  (
    '00000000-0000-0000-0000-000000000705',
    '00000000-0000-0000-0000-000000000601',
    'tutorials-test-difficulty-two',
    2,
    '00000000-0000-0000-0000-000000000601'
  ),
  (
    '00000000-0000-0000-0000-000000000706',
    '00000000-0000-0000-0000-000000000601',
    'tutorials-test-difficulty-three',
    3,
    '00000000-0000-0000-0000-000000000601'
  );

select extensions.is(
  (
    select count(*)::integer
    from public.tutorials
    where difficulty in (1, 2, 3)
      and name like 'tutorials-test-difficulty-%'
  ),
  3,
  'difficulty accepts 1, 2, and 3'
);

select extensions.throws_ok(
  $query$
    insert into public.tutorials (project_type_id, name, difficulty, created_by)
    values (
      '00000000-0000-0000-0000-000000000601',
      'tutorials-test-difficulty-zero',
      0,
      '00000000-0000-0000-0000-000000000601'
    )
  $query$,
  '23514',
  'new row for relation "tutorials" violates check constraint "tutorials_difficulty_check"',
  'difficulty below 1 is rejected'
);

select extensions.throws_ok(
  $query$
    insert into public.tutorials (project_type_id, name, difficulty, created_by)
    values (
      '00000000-0000-0000-0000-000000000601',
      'tutorials-test-difficulty-four',
      4,
      '00000000-0000-0000-0000-000000000601'
    )
  $query$,
  '23514',
  'new row for relation "tutorials" violates check constraint "tutorials_difficulty_check"',
  'difficulty above 3 is rejected'
);

insert into public.tutorials (
  id,
  project_type_id,
  name,
  created_by,
  preview_media_path,
  author_abandoned_at,
  archived_at,
  archive_reason
)
values (
  '00000000-0000-0000-0000-000000000707',
  '00000000-0000-0000-0000-000000000603',
  'tutorials-test-defaults',
  '00000000-0000-0000-0000-000000000601',
  null,
  null,
  null,
  null
);

select extensions.ok(
  (
    select id is not null
    from public.tutorials
    where name = 'tutorials-test-defaults'
  ),
  'tutorials id is generated by default'
);

select extensions.is(
  (
    select publication_status::text
    from public.tutorials
    where id = '00000000-0000-0000-0000-000000000707'
  ),
  'DRAFT',
  'publication_status defaults to DRAFT'
);

select extensions.is(
  (
    select visibility::text
    from public.tutorials
    where id = '00000000-0000-0000-0000-000000000707'
  ),
  'PRIVATE',
  'visibility defaults to PRIVATE'
);

select extensions.ok(
  (
    select preview_media_path is null
    from public.tutorials
    where id = '00000000-0000-0000-0000-000000000707'
  ),
  'preview_media_path accepts NULL'
);

select extensions.ok(
  (
    select author_abandoned_at is null
    from public.tutorials
    where id = '00000000-0000-0000-0000-000000000707'
  ),
  'author_abandoned_at accepts NULL'
);

select extensions.ok(
  (
    select archived_at is null
    from public.tutorials
    where id = '00000000-0000-0000-0000-000000000707'
  ),
  'archived_at accepts NULL'
);

select extensions.ok(
  (
    select archive_reason is null
    from public.tutorials
    where id = '00000000-0000-0000-0000-000000000707'
  ),
  'archive_reason accepts NULL'
);

select extensions.ok(
  (
    select created_at = transaction_timestamp()
      and updated_at = transaction_timestamp()
    from public.tutorials
    where id = '00000000-0000-0000-0000-000000000707'
  ),
  'created_at and updated_at default to now()'
);

update public.tutorials
set updated_at = '2000-01-01 00:00:00+00'
where id = '00000000-0000-0000-0000-000000000707';

update public.tutorials
set description = 'updated by trigger test'
where id = '00000000-0000-0000-0000-000000000707';

select extensions.ok(
  (
    select updated_at > '2000-01-01 00:00:00+00'
      and updated_at = transaction_timestamp()
    from public.tutorials
    where id = '00000000-0000-0000-0000-000000000707'
  ),
  'updating a Tutorial advances updated_at through the shared trigger'
);

select extensions.throws_ok(
  $query$
    delete from public.profiles
    where id = '00000000-0000-0000-0000-000000000601'
  $query$,
  '23503',
  'update or delete on table "profiles" violates foreign key constraint "tutorials_created_by_fkey" on table "tutorials"',
  'a creator profile referenced by a Tutorial cannot be deleted'
);

select extensions.throws_ok(
  $query$
    delete from public.project_types
    where id = '00000000-0000-0000-0000-000000000603'
  $query$,
  '23503',
  'update or delete on table "project_types" violates foreign key constraint "tutorials_project_type_id_fkey" on table "tutorials"',
  'a project type referenced by a Tutorial cannot be deleted'
);

select extensions.throws_ok(
  $query$
    delete from public.project_subtypes
    where id = '00000000-0000-0000-0000-000000000611'
  $query$,
  '23503',
  'update or delete on table "project_subtypes" violates foreign key constraint "tutorials_project_subtype_project_type_key" on table "tutorials"',
  'a project subtype referenced by a Tutorial cannot be deleted'
);

select extensions.is(
  (
    select count(*)::integer
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'tutorials'
      and column_name in ('remixed_from_tutorial_id', 'remixed_from_pattern_id')
  ),
  0,
  'tutorials has no Remix source column'
);

select * from extensions.finish();

rollback;
