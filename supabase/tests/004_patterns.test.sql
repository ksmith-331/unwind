begin;

select extensions.plan(28);

select extensions.ok(
  to_regclass('public.patterns') is not null,
  'patterns table exists'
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
      and table_name = 'patterns'
  ),
  jsonb_build_array(
    jsonb_build_object('name', 'id', 'type', 'uuid', 'nullable', 'NO'),
    jsonb_build_object('name', 'project_type_id', 'type', 'uuid', 'nullable', 'NO'),
    jsonb_build_object('name', 'project_subtype_id', 'type', 'uuid', 'nullable', 'YES'),
    jsonb_build_object('name', 'name', 'type', 'text', 'nullable', 'NO'),
    jsonb_build_object('name', 'description', 'type', 'text', 'nullable', 'YES'),
    jsonb_build_object('name', 'difficulty', 'type', 'smallint', 'nullable', 'YES'),
    jsonb_build_object('name', 'created_by', 'type', 'uuid', 'nullable', 'NO'),
    jsonb_build_object('name', 'remixed_from_pattern_id', 'type', 'uuid', 'nullable', 'YES'),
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
  'patterns columns have the expected PostgreSQL types and nullability'
);

select extensions.is(
  (
    select count(*)::integer
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'patterns'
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
    where c.conrelid = 'public.patterns'::regclass
      and c.contype = 'p'
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.patterns'::regclass
            and a.attname = 'id'
        )
      ]::smallint[]
  ),
  'id is the patterns primary key'
);

insert into auth.users (id, aud, role, email)
values (
  '00000000-0000-0000-0000-000000000401',
  'authenticated',
  'authenticated',
  'patterns-test-owner@example.invalid'
);

insert into public.profiles (id, username)
values ('00000000-0000-0000-0000-000000000401', 'patterns-test-owner');

insert into public.project_types (id, name)
values
  ('00000000-0000-0000-0000-000000000401', 'patterns-test-type-a'),
  ('00000000-0000-0000-0000-000000000402', 'patterns-test-type-b'),
  ('00000000-0000-0000-0000-000000000403', 'patterns-test-type-c');

insert into public.project_subtypes (id, project_type_id, name)
values
  (
    '00000000-0000-0000-0000-000000000411',
    '00000000-0000-0000-0000-000000000401',
    'patterns-test-subtype-a'
  ),
  (
    '00000000-0000-0000-0000-000000000412',
    '00000000-0000-0000-0000-000000000402',
    'patterns-test-subtype-b'
  );

insert into public.patterns (
  id,
  project_type_id,
  project_subtype_id,
  name,
  created_by
)
values
  (
    '00000000-0000-0000-0000-000000000501',
    '00000000-0000-0000-0000-000000000401',
    '00000000-0000-0000-0000-000000000411',
    'patterns-test-remix-source',
    '00000000-0000-0000-0000-000000000401'
  ),
  (
    '00000000-0000-0000-0000-000000000502',
    '00000000-0000-0000-0000-000000000403',
    null,
    'patterns-test-direct-type-reference',
    '00000000-0000-0000-0000-000000000401'
  );

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.patterns'::regclass
      and c.contype = 'f'
      and c.confrelid = 'public.project_types'::regclass
      and c.confdeltype = 'r'
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.patterns'::regclass
            and a.attname = 'project_type_id'
        )
      ]::smallint[]
  ),
  'project_type_id references project_types with ON DELETE RESTRICT'
);

select extensions.throws_ok(
  $query$
    insert into public.patterns (project_type_id, name, created_by)
    values (
      '00000000-0000-0000-0000-000000000499',
      'patterns-test-invalid-type',
      '00000000-0000-0000-0000-000000000401'
    )
  $query$,
  '23503',
  'insert or update on table "patterns" violates foreign key constraint "patterns_project_type_id_fkey"',
  'project_type_id rejects an unknown project type'
);

insert into public.patterns (
  id,
  project_type_id,
  project_subtype_id,
  name,
  created_by
)
values (
  '00000000-0000-0000-0000-000000000503',
  '00000000-0000-0000-0000-000000000401',
  null,
  'patterns-test-null-subtype',
  '00000000-0000-0000-0000-000000000401'
);

select extensions.ok(
  (
    select project_subtype_id is null
    from public.patterns
    where id = '00000000-0000-0000-0000-000000000503'
  ),
  'project_subtype_id accepts NULL'
);

