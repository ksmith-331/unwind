create table public.project_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table public.project_subtypes (
  id uuid primary key default gen_random_uuid(),
  project_type_id uuid not null
    references public.project_types(id) on delete restrict,
  name text not null,
  created_at timestamptz not null default now(),
  unique (project_type_id, name)
);
