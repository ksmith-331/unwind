begin;

select extensions.plan(7);

with expected_indexes(index_name, table_name, indexed_columns) as (
  values
    ('patterns_created_by_idx', 'patterns', array['created_by']::text[]),
    ('patterns_project_type_id_idx', 'patterns', array['project_type_id']::text[]),
    ('patterns_project_subtype_id_idx', 'patterns', array['project_subtype_id']::text[]),
    ('patterns_remixed_from_pattern_id_idx', 'patterns', array['remixed_from_pattern_id']::text[]),
    (
      'patterns_publication_status_visibility_archived_at_idx',
      'patterns',
      array['publication_status', 'visibility', 'archived_at']::text[]
    ),
    ('tutorials_created_by_idx', 'tutorials', array['created_by']::text[]),
    ('tutorials_project_type_id_idx', 'tutorials', array['project_type_id']::text[]),
    ('tutorials_project_subtype_id_idx', 'tutorials', array['project_subtype_id']::text[]),
    (
      'tutorials_publication_status_visibility_archived_at_idx',
      'tutorials',
      array['publication_status', 'visibility', 'archived_at']::text[]
    ),
    ('user_patterns_user_id_status_idx', 'user_patterns', array['user_id', 'status']::text[]),
    ('user_patterns_user_id_saved_at_idx', 'user_patterns', array['user_id', 'saved_at']::text[]),
    ('user_patterns_pattern_id_idx', 'user_patterns', array['pattern_id']::text[]),
    ('user_tutorials_user_id_status_idx', 'user_tutorials', array['user_id', 'status']::text[]),
    ('user_tutorials_user_id_saved_at_idx', 'user_tutorials', array['user_id', 'saved_at']::text[]),
    ('user_tutorials_tutorial_id_idx', 'user_tutorials', array['tutorial_id']::text[]),
    ('history_items_user_started_at_idx', 'history_items', array['user_id', 'started_at']::text[]),
    ('history_items_pattern_id_idx', 'history_items', array['pattern_id']::text[]),
    ('history_items_tutorial_id_idx', 'history_items', array['tutorial_id']::text[]),
    ('reviews_pattern_created_at_idx', 'reviews', array['pattern_id', 'created_at']::text[]),
    ('reviews_tutorial_created_at_idx', 'reviews', array['tutorial_id', 'created_at']::text[]),
    ('reviews_user_id_idx', 'reviews', array['user_id']::text[]),
    ('inventory_items_user_id_idx', 'inventory_items', array['user_id']::text[])
)
select extensions.ok(
  not exists (
    select 1
    from expected_indexes as expected
    where not exists (
      select 1
      from pg_class as index_relation
      join pg_namespace as index_namespace
        on index_namespace.oid = index_relation.relnamespace
      join pg_index as index_metadata
        on index_metadata.indexrelid = index_relation.oid
      join pg_class as table_relation
        on table_relation.oid = index_metadata.indrelid
      join pg_am as access_method
        on access_method.oid = index_relation.relam
      where index_namespace.nspname = 'public'
        and index_relation.relname = expected.index_name
        and table_relation.relname = expected.table_name
        and index_metadata.indisvalid
        and index_metadata.indisready
        and not index_metadata.indisunique
        and index_metadata.indpred is null
        and access_method.amname = 'btree'
        and array(
          select pg_get_indexdef(index_metadata.indexrelid, column_number, true)
          from generate_series(1, index_metadata.indnkeyatts) as column_number
          order by column_number
        ) = expected.indexed_columns
    )
  ),
  'all documented query indexes exist with the exact key columns and order'
);

select extensions.ok(
  (
    select pg_index_column_has_property(index_metadata.indexrelid, 2, 'desc')
    from pg_class as index_relation
    join pg_index as index_metadata
      on index_metadata.indexrelid = index_relation.oid
    join pg_namespace as index_namespace
      on index_namespace.oid = index_relation.relnamespace
    where index_namespace.nspname = 'public'
      and index_relation.relname = 'history_items_user_started_at_idx'
  ),
  'History user index orders started_at descending'
);

select extensions.ok(
  (
    select pg_index_column_has_property(index_metadata.indexrelid, 2, 'desc')
    from pg_class as index_relation
    join pg_index as index_metadata
      on index_metadata.indexrelid = index_relation.oid
    join pg_namespace as index_namespace
      on index_namespace.oid = index_relation.relnamespace
    where index_namespace.nspname = 'public'
      and index_relation.relname = 'reviews_pattern_created_at_idx'
  ),
  'Pattern Review index orders created_at descending'
);

select extensions.ok(
  (
    select pg_index_column_has_property(index_metadata.indexrelid, 2, 'desc')
    from pg_class as index_relation
    join pg_index as index_metadata
      on index_metadata.indexrelid = index_relation.oid
    join pg_namespace as index_namespace
      on index_namespace.oid = index_relation.relnamespace
    where index_namespace.nspname = 'public'
      and index_relation.relname = 'reviews_tutorial_created_at_idx'
  ),
  'Tutorial Review index orders created_at descending'
);

