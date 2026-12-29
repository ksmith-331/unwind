begin;

select extensions.plan(33);

select extensions.ok(
  to_regclass('public.reviews') is not null,
  'reviews table exists'
);

select extensions.is(
  (
    select jsonb_agg(
      jsonb_build_object(
        'name', column_name,
        'type', data_type,
        'nullable', is_nullable,
        'default', column_default
      )
      order by ordinal_position
    )
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'reviews'
  ),
  jsonb_build_array(
    jsonb_build_object(
      'name', 'id',
      'type', 'uuid',
      'nullable', 'NO',
      'default', 'gen_random_uuid()'
    ),
    jsonb_build_object(
      'name', 'user_id',
      'type', 'uuid',
      'nullable', 'NO',
      'default', null
    ),
    jsonb_build_object(
      'name', 'pattern_id',
      'type', 'uuid',
      'nullable', 'YES',
      'default', null
    ),
    jsonb_build_object(
      'name', 'tutorial_id',
      'type', 'uuid',
      'nullable', 'YES',
      'default', null
    ),
    jsonb_build_object(
      'name', 'rating',
      'type', 'numeric',
      'nullable', 'NO',
      'default', null
    ),
    jsonb_build_object(
      'name', 'review_text',
      'type', 'text',
      'nullable', 'YES',
      'default', null
    ),
    jsonb_build_object(
      'name', 'created_at',
      'type', 'timestamp with time zone',
      'nullable', 'NO',
      'default', 'now()'
    ),
    jsonb_build_object(
      'name', 'updated_at',
      'type', 'timestamp with time zone',
      'nullable', 'NO',
      'default', 'now()'
    ),
    jsonb_build_object(
      'name', 'image_path',
      'type', 'text',
      'nullable', 'YES',
      'default', null
    )
  ),
  'reviews columns have the expected types and nullability'
);

select extensions.ok(
  exists (
    select 1
    from pg_constraint as c
    where c.conrelid = 'public.reviews'::regclass
      and c.contype = 'p'
      and c.conkey = array[
        (
          select a.attnum
          from pg_attribute as a
          where a.attrelid = 'public.reviews'::regclass
            and a.attname = 'id'
        )
      ]::smallint[]
  ),
  'id is the reviews primary key'
);

select extensions.ok(
  exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'reviews'
      and column_name = 'rating'
      and data_type = 'numeric'
      and numeric_precision = 2
      and numeric_scale = 1
  ),
  'rating uses numeric(2,1)'
);

insert into auth.users (id, aud, role, email)
values
  (
    '00000000-0000-0000-0000-000000002001',
    'authenticated',
    'authenticated',
    'reviews-test-creator@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-000000002002',
    'authenticated',
    'authenticated',
    'reviews-test-author@example.invalid'
  ),
  (
    '00000000-0000-0000-0000-000000002003',
    'authenticated',
    'authenticated',
    'reviews-test-second-author@example.invalid'
  );

insert into public.profiles (id, username)
values
  ('00000000-0000-0000-0000-000000002001', 'reviews-test-creator'),
  ('00000000-0000-0000-0000-000000002002', 'reviews-test-author'),
  ('00000000-0000-0000-0000-000000002003', 'reviews-test-second-author');

insert into public.project_types (id, name)
values ('00000000-0000-0000-0000-000000002101', 'reviews-test-type');

insert into public.patterns (id, project_type_id, name, created_by)
values
  (
    '00000000-0000-0000-0000-000000002201',
    '00000000-0000-0000-0000-000000002101',
    'reviews-test-pattern-a',
    '00000000-0000-0000-0000-000000002001'
  ),
  (
    '00000000-0000-0000-0000-000000002202',
    '00000000-0000-0000-0000-000000002101',
    'reviews-test-pattern-b',
    '00000000-0000-0000-0000-000000002001'
  );

insert into public.tutorials (id, project_type_id, name, created_by)
values
  (
    '00000000-0000-0000-0000-000000002301',
    '00000000-0000-0000-0000-000000002101',
    'reviews-test-tutorial-a',
    '00000000-0000-0000-0000-000000002001'
  ),
  (
    '00000000-0000-0000-0000-000000002302',
    '00000000-0000-0000-0000-000000002101',
    'reviews-test-tutorial-b',
    '00000000-0000-0000-0000-000000002001'
  );

insert into public.reviews (user_id, pattern_id, rating, review_text)
values (
  '00000000-0000-0000-0000-000000002002',
  '00000000-0000-0000-0000-000000002201',
  4.5,
  null
);

