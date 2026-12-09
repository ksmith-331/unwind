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
from public, anon, authenticated;

alter table public.profiles enable row level security;
alter table public.project_types enable row level security;
alter table public.project_subtypes enable row level security;
alter table public.patterns enable row level security;
alter table public.tutorials enable row level security;
alter table public.user_patterns enable row level security;
alter table public.user_tutorials enable row level security;
alter table public.history_items enable row level security;
alter table public.reviews enable row level security;
alter table public.inventory_items enable row level security;
alter table public.vendors enable row level security;
alter table public.inventory_item_vendors enable row level security;
alter table public.inventory_item_media enable row level security;
alter table public.user_stats enable row level security;

create policy profiles_select_own
on public.profiles
for select
to authenticated
using (id = (select auth.uid()));

create policy profiles_update_own
on public.profiles
for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create view public.public_profiles
with (security_barrier = true)
as
select
  p.id,
  case
    when p.is_anonymized
      or exists (
        select 1
        from public.patterns as abandoned_pattern
        where abandoned_pattern.created_by = p.id
          and abandoned_pattern.author_abandoned_at is not null
      )
      or exists (
        select 1
        from public.tutorials as abandoned_tutorial
        where abandoned_tutorial.created_by = p.id
          and abandoned_tutorial.author_abandoned_at is not null
      )
      then 'Anonymous User'
    else p.username
  end as username,
  case
    when p.is_anonymized
      or exists (
        select 1
        from public.patterns as abandoned_pattern
        where abandoned_pattern.created_by = p.id
          and abandoned_pattern.author_abandoned_at is not null
      )
      or exists (
        select 1
        from public.tutorials as abandoned_tutorial
        where abandoned_tutorial.created_by = p.id
          and abandoned_tutorial.author_abandoned_at is not null
      )
      then null::text
    else p.avatar_path
  end as avatar_path
from public.profiles as p
where exists (
    select 1
    from public.patterns as attributed_pattern
    where attributed_pattern.created_by = p.id
      and attributed_pattern.publication_status = 'PUBLISHED'
      and attributed_pattern.visibility = 'PUBLIC'
      and attributed_pattern.archived_at is null
  )
  or exists (
    select 1
    from public.tutorials as attributed_tutorial
    where attributed_tutorial.created_by = p.id
      and attributed_tutorial.publication_status = 'PUBLISHED'
      and attributed_tutorial.visibility = 'PUBLIC'
      and attributed_tutorial.archived_at is null
  )
  or exists (
    select 1
    from public.reviews as attributed_review
    where attributed_review.user_id = p.id
      and (
        exists (
          select 1
          from public.patterns as reviewed_pattern
          where reviewed_pattern.id = attributed_review.pattern_id
            and reviewed_pattern.publication_status = 'PUBLISHED'
            and reviewed_pattern.visibility = 'PUBLIC'
            and reviewed_pattern.archived_at is null
        )
        or exists (
          select 1
          from public.tutorials as reviewed_tutorial
          where reviewed_tutorial.id = attributed_review.tutorial_id
            and reviewed_tutorial.publication_status = 'PUBLISHED'
            and reviewed_tutorial.visibility = 'PUBLIC'
            and reviewed_tutorial.archived_at is null
        )
      )
  );

revoke all privileges on table public.public_profiles
  from public, anon, authenticated;

create policy project_types_select_authenticated
on public.project_types
for select
to authenticated
using (true);

create policy project_subtypes_select_authenticated
on public.project_subtypes
for select
to authenticated
using (true);

