begin;

select extensions.plan(5);

insert into auth.users (id, aud, role, email)
values
  (
    '00000000-0000-0000-0000-00000000a001',
    'authenticated',
    'authenticated',
    'inventory-unique-a@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-00000000a002',
    'authenticated',
    'authenticated',
    'inventory-unique-b@example.invalid'
  );

insert into public.profiles (id, username)
values
  ('00000000-0000-0000-0000-00000000a001', 'inventory-unique-a'),
  ('00000000-0000-0000-0000-00000000a002', 'inventory-unique-b');

select extensions.ok(
  exists (
    select 1
    from pg_indexes
    where schemaname = 'public'
      and indexname = 'inventory_items_user_id_name_lower_key'
  ),
  'inventory_items has owner-scoped case-insensitive name unique index'
);

insert into public.inventory_items (user_id, name)
values (
  '00000000-0000-0000-0000-00000000a001',
  'Terracotta Floss'
);

insert into public.inventory_items (user_id, name)
values (
  '00000000-0000-0000-0000-00000000a001',
  'Azure Floss'
);

select extensions.throws_ok(
  $query$
    insert into public.inventory_items (user_id, name)
    values (
      '00000000-0000-0000-0000-00000000a001',
      'terracotta floss'
    )
  $query$,
  '23505',
  'duplicate key value violates unique constraint "inventory_items_user_id_name_lower_key"',
  'same owner cannot create case-insensitive duplicate item names'
);

insert into public.inventory_items (user_id, name)
values (
  '00000000-0000-0000-0000-00000000a002',
  'terracotta floss'
);

select extensions.ok(
  exists (
    select 1
    from public.inventory_items
    where user_id = '00000000-0000-0000-0000-00000000a002'
      and name = 'terracotta floss'
  ),
  'different owners can use the same inventory item name'
);

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000a001', true);
set local role authenticated;

select extensions.throws_ok(
  $query$
    update public.inventory_items
    set name = 'TERRACOTTA FLOSS'
    where user_id = '00000000-0000-0000-0000-00000000a001'
      and name = 'Azure Floss'
  $query$,
  '23505',
  'duplicate key value violates unique constraint "inventory_items_user_id_name_lower_key"',
  'updates also enforce case-insensitive uniqueness per owner'
);

select extensions.is(
  (
    select count(*)::integer
    from public.inventory_items
    where user_id = '00000000-0000-0000-0000-00000000a001'
  ),
  2,
  'owner inventory rows remain unchanged after rejected duplicate update'
);

select * from extensions.finish();
rollback;
