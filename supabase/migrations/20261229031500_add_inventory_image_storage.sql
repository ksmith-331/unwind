alter table public.inventory_item_media
  drop constraint inventory_item_media_display_order_check;

alter table public.inventory_item_media
  add constraint inventory_item_media_display_order_check
  check (display_order >= 0 and display_order <= 2);

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'inventory-images',
  'inventory-images',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists inventory_images_insert_owned_item on storage.objects;
drop policy if exists inventory_images_select_owner_folder on storage.objects;
drop policy if exists inventory_images_delete_owner_folder on storage.objects;

create policy inventory_images_insert_owned_item
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'inventory-images'
  and array_length(storage.foldername(name), 1) = 2
  and (storage.foldername(name))[1] = ((select auth.uid()))::text
  and (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  and name ~* (
    '^'
    || ((select auth.uid()))::text
    || '/'
    || (storage.foldername(name))[2]
    || '/[a-z0-9][a-z0-9._-]*\.(jpg|jpeg|png|webp)$'
  )
);

create policy inventory_images_select_owner_folder
on storage.objects
for select
to authenticated
using (
  bucket_id = 'inventory-images'
  and (storage.foldername(name))[1] = ((select auth.uid()))::text
);

create policy inventory_images_delete_owner_folder
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'inventory-images'
  and (storage.foldername(name))[1] = ((select auth.uid()))::text
);
