create or replace view public.public_profiles
with (security_barrier = true)
as
select
  p.id,
  case
    when p.is_anonymized then 'Anonymous User'
    else p.username
  end as username,
  case
    when p.is_anonymized then null::text
    else p.avatar_path
  end as avatar_path
from public.profiles as p
where exists (
    select 1
    from public.patterns as attributed_pattern
    where attributed_pattern.created_by = p.id
      and attributed_pattern.publication_status = 'PUBLISHED'
      and attributed_pattern.visibility = 'PUBLIC'
      and attributed_pattern.archived_at is null
  )
  or exists (
    select 1
    from public.tutorials as attributed_tutorial
    where attributed_tutorial.created_by = p.id
      and attributed_tutorial.publication_status = 'PUBLISHED'
      and attributed_tutorial.visibility = 'PUBLIC'
      and attributed_tutorial.archived_at is null
  )
  or exists (
    select 1
    from public.reviews as attributed_review
    where attributed_review.user_id = p.id
      and (
        exists (
          select 1
          from public.patterns as reviewed_pattern
          where reviewed_pattern.id = attributed_review.pattern_id
            and reviewed_pattern.publication_status = 'PUBLISHED'
            and reviewed_pattern.visibility = 'PUBLIC'
            and reviewed_pattern.archived_at is null
        )
        or exists (
          select 1
          from public.tutorials as reviewed_tutorial
          where reviewed_tutorial.id = attributed_review.tutorial_id
            and reviewed_tutorial.publication_status = 'PUBLISHED'
            and reviewed_tutorial.visibility = 'PUBLIC'
            and reviewed_tutorial.archived_at is null
        )
      )
  );