insert into public.reviews (user_id, tutorial_id, rating, review_text)
values (
  '00000000-0000-0000-0000-000000002002',
  '00000000-0000-0000-0000-000000002301',
  3.0,
  'reviews-test-tutorial-review'
);

select extensions.is(
  (
    select count(*)::integer
    from pg_constraint as c
    where c.conrelid = 'public.reviews'::regclass
      and c.contype = 'f'
      and c.confdeltype = 'r'
      and (
        (c.conname = 'reviews_user_id_fkey' and c.confrelid = 'public.profiles'::regclass)
        or (c.conname = 'reviews_pattern_id_fkey' and c.confrelid = 'public.patterns'::regclass)
        or (c.conname = 'reviews_tutorial_id_fkey' and c.confrelid = 'public.tutorials'::regclass)
      )
  ),
  3,
  'review profile and content foreign keys use ON DELETE RESTRICT'
);

select extensions.ok(
  (
    select id is not null
    from public.reviews
    where user_id = '00000000-0000-0000-0000-000000002002'
      and pattern_id = '00000000-0000-0000-0000-000000002201'
  ),
  'review UUID default works'
);

select extensions.ok(
  (
    select created_at = transaction_timestamp()
      and updated_at = transaction_timestamp()
    from public.reviews
    where user_id = '00000000-0000-0000-0000-000000002002'
      and pattern_id = '00000000-0000-0000-0000-000000002201'
  ),
  'created_at and updated_at default to now()'
);

select extensions.ok(
  (
    select review_text is null and image_path is null
    from public.reviews
    where pattern_id = '00000000-0000-0000-0000-000000002201'
  ),
  'review_text and image_path accept NULL'
);

insert into public.reviews (id, user_id, pattern_id, rating, image_path)
values (
  '00000000-0000-0000-0000-000000002601',
  '00000000-0000-0000-0000-000000002002',
  '00000000-0000-0000-0000-000000002202',
  4.0,
  '00000000-0000-0000-0000-000000002002/00000000-0000-0000-0000-000000002601/review-photo.webp'
);

select extensions.ok(
  exists (
    select 1
    from public.reviews
    where id = '00000000-0000-0000-0000-000000002601'
      and image_path = '00000000-0000-0000-0000-000000002002/00000000-0000-0000-0000-000000002601/review-photo.webp'
  ),
  'image_path accepts the canonical owner/review path'
);

select extensions.throws_ok(
  $query$
    insert into public.reviews (id, user_id, pattern_id, rating, image_path)
    values (
      '00000000-0000-0000-0000-000000002602',
      '00000000-0000-0000-0000-000000002002',
      '00000000-0000-0000-0000-000000002202',
      4.0,
      '00000000-0000-0000-0000-000000002003/00000000-0000-0000-0000-000000002602/review-photo.webp'
    )
  $query$,
  '23514',
  'new row for relation "reviews" violates check constraint "reviews_image_path_format_check"',
  'image_path must use the review author as the first path segment'
);

select extensions.throws_ok(
  $query$
    insert into public.reviews (id, user_id, pattern_id, rating, image_path)
    values (
      '00000000-0000-0000-0000-000000002603',
      '00000000-0000-0000-0000-000000002002',
      '00000000-0000-0000-0000-000000002202',
      4.0,
      '00000000-0000-0000-0000-000000002002/00000000-0000-0000-0000-000000002699/review-photo.webp'
    )
  $query$,
  '23514',
  'new row for relation "reviews" violates check constraint "reviews_image_path_format_check"',
  'image_path must use the review id as the second path segment'
);

select extensions.throws_ok(
  $query$
    insert into public.reviews (id, user_id, pattern_id, rating, image_path)
    values (
      '00000000-0000-0000-0000-000000002604',
      '00000000-0000-0000-0000-000000002002',
      '00000000-0000-0000-0000-000000002202',
      4.0,
      '00000000-0000-0000-0000-000000002002/00000000-0000-0000-0000-000000002604/review-photo.gif'
    )
  $query$,
  '23514',
  'new row for relation "reviews" violates check constraint "reviews_image_path_format_check"',
  'image_path extension is limited to jpg, jpeg, png, and webp'
);

update public.reviews
set updated_at = '2000-01-01 00:00:00+00'
where pattern_id = '00000000-0000-0000-0000-000000002201';

