create table public.user_patterns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null
    references public.profiles(id) on delete cascade,
  pattern_id uuid not null
    references public.patterns(id) on delete restrict,
  status public.project_status not null default 'NOT_STARTED',
  percent_progress numeric(5, 2) not null default 0,
  saved_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_patterns_percent_progress_check
    check (percent_progress between 0 and 100),
  constraint user_patterns_user_id_pattern_id_key
    unique (user_id, pattern_id)
);

create trigger set_user_patterns_updated_at
before update on public.user_patterns
for each row
execute function public.set_updated_at();

create table public.user_tutorials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null
    references public.profiles(id) on delete cascade,
  tutorial_id uuid not null
    references public.tutorials(id) on delete restrict,
  status public.project_status not null default 'NOT_STARTED',
  percent_progress numeric(5, 2) not null default 0,
  saved_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_tutorials_percent_progress_check
    check (percent_progress between 0 and 100),
  constraint user_tutorials_user_id_tutorial_id_key
    unique (user_id, tutorial_id)
);

create trigger set_user_tutorials_updated_at
before update on public.user_tutorials
for each row
execute function public.set_updated_at();
