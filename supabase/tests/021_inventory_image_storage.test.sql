begin;

select extensions.plan(6);

select extensions.ok(
  exists (
    select 1
    from storage.buckets
    where id = 'inventory-images'
      and public = false
      and file_size_limit = 5242880
      and (
        select array_agg(mime_type order by mime_type)
        from unnest(allowed_mime_types) as mime_type
      ) = array['image/jpeg', 'image/png', 'image/webp']::text[]
  ),
  'inventory-images bucket is private and enforces 5 MB + jpeg/png/webp configuration'
);

insert into auth.users (id, aud, role, email)
values
  ('00000000-0000-0000-0000-00000000b101', 'authenticated', 'authenticated', 'inventory-media-owner@example.invalid'),
  ('00000000-0000-0000-0000-00000000b102', 'authenticated', 'authenticated', 'inventory-media-other@example.invalid');

insert into public.profiles (id, username)
values
  ('00000000-0000-0000-0000-00000000b101', 'inventory-media-owner'),
  ('00000000-0000-0000-0000-00000000b102', 'inventory-media-other');

insert into public.inventory_items (id, user_id, name)
values
  ('00000000-0000-0000-0000-00000000b111', '00000000-0000-0000-0000-00000000b101', 'Owner Item');

insert into public.inventory_item_media (inventory_item_id, storage_path, display_order)
values (
  '00000000-0000-0000-0000-00000000b111',
  '00000000-0000-0000-0000-00000000b101/00000000-0000-0000-0000-00000000b111/thumbnail.png',
  0
);

select extensions.throws_ok(
  $query$
    insert into public.inventory_item_media (inventory_item_id, storage_path, display_order)
    values (
      '00000000-0000-0000-0000-00000000b111',
      '00000000-0000-0000-0000-00000000b101/00000000-0000-0000-0000-00000000b111/additional-three.png',
      3
    )
  $query$,
  '23514',
  'new row for relation "inventory_item_media" violates check constraint "inventory_item_media_display_order_check"',
  'display_order is restricted to 0 through 2'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000b101', true);

insert into storage.objects (bucket_id, name, owner)
values (
  'inventory-images',
  '00000000-0000-0000-0000-00000000b101/00000000-0000-0000-0000-00000000b111/uploaded.webp',
  '00000000-0000-0000-0000-00000000b101'
);

select extensions.ok(
  exists (
    select 1
    from storage.objects
    where bucket_id = 'inventory-images'
      and name = '00000000-0000-0000-0000-00000000b101/00000000-0000-0000-0000-00000000b111/uploaded.webp'
  ),
  'owner can insert inventory image object in owned folder'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000b102', true);

select extensions.throws_ok(
  $query$
    insert into storage.objects (bucket_id, name, owner)
    values (
      'inventory-images',
      '00000000-0000-0000-0000-00000000b101/00000000-0000-0000-0000-00000000b111/blocked.png',
      '00000000-0000-0000-0000-00000000b102'
    )
  $query$,
  '42501',
  'new row violates row-level security policy for table "objects"',
  'non-owner cannot insert objects into another inventory owner folder'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000b101', true);

select extensions.ok(
  exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'inventory_images_delete_owner_folder'
  ),
  'inventory-images delete policy exists for owner folder cleanup'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000b102', true);

select extensions.is(
  (
    select count(*)::integer
    from storage.objects
    where bucket_id = 'inventory-images'
  ),
  0,
  'non-owner cannot read inventory image objects from another owner folder'
);

select * from extensions.finish();
rollback;
