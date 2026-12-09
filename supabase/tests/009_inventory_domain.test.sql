begin;

select extensions.plan(47);

select extensions.ok(
  to_regclass('public.inventory_items') is not null,
  'inventory_items table exists'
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
      and table_name = 'inventory_items'
  ),
  jsonb_build_array(
    jsonb_build_object('name', 'id', 'type', 'uuid', 'nullable', 'NO', 'default', 'gen_random_uuid()'),
    jsonb_build_object('name', 'user_id', 'type', 'uuid', 'nullable', 'NO', 'default', null),
    jsonb_build_object('name', 'name', 'type', 'text', 'nullable', 'NO', 'default', null),
    jsonb_build_object('name', 'notes', 'type', 'text', 'nullable', 'YES', 'default', null),
    jsonb_build_object('name', 'brand', 'type', 'text', 'nullable', 'YES', 'default', null),
    jsonb_build_object('name', 'color', 'type', 'text', 'nullable', 'YES', 'default', null),
    jsonb_build_object('name', 'item_type', 'type', 'text', 'nullable', 'YES', 'default', null),
    jsonb_build_object('name', 'size', 'type', 'text', 'nullable', 'YES', 'default', null),
    jsonb_build_object('name', 'sku', 'type', 'text', 'nullable', 'YES', 'default', null),
    jsonb_build_object('name', 'quantity', 'type', 'numeric', 'nullable', 'YES', 'default', null),
    jsonb_build_object('name', 'unit', 'type', 'text', 'nullable', 'YES', 'default', null),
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
  'inventory_items columns have the expected types, nullability, and defaults'
);

select extensions.ok(
  exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'inventory_items'
      and column_name = 'quantity'
      and data_type = 'numeric'
      and numeric_precision = 12
      and numeric_scale = 3
  ),
  'quantity uses numeric(12,3)'
);

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.inventory_items'::regclass
      and c.contype = 'p'
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.inventory_items'::regclass
            and a.attname = 'id'
        )
      ]::smallint[]
  ),
  'inventory_items id is the primary key'
);

insert into auth.users (id, aud, role, email)
values
  (
    '00000000-0000-0000-0000-000000003001',
    'authenticated',
    'authenticated',
    'inventory-test-owner@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-000000003002',
    'authenticated',
    'authenticated',
    'inventory-test-other-owner@example.invalid'
  );

insert into public.profiles (id, username)
values
  ('00000000-0000-0000-0000-000000003001', 'inventory-test-owner'),
  ('00000000-0000-0000-0000-000000003002', 'inventory-test-other-owner');

insert into public.inventory_items (id, user_id, name)
values (
  '00000000-0000-0000-0000-000000005001',
  '00000000-0000-0000-0000-000000003001',
  'inventory-test-null-optional'
);

insert into public.inventory_items (id, user_id, name, quantity)
values
  (
    '00000000-0000-0000-0000-000000005002',
    '00000000-0000-0000-0000-000000003001',
    'inventory-test-quantity-zero',
    0
  ),
  (
    '00000000-0000-0000-0000-000000005003',
    '00000000-0000-0000-0000-000000003001',
    'inventory-test-quantity-integer',
    4
  ),
  (
    '00000000-0000-0000-0000-000000005004',
    '00000000-0000-0000-0000-000000003001',
    'inventory-test-quantity-half',
    0.5
  ),
  (
    '00000000-0000-0000-0000-000000005005',
    '00000000-0000-0000-0000-000000003001',
    'inventory-test-quantity-fraction',
    2.375
  );

insert into public.inventory_items (user_id, name)
values (
  '00000000-0000-0000-0000-000000003001',
  'inventory-test-generated-id'
);

insert into public.inventory_items (id, user_id, name)
values (
  '00000000-0000-0000-0000-000000005007',
  '00000000-0000-0000-0000-000000003002',
  'inventory-test-item-delete-cascade'
);

select extensions.ok(
  (
    select id is not null
    from public.inventory_items
    where name = 'inventory-test-generated-id'
  ),
  'inventory_items UUID default works'
);