update public.reviews
set review_text = 'updated by trigger test'
where pattern_id = '00000000-0000-0000-0000-000000002201';

select extensions.ok(
  (
    select updated_at > '2000-01-01 00:00:00+00'
      and updated_at = transaction_timestamp()
    from public.reviews
    where pattern_id = '00000000-0000-0000-0000-000000002201'
  ),
  'review updates advance updated_at through the shared trigger'
);

select extensions.ok(
  exists (
    select 1
    from public.reviews
    where user_id = '00000000-0000-0000-0000-000000002002'
      and pattern_id = '00000000-0000-0000-0000-000000002201'
      and tutorial_id is null
  ),
  'Pattern-only Review succeeds'
);

select extensions.ok(
  exists (
    select 1
    from public.reviews
    where user_id = '00000000-0000-0000-0000-000000002002'
      and tutorial_id = '00000000-0000-0000-0000-000000002301'
      and pattern_id is null
  ),
  'Tutorial-only Review succeeds'
);

select extensions.throws_ok(
  $query$
    insert into public.reviews (user_id, pattern_id, tutorial_id, rating)
    values (
      '00000000-0000-0000-0000-000000002002',
      '00000000-0000-0000-0000-000000002201',
      '00000000-0000-0000-0000-000000002301',
      4.0
    )
  $query$,
  '23514',
  'new row for relation "reviews" violates check constraint "reviews_exactly_one_content_check"',
  'a Review cannot reference both a Pattern and Tutorial'
);

select extensions.throws_ok(
  $query$
    insert into public.reviews (user_id, rating)
    values ('00000000-0000-0000-0000-000000002002', 4.0)
  $query$,
  '23514',
  'new row for relation "reviews" violates check constraint "reviews_exactly_one_content_check"',
  'a Review must reference a Pattern or Tutorial'
);

select extensions.throws_ok(
  $query$
    insert into public.reviews (user_id, pattern_id, rating)
    values (
      '00000000-0000-0000-0000-000000002099',
      '00000000-0000-0000-0000-000000002202',
      4.0
    )
  $query$,
  '23503',
  'insert or update on table "reviews" violates foreign key constraint "reviews_user_id_fkey"',
  'Reviews reject an unknown profile'
);

select extensions.throws_ok(
  $query$
    insert into public.reviews (user_id, pattern_id, rating)
    values (
      '00000000-0000-0000-0000-000000002002',
      '00000000-0000-0000-0000-000000002299',
      4.0
    )
  $query$,
  '23503',
  'insert or update on table "reviews" violates foreign key constraint "reviews_pattern_id_fkey"',
  'Reviews reject an unknown Pattern'
);

select extensions.throws_ok(
  $query$
    insert into public.reviews (user_id, tutorial_id, rating)
    values (
      '00000000-0000-0000-0000-000000002002',
      '00000000-0000-0000-0000-000000002399',
      4.0
    )
  $query$,
  '23503',
  'insert or update on table "reviews" violates foreign key constraint "reviews_tutorial_id_fkey"',
  'Reviews reject an unknown Tutorial'
);

select extensions.throws_ok(
  $query$
    delete from public.profiles
    where id = '00000000-0000-0000-0000-000000002002'
  $query$,
  '23503',
  'update or delete on table "profiles" violates foreign key constraint "reviews_user_id_fkey" on table "reviews"',
  'a profile referenced by a Review cannot be deleted'
);

select extensions.throws_ok(
  $query$
    delete from public.patterns
    where id = '00000000-0000-0000-0000-000000002201'
  $query$,
  '23503',
  'update or delete on table "patterns" violates foreign key constraint "reviews_pattern_id_fkey" on table "reviews"',
  'a Pattern referenced by a Review cannot be deleted'
);

select extensions.throws_ok(
  $query$
    delete from public.tutorials
    where id = '00000000-0000-0000-0000-000000002301'
  $query$,
  '23503',
  'update or delete on table "tutorials" violates foreign key constraint "reviews_tutorial_id_fkey" on table "reviews"',
  'a Tutorial referenced by a Review cannot be deleted'
);

insert into public.reviews (user_id, pattern_id, rating)
values
  (
    '00000000-0000-0000-0000-000000002002',
    '00000000-0000-0000-0000-000000002202',
    1.0
  ),
  (
    '00000000-0000-0000-0000-000000002002',
    '00000000-0000-0000-0000-000000002202',
    5.0
  ),
  (
    '00000000-0000-0000-0000-000000002002',
    '00000000-0000-0000-0000-000000002202',
    3.5
  ),
  (
    '00000000-0000-0000-0000-000000002002',
    '00000000-0000-0000-0000-000000002202',
    4.5
  );

