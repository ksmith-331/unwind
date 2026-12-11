grant usage on schema public to service_role;

revoke all privileges on table
  public.profiles,
  public.project_types,
  public.project_subtypes,
  public.patterns,
  public.tutorials,
  public.user_patterns,
  public.user_tutorials,
  public.history_items,
  public.reviews,
  public.inventory_items,
  public.vendors,
  public.inventory_item_vendors,
  public.inventory_item_media,
  public.user_stats
from service_role;

grant select, insert, update, delete on table
  public.profiles,
  public.project_types,
  public.project_subtypes,
  public.patterns,
  public.tutorials,
  public.user_patterns,
  public.user_tutorials,
  public.history_items,
  public.reviews,
  public.inventory_items,
  public.vendors,
  public.inventory_item_vendors,
  public.inventory_item_media,
  public.user_stats
to service_role;

revoke all privileges on table public.public_profiles from service_role;
grant select on table public.public_profiles to service_role;

revoke all privileges on function public._lock_eligible_pattern(uuid) from service_role;
revoke all privileges on function public._lock_eligible_tutorial(uuid) from service_role;
revoke all privileges on function public.is_eligible_remix_source(uuid) from service_role;

revoke all privileges on function public.start_pattern(uuid) from service_role;
revoke all privileges on function public.restart_pattern(uuid) from service_role;
revoke all privileges on function public.remove_pattern_from_progress(uuid) from service_role;
revoke all privileges on function public.complete_pattern(uuid) from service_role;
revoke all privileges on function public.save_pattern(uuid) from service_role;
revoke all privileges on function public.remove_pattern_from_saved(uuid) from service_role;
revoke all privileges on function public.start_tutorial(uuid) from service_role;
revoke all privileges on function public.restart_tutorial(uuid) from service_role;
revoke all privileges on function public.remove_tutorial_from_progress(uuid) from service_role;
revoke all privileges on function public.complete_tutorial(uuid) from service_role;
revoke all privileges on function public.save_tutorial(uuid) from service_role;
revoke all privileges on function public.remove_tutorial_from_saved(uuid) from service_role;

grant execute on function public.start_pattern(uuid) to service_role;
grant execute on function public.restart_pattern(uuid) to service_role;
grant execute on function public.remove_pattern_from_progress(uuid) to service_role;
grant execute on function public.complete_pattern(uuid) to service_role;
grant execute on function public.save_pattern(uuid) to service_role;
grant execute on function public.remove_pattern_from_saved(uuid) to service_role;
grant execute on function public.start_tutorial(uuid) to service_role;
grant execute on function public.restart_tutorial(uuid) to service_role;
grant execute on function public.remove_tutorial_from_progress(uuid) to service_role;
grant execute on function public.complete_tutorial(uuid) to service_role;
grant execute on function public.save_tutorial(uuid) to service_role;
grant execute on function public.remove_tutorial_from_saved(uuid) to service_role;