select extensions.ok(
  exists (
    select 1
    from public.inventory_items
    where id = '00000000-0000-0000-0000-000000005001'
      and user_id = '00000000-0000-0000-0000-000000003001'
  ),
  'a valid Inventory Item owner succeeds'
);

select extensions.throws_ok(
  $query$
    insert into public.inventory_items (user_id, name)
    values (
      '00000000-0000-0000-0000-000000003099',
      'inventory-test-invalid-owner'
    )
  $query$,
  '23503',
  'insert or update on table "inventory_items" violates foreign key constraint "inventory_items_user_id_fkey"',
  'Inventory Items reject an unknown owner'
);

select extensions.throws_ok(
  $query$
    insert into public.inventory_items (user_id)
    values ('00000000-0000-0000-0000-000000003001')
  $query$,
  '23502',
  'null value in column "name" of relation "inventory_items" violates not-null constraint',
  'Inventory Item name is required'
);

select extensions.ok(
  (
    select notes is null
      and brand is null
      and color is null
      and item_type is null
      and size is null
      and sku is null
      and unit is null
    from public.inventory_items
    where id = '00000000-0000-0000-0000-000000005001'
  ),
  'optional Inventory Item metadata accepts NULL'
);

select extensions.ok(
  (
    select quantity is null
    from public.inventory_items
    where id = '00000000-0000-0000-0000-000000005001'
  ),
  'quantity accepts NULL'
);

select extensions.is(
  (
    select quantity
    from public.inventory_items
    where id = '00000000-0000-0000-0000-000000005002'
  ),
  0::numeric,
  'quantity accepts zero'
);

select extensions.is(
  (
    select quantity
    from public.inventory_items
    where id = '00000000-0000-0000-0000-000000005003'
  ),
  4::numeric,
  'quantity accepts a positive integer'
);

select extensions.ok(
  (
    select count(*) = 2
      and bool_or(quantity = 0.5)
      and bool_or(quantity = 2.375)
    from public.inventory_items
    where id in (
      '00000000-0000-0000-0000-000000005004',
      '00000000-0000-0000-0000-000000005005'
    )
  ),
  'quantity accepts fractional amounts including 0.5 and 2.375'
);

select extensions.throws_ok(
  $query$
    insert into public.inventory_items (user_id, name, quantity)
    values (
      '00000000-0000-0000-0000-000000003001',
      'inventory-test-negative-quantity',
      -0.001
    )
  $query$,
  '23514',
  'new row for relation "inventory_items" violates check constraint "inventory_items_quantity_check"',
  'negative quantity is rejected'
);

select extensions.ok(
  (
    select created_at = transaction_timestamp()
      and updated_at = transaction_timestamp()
    from public.inventory_items
    where id = '00000000-0000-0000-0000-000000005001'
  ),
  'Inventory Item created_at and updated_at defaults work'
);

update public.inventory_items
set updated_at = '2000-01-01 00:00:00+00'
where id = '00000000-0000-0000-0000-000000005001';

update public.inventory_items
set notes = 'updated by trigger test'
where id = '00000000-0000-0000-0000-000000005001';

select extensions.ok(
  (
    select updated_at > '2000-01-01 00:00:00+00'
      and updated_at = transaction_timestamp()
    from public.inventory_items
    where id = '00000000-0000-0000-0000-000000005001'
  ),
  'Inventory Item updates advance updated_at'
);

select extensions.ok(
  to_regclass('public.vendors') is not null,
  'vendors table exists'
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
      and table_name = 'vendors'
  ),
  jsonb_build_array(
    jsonb_build_object('name', 'id', 'type', 'uuid', 'nullable', 'NO', 'default', 'gen_random_uuid()'),
    jsonb_build_object('name', 'name', 'type', 'text', 'nullable', 'NO', 'default', null),
    jsonb_build_object(
      'name', 'created_at',
      'type', 'timestamp with time zone',
      'nullable', 'NO',
      'default', 'now()'
    )
  ),
  'vendors columns have the expected types and defaults'
);

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.vendors'::regclass
      and c.contype = 'p'
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.vendors'::regclass
            and a.attname = 'id'
        )
      ]::smallint[]
  ),
  'vendors id is the primary key'
);

