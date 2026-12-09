create table public.tutorials (
  id uuid primary key default gen_random_uuid(),
  project_type_id uuid not null
    references public.project_types(id) on delete restrict,
  project_subtype_id uuid,
  name text not null,
  description text,
  difficulty smallint,
  created_by uuid not null
    references public.profiles(id) on delete restrict,
  publication_status public.publication_status not null default 'DRAFT',
  visibility public.content_visibility not null default 'PRIVATE',
  preview_media_path text,
  author_abandoned_at timestamptz,
  archived_at timestamptz,
  archive_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tutorials_difficulty_check
    check (difficulty between 1 and 3),
  constraint tutorials_project_subtype_project_type_key
    foreign key (project_subtype_id, project_type_id)
    references public.project_subtypes (id, project_type_id)
    on delete restrict
);

create trigger set_tutorials_updated_at
before update on public.tutorials
for each row
execute function public.set_updated_at();
