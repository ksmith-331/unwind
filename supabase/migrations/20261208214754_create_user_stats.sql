create table public.user_stats (
  user_id uuid primary key
    references public.profiles(id) on delete cascade,
  daily_streak integer not null default 0
    check (daily_streak >= 0),
  longest_streak integer not null default 0
    check (longest_streak >= 0),
  last_activity_date date,
  updated_at timestamptz not null default now()
);

create trigger set_user_stats_updated_at
before update on public.user_stats
for each row
execute function public.set_updated_at();