insert into public.vendors (id, name)
values
  ('00000000-0000-0000-0000-000000006001', 'Inventory Test Vendor One'),
  ('00000000-0000-0000-0000-000000006002', 'Inventory Test Vendor Two');

insert into public.vendors (name)
values ('Inventory Test Generated Vendor');

select extensions.ok(
  (
    select id is not null
    from public.vendors
    where name = 'Inventory Test Generated Vendor'
  ),
  'vendor UUID default works'
);

select extensions.throws_ok(
  $query$
    insert into public.vendors (name)
    values (null)
  $query$,
  '23502',
  'null value in column "name" of relation "vendors" violates not-null constraint',
  'vendor name is required'
);

select extensions.throws_ok(
  $query$
    insert into public.vendors (name)
    values ('Inventory Test Vendor One')
  $query$,
  '23505',
  'duplicate key value violates unique constraint "vendors_name_key"',
  'duplicate vendor names are rejected'
);

select extensions.ok(
  to_regclass('public.inventory_item_vendors') is not null,
  'inventory_item_vendors table exists'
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
      and table_name = 'inventory_item_vendors'
  ),
  jsonb_build_array(
    jsonb_build_object(
      'name', 'inventory_item_id',
      'type', 'uuid',
      'nullable', 'NO',
      'default', null
    ),
    jsonb_build_object('name', 'vendor_id', 'type', 'uuid', 'nullable', 'NO', 'default', null),
    jsonb_build_object(
      'name', 'created_at',
      'type', 'timestamp with time zone',
      'nullable', 'NO',
      'default', 'now()'
    )
  ),
  'inventory_item_vendors columns have the expected types and defaults'
);

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.inventory_item_vendors'::regclass
      and c.contype = 'p'
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.inventory_item_vendors'::regclass
            and a.attname = 'inventory_item_id'
        ),
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.inventory_item_vendors'::regclass
            and a.attname = 'vendor_id'
        )
      ]::smallint[]
  ),
  'inventory_item_vendors uses the composite primary key'
);

insert into public.inventory_item_vendors (inventory_item_id, vendor_id)
values
  (
    '00000000-0000-0000-0000-000000005001',
    '00000000-0000-0000-0000-000000006001'
  ),
  (
    '00000000-0000-0000-0000-000000005001',
    '00000000-0000-0000-0000-000000006002'
  ),
  (
    '00000000-0000-0000-0000-000000005002',
    '00000000-0000-0000-0000-000000006001'
  ),
  (
    '00000000-0000-0000-0000-000000005007',
    '00000000-0000-0000-0000-000000006002'
  );

select extensions.ok(
  exists (
    select 1
    from public.inventory_item_vendors
    where inventory_item_id = '00000000-0000-0000-0000-000000005001'
      and vendor_id = '00000000-0000-0000-0000-000000006001'
  ),
  'valid Inventory Item and Vendor association succeeds'
);

select extensions.throws_ok(
  $query$
    insert into public.inventory_item_vendors (inventory_item_id, vendor_id)
    values (
      '00000000-0000-0000-0000-000000005099',
      '00000000-0000-0000-0000-000000006001'
    )
  $query$,
  '23503',
  'insert or update on table "inventory_item_vendors" violates foreign key constraint "inventory_item_vendors_inventory_item_id_fkey"',
  'association rejects an unknown Inventory Item'
);

select extensions.throws_ok(
  $query$
    insert into public.inventory_item_vendors (inventory_item_id, vendor_id)
    values (
      '00000000-0000-0000-0000-000000005002',
      '00000000-0000-0000-0000-000000006099'
    )
  $query$,
  '23503',
  'insert or update on table "inventory_item_vendors" violates foreign key constraint "inventory_item_vendors_vendor_id_fkey"',
  'association rejects an unknown Vendor'
);

