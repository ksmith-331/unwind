create type public.project_status as enum (
  'NOT_STARTED',
  'IN_PROGRESS',
  'COMPLETED'
);

create type public.publication_status as enum (
  'DRAFT',
  'PUBLISHED'
);

create type public.content_visibility as enum (
  'PUBLIC',
  'PRIVATE'
);

create type public.history_status as enum (
  'IN_PROGRESS',
  'COMPLETED',
  'ABANDONED'
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