create function public.is_eligible_remix_source(source_pattern_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $$
  select exists (
    select 1
    from public.patterns as source
    where source.id = source_pattern_id
      and source.created_by <> auth.uid()
      and source.publication_status = 'PUBLISHED'
      and source.visibility = 'PUBLIC'
      and source.archived_at is null
  );
$$;

alter function public.is_eligible_remix_source(uuid) owner to postgres;
revoke all privileges on function public.is_eligible_remix_source(uuid)
  from public, anon, authenticated;
grant execute on function public.is_eligible_remix_source(uuid) to authenticated;

create policy patterns_select_community_or_owner
on public.patterns
for select
to authenticated
using (
  (
    publication_status = 'PUBLISHED'
    and visibility = 'PUBLIC'
    and archived_at is null
  )
  or (
    created_by = (select auth.uid())
    and archived_at is null
  )
);

create policy patterns_insert_as_draft
on public.patterns
for insert
to authenticated
with check (
  created_by = (select auth.uid())
  and publication_status = 'DRAFT'
  and visibility = 'PRIVATE'
  and author_abandoned_at is null
  and archived_at is null
  and archive_reason is null
  and (
    remixed_from_pattern_id is null
    or public.is_eligible_remix_source(remixed_from_pattern_id)
  )
);

create policy patterns_update_active_owner
on public.patterns
for update
to authenticated
using (
  created_by = (select auth.uid())
  and author_abandoned_at is null
  and archived_at is null
)
with check (
  created_by = (select auth.uid())
  and author_abandoned_at is null
  and archived_at is null
);

create policy tutorials_select_community_or_owner
on public.tutorials
for select
to authenticated
using (
  (
    publication_status = 'PUBLISHED'
    and visibility = 'PUBLIC'
    and archived_at is null
  )
  or (
    created_by = (select auth.uid())
    and archived_at is null
  )
);

create policy tutorials_insert_as_draft
on public.tutorials
for insert
to authenticated
with check (
  created_by = (select auth.uid())
  and publication_status = 'DRAFT'
  and visibility = 'PRIVATE'
  and author_abandoned_at is null
  and archived_at is null
  and archive_reason is null
);

create policy tutorials_update_active_owner
on public.tutorials
for update
to authenticated
using (
  created_by = (select auth.uid())
  and author_abandoned_at is null
  and archived_at is null
)
with check (
  created_by = (select auth.uid())
  and author_abandoned_at is null
  and archived_at is null
);

create policy user_patterns_select_own
on public.user_patterns
for select
to authenticated
using (user_id = (select auth.uid()));

create policy user_tutorials_select_own
on public.user_tutorials
for select
to authenticated
using (user_id = (select auth.uid()));

create policy history_items_select_own_visible_source
on public.history_items
for select
to authenticated
using (
  user_id = (select auth.uid())
  and (
    (
      pattern_id is not null
      and exists (
        select 1
        from public.patterns as source
        where source.id = pattern_id
      )
    )
    or (
      tutorial_id is not null
      and exists (
        select 1
        from public.tutorials as source
        where source.id = tutorial_id
      )
    )
  )
);

create policy reviews_select_eligible_content
on public.reviews
for select
to authenticated
using (
  (
    pattern_id is not null
    and exists (
      select 1
      from public.patterns as reviewed_pattern
      where reviewed_pattern.id = pattern_id
        and reviewed_pattern.publication_status = 'PUBLISHED'
        and reviewed_pattern.visibility = 'PUBLIC'
        and reviewed_pattern.archived_at is null
    )
  )
  or (
    tutorial_id is not null
    and exists (
      select 1
      from public.tutorials as reviewed_tutorial
      where reviewed_tutorial.id = tutorial_id
        and reviewed_tutorial.publication_status = 'PUBLISHED'
        and reviewed_tutorial.visibility = 'PUBLIC'
        and reviewed_tutorial.archived_at is null
    )
  )
);

create policy reviews_insert_as_author
on public.reviews
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and (
    (
      pattern_id is not null
      and exists (
        select 1
        from public.patterns as reviewed_pattern
        where reviewed_pattern.id = pattern_id
          and reviewed_pattern.publication_status = 'PUBLISHED'
          and reviewed_pattern.visibility = 'PUBLIC'
          and reviewed_pattern.archived_at is null
      )
    )
    or (
      tutorial_id is not null
      and exists (
        select 1
        from public.tutorials as reviewed_tutorial
        where reviewed_tutorial.id = tutorial_id
          and reviewed_tutorial.publication_status = 'PUBLISHED'
          and reviewed_tutorial.visibility = 'PUBLIC'
          and reviewed_tutorial.archived_at is null
      )
    )
  )
);

create policy reviews_update_own_eligible
on public.reviews
for update
to authenticated
using (
  user_id = (select auth.uid())
  and (
    (
      pattern_id is not null
      and exists (
        select 1
        from public.patterns as reviewed_pattern
        where reviewed_pattern.id = pattern_id
          and reviewed_pattern.publication_status = 'PUBLISHED'
          and reviewed_pattern.visibility = 'PUBLIC'
          and reviewed_pattern.archived_at is null
      )
    )
    or (
      tutorial_id is not null
      and exists (
        select 1
        from public.tutorials as reviewed_tutorial
        where reviewed_tutorial.id = tutorial_id
          and reviewed_tutorial.publication_status = 'PUBLISHED'
          and reviewed_tutorial.visibility = 'PUBLIC'
          and reviewed_tutorial.archived_at is null
      )
    )
  )
)
with check (
  user_id = (select auth.uid())
  and (
    (
      pattern_id is not null
      and exists (
        select 1
        from public.patterns as reviewed_pattern
        where reviewed_pattern.id = pattern_id
          and reviewed_pattern.publication_status = 'PUBLISHED'
          and reviewed_pattern.visibility = 'PUBLIC'
          and reviewed_pattern.archived_at is null
      )
    )
    or (
      tutorial_id is not null
      and exists (
        select 1
        from public.tutorials as reviewed_tutorial
        where reviewed_tutorial.id = tutorial_id
          and reviewed_tutorial.publication_status = 'PUBLISHED'
          and reviewed_tutorial.visibility = 'PUBLIC'
          and reviewed_tutorial.archived_at is null
      )
    )
  )
);

create policy reviews_delete_own
on public.reviews
for delete
to authenticated
using (user_id = (select auth.uid()));

