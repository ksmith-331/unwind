create table public.history_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null
    references public.profiles(id) on delete cascade,
  pattern_id uuid
    references public.patterns(id) on delete restrict,
  tutorial_id uuid
    references public.tutorials(id) on delete restrict,
  status public.history_status not null default 'IN_PROGRESS',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint history_items_exactly_one_content_check
    check (
      (pattern_id is not null and tutorial_id is null)
      or (pattern_id is null and tutorial_id is not null)
    ),
  constraint history_items_status_timestamps_check
    check (
      (
        status = 'IN_PROGRESS'
        and ended_at is null
        and completed_at is null
      )
      or (
        status = 'COMPLETED'
        and ended_at is not null
        and completed_at is not null
      )
      or (
        status = 'ABANDONED'
        and ended_at is not null
        and completed_at is null
      )
    )
);

create unique index history_items_one_active_pattern_per_user_idx
  on public.history_items (user_id, pattern_id)
  where status = 'IN_PROGRESS' and pattern_id is not null;

create unique index history_items_one_active_tutorial_per_user_idx
  on public.history_items (user_id, tutorial_id)
  where status = 'IN_PROGRESS' and tutorial_id is not null;