select extensions.ok(
  exists (
    select 1
    from pg_class as index_relation
    join pg_namespace as index_namespace
      on index_namespace.oid = index_relation.relnamespace
    join pg_index as index_metadata
      on index_metadata.indexrelid = index_relation.oid
    join pg_class as table_relation
      on table_relation.oid = index_metadata.indrelid
    where index_namespace.nspname = 'public'
      and table_relation.relname = 'history_items'
      and index_relation.relname = 'history_items_one_active_pattern_per_user_idx'
      and index_metadata.indisunique
      and index_metadata.indisvalid
      and index_metadata.indisready
      and array(
        select pg_get_indexdef(index_metadata.indexrelid, column_number, true)
        from generate_series(1, index_metadata.indnkeyatts) as column_number
        order by column_number
      ) = array['user_id', 'pattern_id']::text[]
      and pg_get_expr(index_metadata.indpred, index_metadata.indrelid)
        = '((status = ''IN_PROGRESS''::history_status) AND (pattern_id IS NOT NULL))'
  )
  and exists (
    select 1
    from pg_class as index_relation
    join pg_namespace as index_namespace
      on index_namespace.oid = index_relation.relnamespace
    join pg_index as index_metadata
      on index_metadata.indexrelid = index_relation.oid
    join pg_class as table_relation
      on table_relation.oid = index_metadata.indrelid
    where index_namespace.nspname = 'public'
      and table_relation.relname = 'history_items'
      and index_relation.relname = 'history_items_one_active_tutorial_per_user_idx'
      and index_metadata.indisunique
      and index_metadata.indisvalid
      and index_metadata.indisready
      and array(
        select pg_get_indexdef(index_metadata.indexrelid, column_number, true)
        from generate_series(1, index_metadata.indnkeyatts) as column_number
        order by column_number
      ) = array['user_id', 'tutorial_id']::text[]
      and pg_get_expr(index_metadata.indpred, index_metadata.indrelid)
        = '((status = ''IN_PROGRESS''::history_status) AND (tutorial_id IS NOT NULL))'
  ),
  'History partial unique active-occurrence indexes remain unchanged'
);

select extensions.ok(
  (
    select count(*) = 1
      and bool_and(index_metadata.indisunique)
      and bool_and(index_metadata.indisvalid)
      and bool_and(constraint_metadata.conname
        = 'inventory_item_media_inventory_item_id_display_order_key')
    from pg_class as index_relation
    join pg_namespace as index_namespace
      on index_namespace.oid = index_relation.relnamespace
    join pg_index as index_metadata
      on index_metadata.indexrelid = index_relation.oid
    join pg_class as table_relation
      on table_relation.oid = index_metadata.indrelid
    left join pg_constraint as constraint_metadata
      on constraint_metadata.conindid = index_metadata.indexrelid
      and constraint_metadata.contype = 'u'
    where index_namespace.nspname = 'public'
      and table_relation.relname = 'inventory_item_media'
      and array(
        select pg_get_indexdef(index_metadata.indexrelid, column_number, true)
        from generate_series(1, index_metadata.indnkeyatts) as column_number
        order by column_number
      ) = array['inventory_item_id', 'display_order']::text[]
  ),
  'the media ordering UNIQUE constraint supplies the documented index without a duplicate'
);

with expected_constraints(constraint_name, constraint_type) as (
  values
    ('account_deletion_proofs_pkey', 'p'),
    ('account_deletion_state_pkey', 'p'),
    ('history_items_pkey', 'p'),
    ('inventory_item_media_inventory_item_id_display_order_key', 'u'),
    ('inventory_item_media_inventory_item_id_storage_path_key', 'u'),
    ('inventory_item_media_pkey', 'p'),
    ('inventory_item_vendors_pkey', 'p'),
    ('inventory_items_pkey', 'p'),
    ('patterns_pkey', 'p'),
    ('profiles_pkey', 'p'),
    ('project_subtypes_id_project_type_key', 'u'),
    ('project_subtypes_pkey', 'p'),
    ('project_subtypes_project_type_id_name_key', 'u'),
    ('project_types_name_key', 'u'),
    ('project_types_pkey', 'p'),
    ('reviews_pkey', 'p'),
    ('tutorials_pkey', 'p'),
    ('user_patterns_pkey', 'p'),
    ('user_patterns_user_id_pattern_id_key', 'u'),
    ('user_stats_pkey', 'p'),
    ('user_tutorials_pkey', 'p'),
    ('user_tutorials_user_id_tutorial_id_key', 'u'),
    ('vendors_name_key', 'u'),
    ('vendors_pkey', 'p')
)
select extensions.ok(
  (
    select count(*) = 24
      and bool_and(index_metadata.indisunique)
      and bool_and(index_metadata.indisvalid)
      and bool_and(index_metadata.indisready)
    from expected_constraints as expected
    join pg_constraint as constraint_metadata
      on constraint_metadata.conname = expected.constraint_name
      and constraint_metadata.contype = expected.constraint_type
    join pg_class as index_relation
      on index_relation.oid = constraint_metadata.conindid
    join pg_index as index_metadata
      on index_metadata.indexrelid = index_relation.oid
  )
  and not exists (
    select 1
    from pg_constraint as constraint_metadata
    join pg_class as table_relation
      on table_relation.oid = constraint_metadata.conrelid
    join pg_namespace as table_namespace
      on table_namespace.oid = table_relation.relnamespace
    where table_namespace.nspname = 'public'
      and table_relation.relkind = 'r'
      and constraint_metadata.contype in ('p', 'u')
      and not exists (
        select 1
        from expected_constraints as expected
        where expected.constraint_name = constraint_metadata.conname
          and expected.constraint_type = constraint_metadata.contype
      )
  ),
  'all existing application-table PRIMARY KEY and UNIQUE constraints remain intact'
);

select * from extensions.finish();

rollback;
