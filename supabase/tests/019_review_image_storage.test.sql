begin;

select extensions.plan(13);

select extensions.ok(
  exists (
    select 1
    from storage.buckets
    where id = 'review-images'
      and public = false
      and file_size_limit = 5242880
      and (
        select array_agg(mime_type order by mime_type)
        from unnest(allowed_mime_types) as mime_type
      ) = array['image/jpeg', 'image/png', 'image/webp']::text[]
  ),
  'review-images bucket is private and enforces 5 MB + jpeg/png/webp configuration'
);

insert into auth.users (id, aud, role, email)
values
  (
    '00000000-0000-0000-0000-00000000a901',
    'authenticated',
    'authenticated',
    'review-image-owner@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-00000000a902',
    'authenticated',
    'authenticated',
    'review-image-other@example.invalid'
  );

insert into public.profiles (id, username)
values
  ('00000000-0000-0000-0000-00000000a901', 'review-image-owner'),
  ('00000000-0000-0000-0000-00000000a902', 'review-image-other');

insert into public.project_types (id, name)
values ('00000000-0000-0000-0000-00000000a911', 'review-image-type');

insert into public.patterns (
  id,
  project_type_id,
  name,
  created_by,
  publication_status,
  visibility,
  archived_at
)
values
  (
    '00000000-0000-0000-0000-00000000a921',
    '00000000-0000-0000-0000-00000000a911',
    'review-image-public-pattern',
    '00000000-0000-0000-0000-00000000a902',
    'PUBLISHED',
    'PUBLIC',
    null
  ),
  (
    '00000000-0000-0000-0000-00000000a922',
    '00000000-0000-0000-0000-00000000a911',
    'review-image-draft-pattern',
    '00000000-0000-0000-0000-00000000a902',
    'DRAFT',
    'PRIVATE',
    null
  ),
  (
    '00000000-0000-0000-0000-00000000a923',
    '00000000-0000-0000-0000-00000000a911',
    'review-image-archived-pattern',
    '00000000-0000-0000-0000-00000000a902',
    'PUBLISHED',
    'PUBLIC',
    now()
  );

insert into public.reviews (id, user_id, pattern_id, rating, image_path)
values
  (
    '00000000-0000-0000-0000-00000000a931',
    '00000000-0000-0000-0000-00000000a901',
    '00000000-0000-0000-0000-00000000a921',
    4.0,
    null
  ),
  (
    '00000000-0000-0000-0000-00000000a932',
    '00000000-0000-0000-0000-00000000a901',
    '00000000-0000-0000-0000-00000000a922',
    4.0,
    '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a932/draft.png'
  ),
  (
    '00000000-0000-0000-0000-00000000a933',
    '00000000-0000-0000-0000-00000000a901',
    '00000000-0000-0000-0000-00000000a923',
    4.0,
    '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a933/archived.webp'
  ),
  (
    '00000000-0000-0000-0000-00000000a934',
    '00000000-0000-0000-0000-00000000a901',
    '00000000-0000-0000-0000-00000000a921',
    5.0,
    null
  );

insert into storage.objects (bucket_id, name, owner)
values
  (
    'review-images',
    '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a932/draft.png',
    '00000000-0000-0000-0000-00000000a901'
  ),
  (
    'review-images',
    '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a933/archived.webp',
    '00000000-0000-0000-0000-00000000a901'
  );

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000a901', true);

insert into storage.objects (bucket_id, name, owner)
values (
  'review-images',
  '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a931/initial.png',
  '00000000-0000-0000-0000-00000000a901'
);

update public.reviews
set image_path = '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a931/initial.png'
where id = '00000000-0000-0000-0000-00000000a931';

