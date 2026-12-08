create table public.profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  username text not null,
  avatar_path text,
  is_anonymized boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index profiles_username_lower_idx
  on public.profiles (lower(username));

create trigger set_profiles_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();