create policy inventory_items_select_own
on public.inventory_items
for select
to authenticated
using (user_id = (select auth.uid()));

create policy inventory_items_insert_own
on public.inventory_items
for insert
to authenticated
with check (user_id = (select auth.uid()));

create policy inventory_items_update_own
on public.inventory_items
for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy inventory_items_delete_own
on public.inventory_items
for delete
to authenticated
using (user_id = (select auth.uid()));

create policy vendors_select_authenticated
on public.vendors
for select
to authenticated
using (true);

create policy inventory_item_vendors_select_owned_item
on public.inventory_item_vendors
for select
to authenticated
using (
  exists (
    select 1
    from public.inventory_items as item
    where item.id = inventory_item_id
      and item.user_id = (select auth.uid())
  )
);

create policy inventory_item_vendors_insert_owned_item
on public.inventory_item_vendors
for insert
to authenticated
with check (
  exists (
    select 1
    from public.inventory_items as item
    where item.id = inventory_item_id
      and item.user_id = (select auth.uid())
  )
);

create policy inventory_item_vendors_delete_owned_item
on public.inventory_item_vendors
for delete
to authenticated
using (
  exists (
    select 1
    from public.inventory_items as item
    where item.id = inventory_item_id
      and item.user_id = (select auth.uid())
  )
);

create policy inventory_item_media_select_owned_item
on public.inventory_item_media
for select
to authenticated
using (
  exists (
    select 1
    from public.inventory_items as item
    where item.id = inventory_item_id
      and item.user_id = (select auth.uid())
  )
);

create policy inventory_item_media_insert_owned_item
on public.inventory_item_media
for insert
to authenticated
with check (
  exists (
    select 1
    from public.inventory_items as item
    where item.id = inventory_item_id
      and item.user_id = (select auth.uid())
  )
);

create policy inventory_item_media_update_owned_item
on public.inventory_item_media
for update
to authenticated
using (
  exists (
    select 1
    from public.inventory_items as item
    where item.id = inventory_item_id
      and item.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.inventory_items as item
    where item.id = inventory_item_id
      and item.user_id = (select auth.uid())
  )
);

create policy inventory_item_media_delete_owned_item
on public.inventory_item_media
for delete
to authenticated
using (
  exists (
    select 1
    from public.inventory_items as item
    where item.id = inventory_item_id
      and item.user_id = (select auth.uid())
  )
);

create policy user_stats_select_own
on public.user_stats
for select
to authenticated
using (user_id = (select auth.uid()));

grant select on table public.profiles to authenticated;
grant update (username, avatar_path) on table public.profiles to authenticated;
grant select on table public.public_profiles to authenticated;

grant select on table public.project_types, public.project_subtypes to authenticated;

grant select on table public.patterns to authenticated;
grant insert (
  project_type_id,
  project_subtype_id,
  name,
  description,
  difficulty,
  created_by,
  remixed_from_pattern_id,
  preview_media_path
) on table public.patterns to authenticated;
grant update (
  project_type_id,
  project_subtype_id,
  name,
  description,
  difficulty,
  preview_media_path
) on table public.patterns to authenticated;

grant select on table public.tutorials to authenticated;
grant insert (
  project_type_id,
  project_subtype_id,
  name,
  description,
  difficulty,
  created_by,
  preview_media_path
) on table public.tutorials to authenticated;
grant update (
  project_type_id,
  project_subtype_id,
  name,
  description,
  difficulty,
  preview_media_path
) on table public.tutorials to authenticated;

grant select on table public.user_patterns, public.user_tutorials to authenticated;
grant select on table public.history_items to authenticated;
grant select on table public.reviews to authenticated;
grant insert (user_id, pattern_id, tutorial_id, rating, review_text)
  on table public.reviews to authenticated;
grant update (rating, review_text) on table public.reviews to authenticated;
grant delete on table public.reviews to authenticated;

grant select on table public.inventory_items to authenticated;
grant insert (
  user_id,
  name,
  notes,
  brand,
  color,
  item_type,
  size,
  sku,
  quantity,
  unit
) on table public.inventory_items to authenticated;
grant update (
  name,
  notes,
  brand,
  color,
  item_type,
  size,
  sku,
  quantity,
  unit
) on table public.inventory_items to authenticated;
grant delete on table public.inventory_items to authenticated;

grant select on table public.vendors to authenticated;
grant select on table public.inventory_item_vendors to authenticated;
grant insert (inventory_item_id, vendor_id)
  on table public.inventory_item_vendors to authenticated;
grant delete on table public.inventory_item_vendors to authenticated;

grant select on table public.inventory_item_media to authenticated;
grant insert (inventory_item_id, storage_path, display_order)
  on table public.inventory_item_media to authenticated;
grant update (storage_path, display_order)
  on table public.inventory_item_media to authenticated;
grant delete on table public.inventory_item_media to authenticated;

grant select on table public.user_stats to authenticated;