select extensions.ok(
  (
    select count(*) = 4
      and min(rating) = 1.0
      and max(rating) = 5.0
      and bool_or(rating = 3.5)
      and bool_or(rating = 4.5)
    from public.reviews
    where pattern_id = '00000000-0000-0000-0000-000000002202'
      and id <> '00000000-0000-0000-0000-000000002601'
  ),
  'ratings 1, 5, and valid fractional ratings are accepted'
);

select extensions.throws_ok(
  $query$
    insert into public.reviews (user_id, pattern_id, rating)
    values (
      '00000000-0000-0000-0000-000000002002',
      '00000000-0000-0000-0000-000000002202',
      0.9
    )
  $query$,
  '23514',
  'new row for relation "reviews" violates check constraint "reviews_rating_check"',
  'rating below 1 is rejected'
);

select extensions.throws_ok(
  $query$
    insert into public.reviews (user_id, pattern_id, rating)
    values (
      '00000000-0000-0000-0000-000000002002',
      '00000000-0000-0000-0000-000000002202',
      5.1
    )
  $query$,
  '23514',
  'new row for relation "reviews" violates check constraint "reviews_rating_check"',
  'rating above 5 is rejected'
);

insert into public.reviews (user_id, pattern_id, rating)
values (
  '00000000-0000-0000-0000-000000002002',
  '00000000-0000-0000-0000-000000002201',
  4.0
);

select extensions.is(
  (
    select count(*)::integer
    from public.reviews
    where user_id = '00000000-0000-0000-0000-000000002002'
      and pattern_id = '00000000-0000-0000-0000-000000002201'
  ),
  2,
  'one user may create multiple Reviews for the same Pattern'
);

insert into public.reviews (user_id, tutorial_id, rating)
values (
  '00000000-0000-0000-0000-000000002002',
  '00000000-0000-0000-0000-000000002301',
  4.0
);

select extensions.is(
  (
    select count(*)::integer
    from public.reviews
    where user_id = '00000000-0000-0000-0000-000000002002'
      and tutorial_id = '00000000-0000-0000-0000-000000002301'
  ),
  2,
  'one user may create multiple Reviews for the same Tutorial'
);

insert into public.reviews (user_id, pattern_id, rating)
values (
  '00000000-0000-0000-0000-000000002003',
  '00000000-0000-0000-0000-000000002201',
  4.0
);

insert into public.reviews (user_id, tutorial_id, rating)
values (
  '00000000-0000-0000-0000-000000002003',
  '00000000-0000-0000-0000-000000002301',
  4.0
);

select extensions.is(
  (
    select count(*)::integer
    from public.reviews
    where user_id = '00000000-0000-0000-0000-000000002003'
      and (pattern_id = '00000000-0000-0000-0000-000000002201'
        or tutorial_id = '00000000-0000-0000-0000-000000002301')
  ),
  2,
  'different users may review the same Pattern and Tutorial'
);

select extensions.is(
  (
    select count(*)::integer
    from pg_constraint
    where conrelid = 'public.reviews'::regclass
      and contype = 'u'
  ),
  0,
  'reviews has no user/content uniqueness constraint'
);

select extensions.ok(
  exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'reviews'
      and column_name = 'image_path'
  )
  and to_regclass('public.review_media') is null,
  'review image persistence uses reviews.image_path and no review_media table'
);

update public.patterns
set archived_at = now()
where id = '00000000-0000-0000-0000-000000002201';

select extensions.ok(
  exists (
    select 1
    from public.reviews as r
    join public.patterns as p on p.id = r.pattern_id
    where p.id = '00000000-0000-0000-0000-000000002201'
      and p.archived_at is not null
      and r.pattern_id = p.id
  ),
  'Review references remain valid when the Pattern is archived'
);

update public.tutorials
set archived_at = now()
where id = '00000000-0000-0000-0000-000000002301';

select extensions.ok(
  exists (
    select 1
    from public.reviews as r
    join public.tutorials as t on t.id = r.tutorial_id
    where t.id = '00000000-0000-0000-0000-000000002301'
      and t.archived_at is not null
      and r.tutorial_id = t.id
  ),
  'Review references remain valid when the Tutorial is archived'
);

select * from extensions.finish();

rollback;
