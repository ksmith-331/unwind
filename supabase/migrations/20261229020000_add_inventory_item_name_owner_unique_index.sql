create unique index inventory_items_user_id_name_lower_key
  on public.inventory_items (user_id, lower(name));
