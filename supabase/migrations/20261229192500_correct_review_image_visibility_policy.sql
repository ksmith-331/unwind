drop policy if exists review_images_select_visible_reviews on storage.objects;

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
      and (
        (
          review_row.pattern_id is not null
          and exists (
            select 1
            from public.patterns as reviewed_pattern
            where reviewed_pattern.id = review_row.pattern_id
              and reviewed_pattern.publication_status = 'PUBLISHED'
              and reviewed_pattern.visibility = 'PUBLIC'
              and reviewed_pattern.archived_at is null
          )
        )
        or (
          review_row.tutorial_id is not null
          and exists (
            select 1
            from public.tutorials as reviewed_tutorial
            where reviewed_tutorial.id = review_row.tutorial_id
              and reviewed_tutorial.publication_status = 'PUBLISHED'
              and reviewed_tutorial.visibility = 'PUBLIC'
              and reviewed_tutorial.archived_at is null
          )
        )
      )
  )
);