select extensions.throws_ok(
  $query$
    insert into public.inventory_item_vendors (inventory_item_id, vendor_id)
    values (
      '00000000-0000-0000-0000-000000005001',
      '00000000-0000-0000-0000-000000006001'
    )
  $query$,
  '23505',
  'duplicate key value violates unique constraint "inventory_item_vendors_pkey"',
  'duplicate Inventory Item and Vendor associations are rejected'
);

select extensions.throws_ok(
  $query$
    delete from public.vendors
    where id = '00000000-0000-0000-0000-000000006002'
  $query$,
  '23503',
  'update or delete on table "vendors" violates foreign key constraint "inventory_item_vendors_vendor_id_fkey" on table "inventory_item_vendors"',
  'deleting a Vendor with associations is restricted'
);

select extensions.ok(
  to_regclass('public.inventory_item_media') is not null,
  'inventory_item_media table exists'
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
      and table_name = 'inventory_item_media'
  ),
  jsonb_build_array(
    jsonb_build_object('name', 'id', 'type', 'uuid', 'nullable', 'NO', 'default', 'gen_random_uuid()'),
    jsonb_build_object(
      'name', 'inventory_item_id',
      'type', 'uuid',
      'nullable', 'NO',
      'default', null
    ),
    jsonb_build_object('name', 'storage_path', 'type', 'text', 'nullable', 'NO', 'default', null),
    jsonb_build_object('name', 'display_order', 'type', 'integer', 'nullable', 'NO', 'default', '0'),
    jsonb_build_object(
      'name', 'created_at',
      'type', 'timestamp with time zone',
      'nullable', 'NO',
      'default', 'now()'
    )
  ),
  'inventory_item_media columns have the expected types and defaults'
);

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.inventory_item_media'::regclass
      and c.contype = 'p'
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.inventory_item_media'::regclass
            and a.attname = 'id'
        )
      ]::smallint[]
  ),
  'inventory_item_media id is the primary key'
);

insert into public.inventory_item_media (inventory_item_id, storage_path)
values (
  '00000000-0000-0000-0000-000000005001',
  'inventory-test/shared-path-a'
);

insert into public.inventory_item_media (
  inventory_item_id,
  storage_path,
  display_order
)
values
  (
    '00000000-0000-0000-0000-000000005001',
    'inventory-test/path-b',
    1
  ),
  (
    '00000000-0000-0000-0000-000000005002',
    'inventory-test/shared-path-a',
    0
  ),
  (
    '00000000-0000-0000-0000-000000005007',
    'inventory-test/delete-cascade-path',
    3
  );

select extensions.ok(
  (
    select id is not null and display_order = 0
    from public.inventory_item_media
    where inventory_item_id = '00000000-0000-0000-0000-000000005001'
      and storage_path = 'inventory-test/shared-path-a'
  ),
  'media UUID and display_order defaults work'
);

select extensions.throws_ok(
  $query$
    insert into public.inventory_item_media (inventory_item_id, storage_path)
    values (
      '00000000-0000-0000-0000-000000005099',
      'inventory-test/invalid-item-path'
    )
  $query$,
  '23503',
  'insert or update on table "inventory_item_media" violates foreign key constraint "inventory_item_media_inventory_item_id_fkey"',
  'media rejects an unknown Inventory Item'
);

select extensions.throws_ok(
  $query$
    insert into public.inventory_item_media (inventory_item_id, storage_path)
    values (
      '00000000-0000-0000-0000-000000005001',
      null
    )
  $query$,
  '23502',
  'null value in column "storage_path" of relation "inventory_item_media" violates not-null constraint',
  'storage_path is required'
);

select extensions.ok(
  (
    select count(*) = 2
      and min(display_order) = 0
      and max(display_order) = 1
      and bool_and(display_order >= 0)
    from public.inventory_item_media
    where inventory_item_id = '00000000-0000-0000-0000-000000005001'
  ),
  'display_order accepts zero and positive values'
);

