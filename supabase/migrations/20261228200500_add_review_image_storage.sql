alter table public.reviews
  add column image_path text;

alter table public.reviews
  add constraint reviews_image_path_format_check
  check (
    image_path is null
    or image_path ~* (
      '^'
      || user_id::text
      || '/'
      || id::text
      || '/[a-z0-9][a-z0-9._-]*\.(jpg|jpeg|png|webp)$'
    )
  );

create unique index reviews_image_path_unique_idx
  on public.reviews (image_path)
  where image_path is not null;

grant insert (image_path) on table public.reviews to authenticated;
grant update (image_path) on table public.reviews to authenticated;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'review-images',
  'review-images',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy review_images_insert_owned_review
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'review-images'
  and owner = (select auth.uid())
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
  and exists (
    select 1
    from public.reviews as review_row
    where review_row.id::text = (storage.foldername(name))[2]
      and review_row.user_id = (select auth.uid())
  )
);

create policy review_images_select_visible_reviews
on storage.objects
for select
to authenticated
using (
  bucket_id = 'review-images'
  and exists (
    select 1
    from public.reviews as review_row
    where review_row.image_path = name
  )
);

create policy review_images_delete_own_folder
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'review-images'
  and owner = (select auth.uid())
  and (storage.foldername(name))[1] = ((select auth.uid()))::text
);
