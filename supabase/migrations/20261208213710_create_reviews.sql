create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null
    references public.profiles(id) on delete restrict,
  pattern_id uuid
    references public.patterns(id) on delete restrict,
  tutorial_id uuid
    references public.tutorials(id) on delete restrict,
  rating numeric(2, 1) not null,
  review_text text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reviews_rating_check
    check (rating between 1 and 5),
  constraint reviews_exactly_one_content_check
    check (
      (pattern_id is not null and tutorial_id is null)
      or (pattern_id is null and tutorial_id is not null)
    )
);

create trigger set_reviews_updated_at
before update on public.reviews
for each row
execute function public.set_updated_at();