select extensions.throws_ok(
  $query$
    insert into public.inventory_item_media (
      inventory_item_id,
      storage_path,
      display_order
    )
    values (
      '00000000-0000-0000-0000-000000005001',
      'inventory-test/negative-order',
      -1
    )
  $query$,
  '23514',
  'new row for relation "inventory_item_media" violates check constraint "inventory_item_media_display_order_check"',
  'negative display_order is rejected'
);

select extensions.throws_ok(
  $query$
    insert into public.inventory_item_media (
      inventory_item_id,
      storage_path,
      display_order
    )
    values (
      '00000000-0000-0000-0000-000000005001',
      'inventory-test/duplicate-order',
      0
    )
  $query$,
  '23505',
  'duplicate key value violates unique constraint "inventory_item_media_inventory_item_id_display_order_key"',
  'duplicate display_order within one Inventory Item is rejected'
);

select extensions.ok(
  exists (
    select 1
    from public.inventory_item_media
    where inventory_item_id = '00000000-0000-0000-0000-000000005001'
      and display_order = 0
  )
  and exists (
    select 1
    from public.inventory_item_media
    where inventory_item_id = '00000000-0000-0000-0000-000000005002'
      and display_order = 0
  ),
  'the same display_order is allowed for different Inventory Items'
);

select extensions.throws_ok(
  $query$
    insert into public.inventory_item_media (
      inventory_item_id,
      storage_path,
      display_order
    )
    values (
      '00000000-0000-0000-0000-000000005001',
      'inventory-test/shared-path-a',
      2
    )
  $query$,
  '23505',
  'duplicate key value violates unique constraint "inventory_item_media_inventory_item_id_storage_path_key"',
  'duplicate storage_path within one Inventory Item is rejected'
);

select extensions.ok(
  exists (
    select 1
    from public.inventory_item_media
    where inventory_item_id = '00000000-0000-0000-0000-000000005001'
      and storage_path = 'inventory-test/shared-path-a'
  )
  and exists (
    select 1
    from public.inventory_item_media
    where inventory_item_id = '00000000-0000-0000-0000-000000005002'
      and storage_path = 'inventory-test/shared-path-a'
  ),
  'the same storage_path is allowed for different Inventory Items'
);

delete from public.inventory_items
where id = '00000000-0000-0000-0000-000000005007';

select extensions.ok(
  not exists (
    select 1
    from public.inventory_item_vendors
    where inventory_item_id = '00000000-0000-0000-0000-000000005007'
  )
  and not exists (
    select 1
    from public.inventory_item_media
    where inventory_item_id = '00000000-0000-0000-0000-000000005007'
  ),
  'deleting an Inventory Item cascades association and media rows'
);

delete from public.profiles
where id = '00000000-0000-0000-0000-000000003001';

select extensions.is(
  (
    select count(*)::integer
    from public.inventory_items
    where user_id = '00000000-0000-0000-0000-000000003001'
  ),
  0,
  'deleting an owner cascades their Inventory Items'
);

select extensions.is(
  (
    select count(*)::integer
    from public.inventory_item_vendors
    where inventory_item_id in (
      '00000000-0000-0000-0000-000000005001',
      '00000000-0000-0000-0000-000000005002',
      '00000000-0000-0000-0000-000000005003',
      '00000000-0000-0000-0000-000000005004',
      '00000000-0000-0000-0000-000000005005'
    )
  ),
  0,
  'deleting an owner cascades their vendor associations'
);

select extensions.is(
  (
    select count(*)::integer
    from public.inventory_item_media
    where inventory_item_id in (
      '00000000-0000-0000-0000-000000005001',
      '00000000-0000-0000-0000-000000005002',
      '00000000-0000-0000-0000-000000005003',
      '00000000-0000-0000-0000-000000005004',
      '00000000-0000-0000-0000-000000005005'
    )
  ),
  0,
  'deleting an owner cascades their media rows'
);

select extensions.is(
  (
    select count(*)::integer
    from public.vendors
    where id in (
      '00000000-0000-0000-0000-000000006001',
      '00000000-0000-0000-0000-000000006002'
    )
  ),
  2,
  'deleting an owner does not delete shared Vendors'
);

select * from extensions.finish();

rollback;
