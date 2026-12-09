create index patterns_created_by_idx
  on public.patterns (created_by);

create index patterns_project_type_id_idx
  on public.patterns (project_type_id);

create index patterns_project_subtype_id_idx
  on public.patterns (project_subtype_id);

create index patterns_remixed_from_pattern_id_idx
  on public.patterns (remixed_from_pattern_id);

create index patterns_publication_status_visibility_archived_at_idx
  on public.patterns (publication_status, visibility, archived_at);

create index tutorials_created_by_idx
  on public.tutorials (created_by);

create index tutorials_project_type_id_idx
  on public.tutorials (project_type_id);

create index tutorials_project_subtype_id_idx
  on public.tutorials (project_subtype_id);

create index tutorials_publication_status_visibility_archived_at_idx
  on public.tutorials (publication_status, visibility, archived_at);

create index user_patterns_user_id_status_idx
  on public.user_patterns (user_id, status);

create index user_patterns_user_id_saved_at_idx
  on public.user_patterns (user_id, saved_at);

create index user_patterns_pattern_id_idx
  on public.user_patterns (pattern_id);

create index user_tutorials_user_id_status_idx
  on public.user_tutorials (user_id, status);

create index user_tutorials_user_id_saved_at_idx
  on public.user_tutorials (user_id, saved_at);

create index user_tutorials_tutorial_id_idx
  on public.user_tutorials (tutorial_id);

create index history_items_user_started_at_idx
  on public.history_items (user_id, started_at desc);

create index history_items_pattern_id_idx
  on public.history_items (pattern_id);

create index history_items_tutorial_id_idx
  on public.history_items (tutorial_id);

create index reviews_pattern_created_at_idx
  on public.reviews (pattern_id, created_at desc);

create index reviews_tutorial_created_at_idx
  on public.reviews (tutorial_id, created_at desc);

create index reviews_user_id_idx
  on public.reviews (user_id);

create index inventory_items_user_id_idx
  on public.inventory_items (user_id);