select extensions.ok(
  exists (
    select 1
    from public.patterns
    where id = '00000000-0000-0000-0000-000000000501'
      and project_type_id = '00000000-0000-0000-0000-000000000401'
      and project_subtype_id = '00000000-0000-0000-0000-000000000411'
  ),
  'a valid project subtype and project type pairing succeeds'
);

select extensions.throws_ok(
  $query$
    insert into public.patterns (
      project_type_id,
      project_subtype_id,
      name,
      created_by
    )
    values (
      '00000000-0000-0000-0000-000000000402',
      '00000000-0000-0000-0000-000000000411',
      'patterns-test-mismatched-taxonomy',
      '00000000-0000-0000-0000-000000000401'
    )
  $query$,
  '23503',
  'insert or update on table "patterns" violates foreign key constraint "patterns_project_subtype_project_type_key"',
  'a subtype belonging to another project type is rejected'
);

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.patterns'::regclass
      and c.contype = 'f'
      and c.confrelid = 'public.profiles'::regclass
      and c.confdeltype = 'r'
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.patterns'::regclass
            and a.attname = 'created_by'
        )
      ]::smallint[]
  ),
  'created_by references profiles with ON DELETE RESTRICT'
);

insert into public.patterns (
  id,
  project_type_id,
  name,
  difficulty,
  created_by
)
values (
  '00000000-0000-0000-0000-000000000504',
  '00000000-0000-0000-0000-000000000401',
  'patterns-test-null-difficulty',
  null,
  '00000000-0000-0000-0000-000000000401'
);

select extensions.ok(
  (
    select difficulty is null
    from public.patterns
    where id = '00000000-0000-0000-0000-000000000504'
  ),
  'difficulty accepts NULL'
);

insert into public.patterns (
  id,
  project_type_id,
  name,
  difficulty,
  created_by
)
values
  (
    '00000000-0000-0000-0000-000000000505',
    '00000000-0000-0000-0000-000000000401',
    'patterns-test-difficulty-one',
    1,
    '00000000-0000-0000-0000-000000000401'
  ),
  (
    '00000000-0000-0000-0000-000000000506',
    '00000000-0000-0000-0000-000000000401',
    'patterns-test-difficulty-two',
    2,
    '00000000-0000-0000-0000-000000000401'
  ),
  (
    '00000000-0000-0000-0000-000000000507',
    '00000000-0000-0000-0000-000000000401',
    'patterns-test-difficulty-three',
    3,
    '00000000-0000-0000-0000-000000000401'
  );

select extensions.is(
  (
    select count(*)::integer
    from public.patterns
    where difficulty in (1, 2, 3)
      and name like 'patterns-test-difficulty-%'
  ),
  3,
  'difficulty accepts 1, 2, and 3'
);

select extensions.throws_ok(
  $query$
    insert into public.patterns (project_type_id, name, difficulty, created_by)
    values (
      '00000000-0000-0000-0000-000000000401',
      'patterns-test-difficulty-zero',
      0,
      '00000000-0000-0000-0000-000000000401'
    )
  $query$,
  '23514',
  'new row for relation "patterns" violates check constraint "patterns_difficulty_check"',
  'difficulty below 1 is rejected'
);

select extensions.throws_ok(
  $query$
    insert into public.patterns (project_type_id, name, difficulty, created_by)
    values (
      '00000000-0000-0000-0000-000000000401',
      'patterns-test-difficulty-four',
      4,
      '00000000-0000-0000-0000-000000000401'
    )
  $query$,
  '23514',
  'new row for relation "patterns" violates check constraint "patterns_difficulty_check"',
  'difficulty above 3 is rejected'
);

insert into public.patterns (
  id,
  project_type_id,
  name,
  created_by,
  preview_media_path,
  author_abandoned_at,
  archived_at,
  archive_reason,
  remixed_from_pattern_id
)
values (
  '00000000-0000-0000-0000-000000000508',
  '00000000-0000-0000-0000-000000000401',
  'patterns-test-defaults',
  '00000000-0000-0000-0000-000000000401',
  null,
  null,
  null,
  null,
  null
);

select extensions.is(
  (
    select publication_status::text
    from public.patterns
    where id = '00000000-0000-0000-0000-000000000508'
  ),
  'DRAFT',
  'publication_status defaults to DRAFT'
);

select extensions.is(
  (
    select visibility::text
    from public.patterns
    where id = '00000000-0000-0000-0000-000000000508'
  ),
  'PRIVATE',
  'visibility defaults to PRIVATE'
);

select extensions.ok(
  (
    select preview_media_path is null
    from public.patterns
    where id = '00000000-0000-0000-0000-000000000508'
  ),
  'preview_media_path accepts NULL'
);

