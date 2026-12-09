begin;

select extensions.plan(16);

select extensions.ok(
  to_regclass('public.project_types') is not null,
  'project_types table exists'
);

select extensions.ok(
  to_regclass('public.project_subtypes') is not null,
  'project_subtypes table exists'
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
      and table_name = 'project_types'
  ),
  jsonb_build_array(
    jsonb_build_object(
      'name', 'id',
      'type', 'uuid',
      'nullable', 'NO',
      'default', 'gen_random_uuid()'
    ),
    jsonb_build_object(
      'name', 'name',
      'type', 'text',
      'nullable', 'NO',
      'default', null
    ),
    jsonb_build_object(
      'name', 'created_at',
      'type', 'timestamp with time zone',
      'nullable', 'NO',
      'default', 'now()'
    )
  ),
  'project_types columns have the expected types, nullability, and defaults'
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
      and table_name = 'project_subtypes'
  ),
  jsonb_build_array(
    jsonb_build_object(
      'name', 'id',
      'type', 'uuid',
      'nullable', 'NO',
      'default', 'gen_random_uuid()'
    ),
    jsonb_build_object(
      'name', 'project_type_id',
      'type', 'uuid',
      'nullable', 'NO',
      'default', null
    ),
    jsonb_build_object(
      'name', 'name',
      'type', 'text',
      'nullable', 'NO',
      'default', null
    ),
    jsonb_build_object(
      'name', 'created_at',
      'type', 'timestamp with time zone',
      'nullable', 'NO',
      'default', 'now()'
    )
  ),
  'project_subtypes columns have the expected types, nullability, and defaults'
);

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.project_types'::regclass
      and c.contype = 'p'
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.project_types'::regclass
            and a.attname = 'id'
        )
      ]::smallint[]
  ),
  'project_types has an id primary key'
);

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.project_subtypes'::regclass
      and c.contype = 'p'
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.project_subtypes'::regclass
            and a.attname = 'id'
        )
      ]::smallint[]
  ),
  'project_subtypes has an id primary key'
);

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.project_types'::regclass
      and c.contype = 'u'
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.project_types'::regclass
            and a.attname = 'name'
        )
      ]::smallint[]
  ),
  'project_types.name is unique'
);

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.project_subtypes'::regclass
      and c.contype = 'f'
      and c.confrelid = 'public.project_types'::regclass
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.project_subtypes'::regclass
            and a.attname = 'project_type_id'
        )
      ]::smallint[]
      and c.confkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.project_types'::regclass
            and a.attname = 'id'
        )
      ]::smallint[]
  ),
  'project_subtypes.project_type_id references project_types.id'
);

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.project_subtypes'::regclass
      and c.contype = 'f'
      and c.confrelid = 'public.project_types'::regclass
      and c.confdeltype = 'r'
  ),
  'project_subtypes foreign key uses ON DELETE RESTRICT'
);

insert into public.project_types (id, name)
values
  ('00000000-0000-0000-0000-000000000301', 'taxonomy-test-type-a'),
  ('00000000-0000-0000-0000-000000000302', 'taxonomy-test-type-b');

insert into public.project_types (name)
values ('taxonomy-test-generated-type');

select extensions.ok(
  (
    select id is not null
    from public.project_types
    where name = 'taxonomy-test-generated-type'
  ),
  'project_types generates a UUID by default'
);

select extensions.ok(
  (
    select created_at = transaction_timestamp()
    from public.project_types
    where name = 'taxonomy-test-generated-type'
  ),
  'project_types.created_at defaults to now()'
);

insert into public.project_subtypes (project_type_id, name)
values
  ('00000000-0000-0000-0000-000000000301', 'taxonomy-test-subtype');

select extensions.throws_ok(
  $query$
    insert into public.project_subtypes (project_type_id, name)
    values (
      '00000000-0000-0000-0000-000000000301',
      'taxonomy-test-subtype'
    )
  $query$,
  '23505',
  'duplicate key value violates unique constraint "project_subtypes_project_type_id_name_key"',
  'duplicate subtype name under one project type is rejected'
);

insert into public.project_subtypes (project_type_id, name)
values
  ('00000000-0000-0000-0000-000000000302', 'taxonomy-test-subtype');

select extensions.is(
  (
    select count(*)::integer
    from public.project_subtypes
    where name = 'taxonomy-test-subtype'
  ),
  2,
  'the same subtype name is allowed under different project types'
);

select extensions.throws_ok(
  $query$
    delete from public.project_types
    where id = '00000000-0000-0000-0000-000000000301'
  $query$,
  '23503',
  'update or delete on table "project_types" violates foreign key constraint "project_subtypes_project_type_id_fkey" on table "project_subtypes"',
  'a referenced project type cannot be deleted'
);

insert into public.project_subtypes (project_type_id, name)
values (
  '00000000-0000-0000-0000-000000000301',
  'taxonomy-test-generated-subtype'
);

select extensions.ok(
  (
    select id is not null
    from public.project_subtypes
    where name = 'taxonomy-test-generated-subtype'
  ),
  'project_subtypes generates a UUID by default'
);

select extensions.ok(
  (
    select created_at = transaction_timestamp()
    from public.project_subtypes
    where name = 'taxonomy-test-generated-subtype'
  ),
  'project_subtypes.created_at defaults to now()'
);

select * from extensions.finish();

rollback;
