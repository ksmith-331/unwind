begin;

select extensions.plan(7);

select extensions.is(
  array(
    select t.typname::text
    from pg_type as t
    join pg_namespace as n on n.oid = t.typnamespace
    where t.typtype = 'e'
      and n.nspname = 'public'
    order by t.typname
  ),
  array[
    'content_visibility',
    'history_status',
    'project_status',
    'publication_status'
  ]::text[],
  'the public schema contains exactly the four foundation enums'
);

select extensions.is(
  array(
    select e.enumlabel::text
    from pg_type as t
    join pg_namespace as n on n.oid = t.typnamespace
    join pg_enum as e on e.enumtypid = t.oid
    where n.nspname = 'public'
      and t.typname = 'project_status'
    order by e.enumsortorder
  ),
  array['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED']::text[],
  'project_status values are exact and ordered'
);

select extensions.is(
  array(
    select e.enumlabel::text
    from pg_type as t
    join pg_namespace as n on n.oid = t.typnamespace
    join pg_enum as e on e.enumtypid = t.oid
    where n.nspname = 'public'
      and t.typname = 'publication_status'
    order by e.enumsortorder
  ),
  array['DRAFT', 'PUBLISHED']::text[],
  'publication_status values are exact and ordered'
);

select extensions.is(
  array(
    select e.enumlabel::text
    from pg_type as t
    join pg_namespace as n on n.oid = t.typnamespace
    join pg_enum as e on e.enumtypid = t.oid
    where n.nspname = 'public'
      and t.typname = 'content_visibility'
    order by e.enumsortorder
  ),
  array['PUBLIC', 'PRIVATE']::text[],
  'content_visibility values are exact and ordered'
);

select extensions.is(
  array(
    select e.enumlabel::text
    from pg_type as t
    join pg_namespace as n on n.oid = t.typnamespace
    join pg_enum as e on e.enumtypid = t.oid
    where n.nspname = 'public'
      and t.typname = 'history_status'
    order by e.enumsortorder
  ),
  array['IN_PROGRESS', 'COMPLETED', 'ABANDONED']::text[],
  'history_status values are exact and ordered'
);

create temp table updated_at_trigger_test (
  id integer primary key,
  updated_at timestamptz not null
) on commit drop;

create trigger set_updated_at
before update on updated_at_trigger_test
for each row
execute function public.set_updated_at();

insert into updated_at_trigger_test (id, updated_at)
values (1, '2000-01-01 00:00:00+00');

update updated_at_trigger_test
set updated_at = '2001-01-01 00:00:00+00'
where id = 1;

select extensions.ok(
  (select updated_at > '2001-01-01 00:00:00+00'
   from updated_at_trigger_test
   where id = 1),
  'the trigger updates updated_at without application code'
);

select extensions.is(
  (select updated_at from updated_at_trigger_test where id = 1),
  transaction_timestamp(),
  'the trigger sets updated_at to now()'
);

select * from extensions.finish();

rollback;
