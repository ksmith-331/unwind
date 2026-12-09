-- Read-only checks for the local development seed; not part of pgTAP tests.
with checks as (
  select
    'auth identities and profiles' as check_name,
    (
      (select count(*) from auth.users
        where id = any (array[
          'd0000000-0000-4000-8000-000000000001'::uuid,
          'd0000000-0000-4000-8000-000000000002'::uuid,
          'd0000000-0000-4000-8000-000000000003'::uuid,
          'd0000000-0000-4000-8000-000000000004'::uuid,
          'd0000000-0000-4000-8000-000000000005'::uuid,
          'd0000000-0000-4000-8000-000000000006'::uuid,
          'd0000000-0000-4000-8000-000000000007'::uuid,
          'd0000000-0000-4000-8000-000000000008'::uuid
        ])) = 8
      and (select count(*) from public.profiles
        where id = any (array[
          'd0000000-0000-4000-8000-000000000001'::uuid,
          'd0000000-0000-4000-8000-000000000002'::uuid,
          'd0000000-0000-4000-8000-000000000003'::uuid,
          'd0000000-0000-4000-8000-000000000004'::uuid,
          'd0000000-0000-4000-8000-000000000005'::uuid,
          'd0000000-0000-4000-8000-000000000006'::uuid,
          'd0000000-0000-4000-8000-000000000007'::uuid,
          'd0000000-0000-4000-8000-000000000008'::uuid
        ])) = 8
      and (select count(*) from public.profiles) = 8
      and not exists (
        select 1
        from public.profiles
        where id = any (array[
          'd0000000-0000-4000-8000-000000000001'::uuid,
          'd0000000-0000-4000-8000-000000000002'::uuid,
          'd0000000-0000-4000-8000-000000000003'::uuid,
          'd0000000-0000-4000-8000-000000000004'::uuid,
          'd0000000-0000-4000-8000-000000000005'::uuid,
          'd0000000-0000-4000-8000-000000000006'::uuid,
          'd0000000-0000-4000-8000-000000000007'::uuid,
          'd0000000-0000-4000-8000-000000000008'::uuid
        ])
          and is_anonymized
      )
    ) as passed,
    'Eight stable local Auth identities and profiles; none globally anonymized.' as details
  union all
  select
    'taxonomy and subtype relationships',
    (
      (select count(*) from public.project_types
        where id = any (array[
          'd0000000-0000-4000-8000-000000000101'::uuid,
          'd0000000-0000-4000-8000-000000000102'::uuid,
          'd0000000-0000-4000-8000-000000000103'::uuid
        ])) = 3
      and (select count(*) from public.project_types) = 3
      and (select count(*) from public.project_subtypes
        where id = any (array[
          'd0000000-0000-4000-8000-000000000201'::uuid,
          'd0000000-0000-4000-8000-000000000202'::uuid,
          'd0000000-0000-4000-8000-000000000203'::uuid
        ])) = 3
      and (select count(*) from public.project_subtypes) = 3
      and not exists (
        select 1
        from public.patterns as pattern
        where pattern.id = any (array[
          'd0000000-0000-4000-8000-000000000301'::uuid,
          'd0000000-0000-4000-8000-000000000302'::uuid,
          'd0000000-0000-4000-8000-000000000303'::uuid,
          'd0000000-0000-4000-8000-000000000304'::uuid,
          'd0000000-0000-4000-8000-000000000305'::uuid
        ])
          and pattern.project_subtype_id is not null
          and not exists (
            select 1
            from public.project_subtypes as subtype
            where subtype.id = pattern.project_subtype_id
              and subtype.project_type_id = pattern.project_type_id
          )
      )
      and not exists (
        select 1
        from public.tutorials as tutorial
        where tutorial.id = any (array[
          'd0000000-0000-4000-8000-000000000401'::uuid,
          'd0000000-0000-4000-8000-000000000402'::uuid,
          'd0000000-0000-4000-8000-000000000403'::uuid,
          'd0000000-0000-4000-8000-000000000404'::uuid
        ])
          and tutorial.project_subtype_id is not null
          and not exists (
            select 1
            from public.project_subtypes as subtype
            where subtype.id = tutorial.project_subtype_id
              and subtype.project_type_id = tutorial.project_type_id
          )
      )
    ),
    'Only the small seeded taxonomy is present and subtype parents match content types.'
  union all
  select
    'Pattern fixtures',
    (select count(*) from public.patterns
      where id = any (array[
        'd0000000-0000-4000-8000-000000000301'::uuid,
        'd0000000-0000-4000-8000-000000000302'::uuid,
        'd0000000-0000-4000-8000-000000000303'::uuid,
        'd0000000-0000-4000-8000-000000000304'::uuid,
        'd0000000-0000-4000-8000-000000000305'::uuid
      ])) = 5
      and (select count(*) from public.patterns) = 5
      and (select count(*) from public.patterns
        where id = any (array[
          'd0000000-0000-4000-8000-000000000301'::uuid,
          'd0000000-0000-4000-8000-000000000302'::uuid,
          'd0000000-0000-4000-8000-000000000303'::uuid,
          'd0000000-0000-4000-8000-000000000304'::uuid,
          'd0000000-0000-4000-8000-000000000305'::uuid
        ])
        and name = any (array[
          'Hearts',
          'Chevron',
          'Stuffed Bunny',
          'Simple Poinsettia',
          'Wave Diagonal'
        ])) = 5,
    'Five meaningful mock Pattern records exist with stable IDs.'
  union all
  select
    'Tutorial fixtures',
    (select count(*) from public.tutorials
      where id = any (array[
        'd0000000-0000-4000-8000-000000000401'::uuid,
        'd0000000-0000-4000-8000-000000000402'::uuid,
        'd0000000-0000-4000-8000-000000000403'::uuid,
        'd0000000-0000-4000-8000-000000000404'::uuid
      ])) = 4
      and (select count(*) from public.tutorials) = 4
      and (select count(*) from public.tutorials
        where id = any (array[
          'd0000000-0000-4000-8000-000000000401'::uuid,
          'd0000000-0000-4000-8000-000000000402'::uuid,
          'd0000000-0000-4000-8000-000000000403'::uuid,
          'd0000000-0000-4000-8000-000000000404'::uuid
        ])
        and name = any (array[
          'Guide to Alpha Patterns',
          'Macrame Ending Tutorial',
          'Start + Ending Loops',
          'Crochet Leaf Border'
        ])) = 4,
    'Four meaningful mock Tutorial records exist with stable IDs.'
  union all
  select
    'owners and publication states',
    not exists (
      select 1
      from public.patterns as pattern
      where pattern.id = any (array[
        'd0000000-0000-4000-8000-000000000301'::uuid,
        'd0000000-0000-4000-8000-000000000302'::uuid,
        'd0000000-0000-4000-8000-000000000303'::uuid,
        'd0000000-0000-4000-8000-000000000304'::uuid,
        'd0000000-0000-4000-8000-000000000305'::uuid
      ])
        and (
          not exists (select 1 from public.profiles where id = pattern.created_by)
          or pattern.author_abandoned_at is not null
          or pattern.archived_at is not null
          or (
            pattern.id <> 'd0000000-0000-4000-8000-000000000305'
            and (
              pattern.publication_status <> 'PUBLISHED'
              or pattern.visibility <> 'PUBLIC'
            )
          )
          or (
            pattern.id = 'd0000000-0000-4000-8000-000000000305'
            and (
              pattern.publication_status <> 'DRAFT'
              or pattern.visibility <> 'PRIVATE'
              or pattern.created_by <> 'd0000000-0000-4000-8000-000000000001'
            )
          )
        )
    )
      and not exists (
        select 1
        from public.tutorials as tutorial
        where tutorial.id = any (array[
          'd0000000-0000-4000-8000-000000000401'::uuid,
          'd0000000-0000-4000-8000-000000000402'::uuid,
          'd0000000-0000-4000-8000-000000000403'::uuid,
          'd0000000-0000-4000-8000-000000000404'::uuid
        ])
          and (
            not exists (select 1 from public.profiles where id = tutorial.created_by)
            or tutorial.author_abandoned_at is not null
            or tutorial.archived_at is not null
            or tutorial.publication_status <> 'PUBLISHED'
            or tutorial.visibility <> 'PUBLIC'
          )
      ),
    'Content has valid profile owners and expected publication/visibility combinations.'
  union all
  select
    'owned published examples',
    exists (
      select 1 from public.patterns
      where id = 'd0000000-0000-4000-8000-000000000304'
        and created_by = 'd0000000-0000-4000-8000-000000000001'
        and publication_status = 'PUBLISHED'
        and visibility = 'PUBLIC'
    )
      and exists (
        select 1 from public.tutorials
        where id = 'd0000000-0000-4000-8000-000000000404'
          and created_by = 'd0000000-0000-4000-8000-000000000001'
          and publication_status = 'PUBLISHED'
          and visibility = 'PUBLIC'
      ),
    'Simple Poinsettia and Crochet Leaf Border are current-user owned and published.'
  union all
  select
    'Guide current state',
    exists (
      select 1
      from public.user_tutorials as state
      where state.user_id = 'd0000000-0000-4000-8000-000000000001'
        and state.tutorial_id = 'd0000000-0000-4000-8000-000000000401'
        and state.status = 'IN_PROGRESS'
        and state.percent_progress = 71
        and state.saved_at is not null
        and state.started_at is not null
        and state.completed_at is null
    ),
    'Guide to Alpha Patterns is IN_PROGRESS at 71% and Saved.'
  union all
  select
    'Guide active History',
    (
      select count(*) = 1
      from public.history_items as history
      where history.user_id = 'd0000000-0000-4000-8000-000000000001'
        and history.tutorial_id = 'd0000000-0000-4000-8000-000000000401'
        and history.status = 'IN_PROGRESS'
        and history.started_at = (
          select state.started_at
          from public.user_tutorials as state
          where state.user_id = history.user_id
            and state.tutorial_id = history.tutorial_id
        )
    ),
    'Guide has one active occurrence aligned with current started_at.'
  union all
  select
    'Macrame and Start Loops states',
    exists (
      select 1
      from public.user_tutorials as state
      where state.user_id = 'd0000000-0000-4000-8000-000000000001'
        and state.tutorial_id = 'd0000000-0000-4000-8000-000000000402'
        and state.status = 'NOT_STARTED'
        and state.percent_progress = 0
        and state.saved_at is not null
        and state.started_at is null
        and state.completed_at is null
    )
      and exists (
        select 1
        from public.user_tutorials as state
        where state.user_id = 'd0000000-0000-4000-8000-000000000001'
          and state.tutorial_id = 'd0000000-0000-4000-8000-000000000403'
          and state.status = 'NOT_STARTED'
          and state.percent_progress = 0
          and state.saved_at is null
          and state.started_at is null
          and state.completed_at is null
      ),
    'Macrame is Saved + Not Started; Start + Ending Loops is unsaved + Not Started.'
  union all
  select
    'state lifecycle invariants',
    not exists (
      select 1
      from public.user_patterns as state
      where state.user_id = 'd0000000-0000-4000-8000-000000000001'
        and (
          (state.status = 'NOT_STARTED'
            and (state.percent_progress <> 0 or state.started_at is not null or state.completed_at is not null))
          or (state.status = 'IN_PROGRESS'
            and (state.started_at is null or state.completed_at is not null))
          or (state.status = 'COMPLETED'
            and (state.percent_progress <> 100 or state.completed_at is null))
        )
    )
      and not exists (
        select 1
        from public.user_tutorials as state
        where state.user_id = 'd0000000-0000-4000-8000-000000000001'
          and (
            (state.status = 'NOT_STARTED'
              and (state.percent_progress <> 0 or state.started_at is not null or state.completed_at is not null))
            or (state.status = 'IN_PROGRESS'
              and (state.started_at is null or state.completed_at is not null))
            or (state.status = 'COMPLETED'
              and (state.percent_progress <> 100 or state.completed_at is null))
          )
      )
      and exists (
        select 1
        from public.patterns
        where id = 'd0000000-0000-4000-8000-000000000304'
          and created_by = 'd0000000-0000-4000-8000-000000000001'
      )
      and exists (
        select 1
        from public.tutorials
        where id = 'd0000000-0000-4000-8000-000000000404'
          and created_by = 'd0000000-0000-4000-8000-000000000001'
      ),
    'All seeded current-state rows satisfy status and timestamp invariants.'
  union all
  select
    'Completed Pattern and History',
    exists (
      select 1
      from public.user_patterns as state
      join public.history_items as history
        on history.user_id = state.user_id
        and history.pattern_id = state.pattern_id
        and history.status = 'COMPLETED'
        and history.completed_at = state.completed_at
      where state.user_id = 'd0000000-0000-4000-8000-000000000001'
        and state.pattern_id = 'd0000000-0000-4000-8000-000000000305'
        and state.status = 'COMPLETED'
        and state.percent_progress = 100
        and state.saved_at is null
    )
      and (select count(*) from public.history_items
        where user_id = 'd0000000-0000-4000-8000-000000000001'
          and pattern_id = 'd0000000-0000-4000-8000-000000000305'
          and status = 'ABANDONED') = 1,
    'Wave Diagonal keeps one completed occurrence and one prior abandoned attempt.'
  union all
  select
    'active occurrence uniqueness',
    not exists (
      select 1
      from public.history_items
      where status = 'IN_PROGRESS'
        and pattern_id is not null
      group by user_id, pattern_id
      having count(*) > 1
    )
      and not exists (
        select 1
        from public.history_items
        where status = 'IN_PROGRESS'
          and tutorial_id is not null
        group by user_id, tutorial_id
        having count(*) > 1
      )
      and not exists (
        select 1
        from public.user_patterns as state
        where state.user_id = 'd0000000-0000-4000-8000-000000000001'
          and state.status = 'IN_PROGRESS'
          and (
            (select count(*) from public.history_items as history
              where history.user_id = state.user_id
                and history.pattern_id = state.pattern_id
                and history.status = 'IN_PROGRESS') <> 1
            or not exists (
              select 1 from public.history_items as history
              where history.user_id = state.user_id
                and history.pattern_id = state.pattern_id
                and history.status = 'IN_PROGRESS'
                and history.started_at = state.started_at
            )
          )
      )
      and not exists (
        select 1
        from public.user_tutorials as state
        where state.user_id = 'd0000000-0000-4000-8000-000000000001'
          and state.status = 'IN_PROGRESS'
          and (
            (select count(*) from public.history_items as history
              where history.user_id = state.user_id
                and history.tutorial_id = state.tutorial_id
                and history.status = 'IN_PROGRESS') <> 1
            or not exists (
              select 1 from public.history_items as history
              where history.user_id = state.user_id
                and history.tutorial_id = state.tutorial_id
                and history.status = 'IN_PROGRESS'
                and history.started_at = state.started_at
            )
          )
      )
      and (select count(*) from public.history_items
        where user_id = 'd0000000-0000-4000-8000-000000000001'
          and status = 'IN_PROGRESS') = 2,
    'No user/content pair has multiple active History occurrences.'
  union all
  select
    'eligible Reviews',
    (select count(*) from public.reviews
      where id = any (array[
        'd0000000-0000-4000-8000-000000000901'::uuid,
        'd0000000-0000-4000-8000-000000000902'::uuid,
        'd0000000-0000-4000-8000-000000000903'::uuid,
        'd0000000-0000-4000-8000-000000000904'::uuid,
        'd0000000-0000-4000-8000-000000000905'::uuid
      ])) = 5
      and not exists (
        select 1
        from public.reviews as review
        where review.id = any (array[
          'd0000000-0000-4000-8000-000000000901'::uuid,
          'd0000000-0000-4000-8000-000000000902'::uuid,
          'd0000000-0000-4000-8000-000000000903'::uuid,
          'd0000000-0000-4000-8000-000000000904'::uuid,
          'd0000000-0000-4000-8000-000000000905'::uuid
        ])
          and (
            (review.pattern_id is not null and not exists (
              select 1 from public.patterns as content
              where content.id = review.pattern_id
                and content.publication_status = 'PUBLISHED'
                and content.visibility = 'PUBLIC'
                and content.archived_at is null
            ))
            or (review.tutorial_id is not null and not exists (
              select 1 from public.tutorials as content
              where content.id = review.tutorial_id
                and content.publication_status = 'PUBLISHED'
                and content.visibility = 'PUBLIC'
                and content.archived_at is null
            ))
          )
      )
      and exists (
        select 1 from public.reviews
        where id = 'd0000000-0000-4000-8000-000000000902'
          and rating = 4.5
          and review_text is null
      )
      and exists (
        select 1 from public.reviews
        where id = 'd0000000-0000-4000-8000-000000000903'
          and rating = 4.5
          and review_text is not null
      ),
    'All seeded Reviews are eligible; fractional ratings and nullable/populated text are present.'
  union all
  select
    'multiple Reviews per author/content',
    (select count(*) >= 2
      from public.reviews
      where user_id = 'd0000000-0000-4000-8000-000000000008'
        and tutorial_id = 'd0000000-0000-4000-8000-000000000401'),
    'The same reviewer has multiple Review rows for Guide to Alpha Patterns.'
  union all
  select
    'Inventory ownership and vendor links',
    exists (
      select 1
      from public.inventory_items as item
      where item.id = 'd0000000-0000-4000-8000-000000000601'
        and item.user_id = 'd0000000-0000-4000-8000-000000000001'
        and item.name = 'Terracotta Floss - DMC 922'
        and item.quantity is null
    )
      and (select count(*) = 4
        from public.inventory_item_vendors as association
        join public.vendors as vendor on vendor.id = association.vendor_id
        where association.inventory_item_id = 'd0000000-0000-4000-8000-000000000601')
      and not exists (
        select 1
        from public.inventory_item_vendors as association
        left join public.vendors as vendor on vendor.id = association.vendor_id
        where association.inventory_item_id = 'd0000000-0000-4000-8000-000000000601'
          and vendor.id is null
      ),
    'The floss item belongs to the current user and all four vendor links resolve.'
  union all
  select
    'streak-only User Stats',
    exists (
      select 1
      from public.user_stats
      where user_id = 'd0000000-0000-4000-8000-000000000001'
        and daily_streak = 15
        and longest_streak = 30
        and last_activity_date is null
    )
      and not exists (
        select 1
        from information_schema.columns
        where table_schema = 'public'
          and table_name = 'user_stats'
          and column_name in (
            'projects_completed',
            'patterns_created',
            'tutorials_created',
            'tutorials_completed',
            'reviews_created',
            'project_types_made',
            'materials_logged'
          )
      ),
    'Only streak fields are seeded; derived totals are not persisted.'
  union all
  select
    'no fabricated Storage paths',
    not exists (
      select 1 from public.patterns
      where id = any (array[
        'd0000000-0000-4000-8000-000000000301'::uuid,
        'd0000000-0000-4000-8000-000000000302'::uuid,
        'd0000000-0000-4000-8000-000000000303'::uuid,
        'd0000000-0000-4000-8000-000000000304'::uuid,
        'd0000000-0000-4000-8000-000000000305'::uuid
      ])
        and preview_media_path is not null
    )
      and not exists (
        select 1 from public.tutorials
        where id = any (array[
          'd0000000-0000-4000-8000-000000000401'::uuid,
          'd0000000-0000-4000-8000-000000000402'::uuid,
          'd0000000-0000-4000-8000-000000000403'::uuid,
          'd0000000-0000-4000-8000-000000000404'::uuid
        ])
          and preview_media_path is not null
      )
      and not exists (
        select 1 from public.inventory_item_media
        where inventory_item_id = 'd0000000-0000-4000-8000-000000000601'
      )
      and not exists (
        select 1 from public.profiles
        where id = any (array[
          'd0000000-0000-4000-8000-000000000001'::uuid,
          'd0000000-0000-4000-8000-000000000002'::uuid,
          'd0000000-0000-4000-8000-000000000003'::uuid,
          'd0000000-0000-4000-8000-000000000004'::uuid,
          'd0000000-0000-4000-8000-000000000005'::uuid,
          'd0000000-0000-4000-8000-000000000006'::uuid,
          'd0000000-0000-4000-8000-000000000007'::uuid,
          'd0000000-0000-4000-8000-000000000008'::uuid
        ])
          and avatar_path is not null
      ),
    'Pattern, Tutorial, Inventory, and avatar Storage paths are not fabricated.'
  union all
  select
    'RLS enabled on all application tables',
    (select count(*) = 14
      from pg_catalog.pg_class as relation
      join pg_catalog.pg_namespace as schema on schema.oid = relation.relnamespace
      where schema.nspname = 'public'
        and relation.relkind = 'r'
        and relation.relname = any (array[
          'profiles',
          'project_types',
          'project_subtypes',
          'patterns',
          'tutorials',
          'user_patterns',
          'user_tutorials',
          'history_items',
          'reviews',
          'inventory_items',
          'vendors',
          'inventory_item_vendors',
          'inventory_item_media',
          'user_stats'
        ])
        and relation.relrowsecurity),
    'Row-level security remains enabled for all 14 application tables.'
  union all
  select
    'RLS policies and client grants',
    (
      select coalesce(array_agg(policy.policyname::text order by policy.policyname), array[]::text[])
        = array[
          'history_items_select_own_visible_source',
          'inventory_item_media_delete_owned_item',
          'inventory_item_media_insert_owned_item',
          'inventory_item_media_select_owned_item',
          'inventory_item_media_update_owned_item',
          'inventory_item_vendors_delete_owned_item',
          'inventory_item_vendors_insert_owned_item',
          'inventory_item_vendors_select_owned_item',
          'inventory_items_delete_own',
          'inventory_items_insert_own',
          'inventory_items_select_own',
          'inventory_items_update_own',
          'patterns_insert_as_draft',
          'patterns_select_community_or_owner',
          'patterns_update_active_owner',
          'profiles_select_own',
          'profiles_update_own',
          'project_subtypes_select_authenticated',
          'project_types_select_authenticated',
          'reviews_delete_own',
          'reviews_insert_as_author',
          'reviews_select_eligible_content',
          'reviews_update_own_eligible',
          'tutorials_insert_as_draft',
          'tutorials_select_community_or_owner',
          'tutorials_update_active_owner',
          'user_patterns_select_own',
          'user_stats_select_own',
          'user_tutorials_select_own',
          'vendors_select_authenticated'
        ]::text[]
      from pg_catalog.pg_policies as policy
      where policy.schemaname = 'public'
    )
      and not has_table_privilege('anon', 'public.patterns', 'SELECT')
      and not has_table_privilege('anon', 'public.tutorials', 'SELECT')
      and not has_table_privilege('anon', 'public.inventory_items', 'SELECT')
      and not has_table_privilege('authenticated', 'public.user_patterns', 'INSERT')
      and not has_table_privilege('authenticated', 'public.user_patterns', 'UPDATE')
      and not has_table_privilege('authenticated', 'public.user_patterns', 'DELETE')
      and not has_table_privilege('authenticated', 'public.user_tutorials', 'INSERT')
      and not has_table_privilege('authenticated', 'public.user_tutorials', 'UPDATE')
      and not has_table_privilege('authenticated', 'public.user_tutorials', 'DELETE')
      and not has_table_privilege('authenticated', 'public.history_items', 'INSERT')
      and not has_table_privilege('authenticated', 'public.history_items', 'UPDATE')
      and not has_table_privilege('authenticated', 'public.history_items', 'DELETE')
      and not has_table_privilege('authenticated', 'public.user_stats', 'INSERT')
      and not has_table_privilege('authenticated', 'public.user_stats', 'UPDATE')
      and not has_table_privilege('authenticated', 'public.user_stats', 'DELETE'),
    'Policy names match the committed RLS slice and ordinary writes remain restricted.'
)
select check_name, passed, details
from checks
order by check_name;
