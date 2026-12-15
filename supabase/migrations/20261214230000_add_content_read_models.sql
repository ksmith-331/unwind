-- Content author display and review aggregate read models.
--
-- These are security_barrier views owned by postgres (like public_profiles).
-- They deliberately bypass table RLS and therefore embed the SAME readability
-- predicate as patterns_select_community_or_owner / tutorials_select_community_or_owner:
--   (PUBLISHED and PUBLIC and not archived) or (own and not archived).
-- Unreadable content yields no row, so nothing about it can leak.

create view public.pattern_author_display
with (security_barrier = true)
as
select
  content.id as pattern_id,
  case
    when content.author_abandoned_at is not null or creator.is_anonymized
      then null::uuid
    else creator.id
  end as creator_id,
  case
    when content.author_abandoned_at is not null or creator.is_anonymized
      then 'Anonymous User'
    else creator.username
  end as username,
  case
    when content.author_abandoned_at is not null or creator.is_anonymized
      then null::text
    else creator.avatar_path
  end as avatar_path,
  (content.author_abandoned_at is not null or creator.is_anonymized)
    as is_anonymous
from public.patterns as content
join public.profiles as creator on creator.id = content.created_by
where (
    content.publication_status = 'PUBLISHED'
    and content.visibility = 'PUBLIC'
    and content.archived_at is null
  )
  or (
    content.created_by = (select auth.uid())
    and content.archived_at is null
  );

create view public.tutorial_author_display
with (security_barrier = true)
as
select
  content.id as tutorial_id,
  case
    when content.author_abandoned_at is not null or creator.is_anonymized
      then null::uuid
    else creator.id
  end as creator_id,
  case
    when content.author_abandoned_at is not null or creator.is_anonymized
      then 'Anonymous User'
    else creator.username
  end as username,
  case
    when content.author_abandoned_at is not null or creator.is_anonymized
      then null::text
    else creator.avatar_path
  end as avatar_path,
  (content.author_abandoned_at is not null or creator.is_anonymized)
    as is_anonymous
from public.tutorials as content
join public.profiles as creator on creator.id = content.created_by
where (
    content.publication_status = 'PUBLISHED'
    and content.visibility = 'PUBLIC'
    and content.archived_at is null
  )
  or (
    content.created_by = (select auth.uid())
    and content.archived_at is null
  );

-- Reviews only count while the content is published and public, matching
-- reviews_select_eligible_content. Zero-review content returns count 0 and a
-- NULL average.
create view public.pattern_review_summaries
with (security_barrier = true)
as
select
  content.id as pattern_id,
  count(review.id)::integer as review_count,
  round(avg(review.rating), 2)::numeric(3, 2) as average_rating
from public.patterns as content
left join public.reviews as review
  on review.pattern_id = content.id
  and content.publication_status = 'PUBLISHED'
  and content.visibility = 'PUBLIC'
where (
    content.publication_status = 'PUBLISHED'
    and content.visibility = 'PUBLIC'
    and content.archived_at is null
  )
  or (
    content.created_by = (select auth.uid())
    and content.archived_at is null
  )
group by content.id;

create view public.tutorial_review_summaries
with (security_barrier = true)
as
select
  content.id as tutorial_id,
  count(review.id)::integer as review_count,
  round(avg(review.rating), 2)::numeric(3, 2) as average_rating
from public.tutorials as content
left join public.reviews as review
  on review.tutorial_id = content.id
  and content.publication_status = 'PUBLISHED'
  and content.visibility = 'PUBLIC'
where (
    content.publication_status = 'PUBLISHED'
    and content.visibility = 'PUBLIC'
    and content.archived_at is null
  )
  or (
    content.created_by = (select auth.uid())
    and content.archived_at is null
  )
group by content.id;

revoke all privileges on table
  public.pattern_author_display,
  public.tutorial_author_display,
  public.pattern_review_summaries,
  public.tutorial_review_summaries
from public, anon, authenticated, service_role;

grant select on table
  public.pattern_author_display,
  public.tutorial_author_display,
  public.pattern_review_summaries,
  public.tutorial_review_summaries
to authenticated, service_role;