select extensions.ok(
  (
    select author_abandoned_at is null
      and archived_at is null
      and archive_reason is null
    from public.patterns
    where id = '00000000-0000-0000-0000-000000000508'
  ),
  'author abandonment and archive metadata accept NULL'
);

select extensions.ok(
  (
    select remixed_from_pattern_id is null
    from public.patterns
    where id = '00000000-0000-0000-0000-000000000508'
  ),
  'remixed_from_pattern_id accepts NULL'
);

insert into public.patterns (
  id,
  project_type_id,
  name,
  created_by,
  remixed_from_pattern_id
)
values (
  '00000000-0000-0000-0000-000000000509',
  '00000000-0000-0000-0000-000000000401',
  'patterns-test-valid-remix',
  '00000000-0000-0000-0000-000000000401',
  '00000000-0000-0000-0000-000000000501'
);

select extensions.ok(
  (
    select remixed_from_pattern_id = '00000000-0000-0000-0000-000000000501'
    from public.patterns
    where id = '00000000-0000-0000-0000-000000000509'
  ),
  'a Pattern may reference its direct Remix source'
);

select extensions.throws_ok(
  $query$
    insert into public.patterns (
      id,
      project_type_id,
      name,
      created_by,
      remixed_from_pattern_id
    )
    values (
      '00000000-0000-0000-0000-000000000510',
      '00000000-0000-0000-0000-000000000401',
      'patterns-test-self-remix',
      '00000000-0000-0000-0000-000000000401',
      '00000000-0000-0000-0000-000000000510'
    )
  $query$,
  '23514',
  'new row for relation "patterns" violates check constraint "patterns_not_self_remix_check"',
  'a Pattern cannot Remix itself'
);

insert into public.patterns (
  id,
  project_type_id,
  name,
  created_by,
  remixed_from_pattern_id
)
values (
  '00000000-0000-0000-0000-000000000511',
  '00000000-0000-0000-0000-000000000401',
  'patterns-test-remix-of-remix',
  '00000000-0000-0000-0000-000000000401',
  '00000000-0000-0000-0000-000000000509'
);

select extensions.ok(
  (
    select remixed_from_pattern_id = '00000000-0000-0000-0000-000000000509'
    from public.patterns
    where id = '00000000-0000-0000-0000-000000000511'
  ),
  'a Remix of a Remix is allowed'
);

select extensions.throws_ok(
  $query$
    delete from public.patterns
    where id = '00000000-0000-0000-0000-000000000501'
  $query$,
  '23503',
  'update or delete on table "patterns" violates foreign key constraint "patterns_remixed_from_pattern_id_fkey" on table "patterns"',
  'a source Pattern referenced by a Remix cannot be deleted'
);

select extensions.throws_ok(
  $query$
    delete from public.profiles
    where id = '00000000-0000-0000-0000-000000000401'
  $query$,
  '23503',
  'update or delete on table "profiles" violates foreign key constraint "patterns_created_by_fkey" on table "patterns"',
  'a creator profile referenced by a Pattern cannot be deleted'
);

insert into public.patterns (
  project_type_id,
  name,
  created_by
)
values (
  '00000000-0000-0000-0000-000000000401',
  'patterns-test-generated-defaults',
  '00000000-0000-0000-0000-000000000401'
);

select extensions.ok(
  (
    select id is not null
    from public.patterns
    where name = 'patterns-test-generated-defaults'
  ),
  'patterns id is generated by default'
);

select extensions.ok(
  (
    select created_at = transaction_timestamp()
      and updated_at = transaction_timestamp()
    from public.patterns
    where name = 'patterns-test-generated-defaults'
  ),
  'created_at and updated_at default to now()'
);

update public.patterns
set updated_at = '2000-01-01 00:00:00+00'
where name = 'patterns-test-generated-defaults';

update public.patterns
set description = 'updated by trigger test'
where name = 'patterns-test-generated-defaults';

select extensions.ok(
  (
    select updated_at > '2000-01-01 00:00:00+00'
      and updated_at = transaction_timestamp()
    from public.patterns
    where name = 'patterns-test-generated-defaults'
  ),
  'updating a Pattern advances updated_at through the shared trigger'
);

select extensions.throws_ok(
  $query$
    delete from public.project_types
    where id = '00000000-0000-0000-0000-000000000403'
  $query$,
  '23503',
  'update or delete on table "project_types" violates foreign key constraint "patterns_project_type_id_fkey" on table "patterns"',
  'a referenced project type cannot be deleted'
);

select * from extensions.finish();

rollback;