select extensions.ok(
  exists (
    select 1
    from public.reviews
    where id = '00000000-0000-0000-0000-00000000a931'
      and image_path = '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a931/initial.png'
  ),
  'review created without image can upload first image then set image_path'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000a902', true);

select extensions.is(
  (
    select count(*)::integer
    from storage.objects
    where bucket_id = 'review-images'
      and name in (
        '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a931/initial.png',
        '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a932/draft.png',
        '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a933/archived.webp'
      )
  ),
  1,
  'authorized reads match review visibility and exclude draft or archived review images'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000a901', true);

insert into storage.objects (bucket_id, name, owner)
values (
  'review-images',
  '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a931/replacement.webp',
  '00000000-0000-0000-0000-00000000a901'
);

update public.reviews
set image_path = '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a931/replacement.webp'
where id = '00000000-0000-0000-0000-00000000a931';

set local role postgres;

select extensions.ok(
  exists (
    select 1
    from public.reviews
    where id = '00000000-0000-0000-0000-00000000a931'
      and image_path = '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a931/replacement.webp'
  )
  and exists (
    select 1
    from storage.objects
    where bucket_id = 'review-images'
      and name = '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a931/initial.png'
  ),
  'image replacement is supported by upload-new then update-image-path without deleting previous object first'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000a901', true);

select extensions.ok(
  exists (
    select 1
    from storage.objects
    where bucket_id = 'review-images'
      and name = '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a931/initial.png'
  ),
  'owner can select unreferenced objects in their own review folder for cleanup'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000a901', true);

update public.reviews
set image_path = null
where id = '00000000-0000-0000-0000-00000000a934';

select extensions.ok(
  exists (
    select 1
    from public.reviews
    where id = '00000000-0000-0000-0000-00000000a934'
      and image_path is null
  ),
  'image removal is supported by clearing image_path'
);

set local role postgres;

insert into public.reviews (id, user_id, pattern_id, rating, image_path)
values (
  '00000000-0000-0000-0000-00000000a936',
  '00000000-0000-0000-0000-00000000a901',
  '00000000-0000-0000-0000-00000000a921',
  4.0,
  '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a936/delete-after-review-delete.jpg'
);

insert into storage.objects (bucket_id, name, owner)
values (
  'review-images',
  '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a936/delete-after-review-delete.jpg',
  '00000000-0000-0000-0000-00000000a901'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000a901', true);

delete from public.reviews
where id = '00000000-0000-0000-0000-00000000a936';

set local role postgres;

select extensions.ok(
  not exists (
    select 1
    from public.reviews
    where id = '00000000-0000-0000-0000-00000000a936'
  ),
  'review deletion removes the review row'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000a901', true);

select extensions.ok(
  exists (
    select 1
    from storage.objects
    where bucket_id = 'review-images'
      and name = '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a936/delete-after-review-delete.jpg'
  ),
  'owner can still select image path after review deletion for cleanup API calls'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000a902', true);

select extensions.throws_ok(
  $query$
    insert into storage.objects (bucket_id, name, owner)
    values (
      'review-images',
      '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a931/forbidden.png',
      '00000000-0000-0000-0000-00000000a902'
    )
  $query$,
  '42501',
  null,
  'non-owners cannot upload objects into another user review path'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000a901', true);

select extensions.throws_ok(
  $query$
    insert into storage.objects (bucket_id, name, owner)
    values (
      'review-images',
      '00000000-0000-0000-0000-00000000a901/00000000-0000-0000-0000-00000000a931/invalid.gif',
      '00000000-0000-0000-0000-00000000a901'
    )
  $query$,
  '42501',
  null,
  'invalid image paths are rejected by storage insert policy'
);

select extensions.ok(
  exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'review_images_delete_own_folder'
      and qual ilike '%bucket_id = ''review-images''%'
      and qual ilike '%owner =%'
      and qual ilike '%(storage.foldername(name))[1]%'
  ),
  'storage delete policy remains owner-scoped for review image cleanup'
);

select extensions.ok(
  exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'review_images_select_owner_folder'
      and qual ilike '%bucket_id = ''review-images''%'
      and qual ilike '%owner =%'
      and qual ilike '%(storage.foldername(name))[1]%'
  ),
  'storage owner-select policy exists for cleanup of unreferenced images'
);

select extensions.ok(
  exists (
    select 1
    from public.reviews
    where id = '00000000-0000-0000-0000-00000000a934'
      and image_path is null
  ),
  'existing reviews without images remain valid'
);

select * from extensions.finish();

rollback;
