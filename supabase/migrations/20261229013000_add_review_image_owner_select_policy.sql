create policy review_images_select_owner_folder
on storage.objects
for select
to authenticated
using (
  bucket_id = 'review-images'
  and owner = (select auth.uid())
  and (storage.foldername(name))[1] = ((select auth.uid()))::text
);
