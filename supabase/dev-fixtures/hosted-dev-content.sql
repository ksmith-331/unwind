-- DEVELOPMENT ONLY. Do NOT run against production.
--
-- Canonical hosted-development Patterns and Tutorials for UnWind-Dev.
-- This is NOT a migration and NOT part of supabase/seed.sql (which is the
-- local-only fixture and creates synthetic Auth users). It is run manually in
-- the Supabase SQL editor (or psql) after the creator UUID is supplied below.
--
-- What it does:
--   * requires an EXISTING public.profiles row for the creator UUID;
--   * inserts missing project types/subtypes and canonical content with
--     deterministic IDs (prefix e0000000-...), safe to re-run (existing rows
--     are left unchanged);
--   * marks two published fixtures as author-abandoned so "Anonymous User"
--     rendering can be tested; they retain the real creator UUID internally.
-- What it does NOT do:
--   * create auth.users or profiles;
--   * seed user_patterns, user_tutorials, history_items, or reviews
--     (create those by signing in as a real user and using the RPCs);
--   * touch Storage (preview_media_path stays NULL; the app uses bundled
--     image fallbacks).
--
-- HOW TO RUN: replace the creator UUID below (User A's profile/Auth user id,
-- shown in Supabase Dashboard > Authentication > Users) and run the whole file.

do $fixture$
declare
  -- >>> REPLACE with the creator (User A) profile UUID before running. <<<
  creator_text constant text := 'REPLACE-WITH-CREATOR-PROFILE-UUID';

  creator_id uuid;
  item record;
  type_id uuid;
  subtype_id uuid;
begin
  if creator_text !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception 'Set creator_text to the creator profile UUID before running this fixture.';
  end if;
  creator_id := creator_text::uuid;

  if not exists (select 1 from public.profiles where id = creator_id) then
    raise exception 'No public.profiles row exists for %; complete profile setup for that user first.', creator_id;
  end if;

  -- Taxonomy (names are unique; existing rows are reused).
  insert into public.project_types (id, name)
  values
    ('e0000000-0000-4000-8000-000000000101', 'Friendship Bracelet'),
    ('e0000000-0000-4000-8000-000000000102', 'Crochet'),
    ('e0000000-0000-4000-8000-000000000103', 'Macrame')
  on conflict do nothing;

  insert into public.project_subtypes (id, project_type_id, name)
  select v.id::uuid, pt.id, v.name
  from (
    values
      ('e0000000-0000-4000-8000-000000000201', 'Friendship Bracelet', 'Regular Friendship Bracelet'),
      ('e0000000-0000-4000-8000-000000000202', 'Friendship Bracelet', 'Alpha Friendship Bracelet'),
      ('e0000000-0000-4000-8000-000000000203', 'Crochet', 'Amigurumi')
  ) as v(id, type_name, name)
  join public.project_types as pt on pt.name = v.type_name
  on conflict do nothing;

  -- Patterns: (id suffix, name, description, difficulty 1-3 or NULL,
  --            project type, subtype, abandoned)
  for item in
    select *
    from (
      values
        ('301', 'Simple Poinsettia', 'Keywords: flowers, alpha, tricolor, Christmas. Happy Holidays!', 3, 'Friendship Bracelet', 'Alpha Friendship Bracelet', false),
        ('302', 'Hearts', 'Make a row of colorful hearts with this beginner-friendly friendship bracelet pattern. Adjust the colors to create a bracelet that feels like your own.', 3, 'Friendship Bracelet', 'Regular Friendship Bracelet', false),
        ('303', 'Chevron', 'A simple friendship bracelet pattern for beginners. Practice clean chevrons and color changes.', 2, 'Friendship Bracelet', 'Regular Friendship Bracelet', false),
        ('304', 'Stuffed Bunny', 'Crochet a soft little bunny with shaped ears and simple finishing details.', 3, 'Crochet', 'Amigurumi', false),
        ('305', 'Meadow Mosaic', null, null, 'Friendship Bracelet', null, false),
        ('306', 'Twisted Cord', null, null, 'Macrame', null, false),
        ('307', 'Patchwork', null, null, 'Crochet', null, true),
        ('308', 'Killer Whale', null, null, 'Crochet', 'Amigurumi', false)
    ) as v(suffix, name, description, difficulty, type_name, subtype_name, abandoned)
  loop
    select id into type_id from public.project_types where name = item.type_name;
    select s.id into subtype_id
    from public.project_subtypes as s
    where s.project_type_id = type_id and s.name = item.subtype_name;

    insert into public.patterns (
      id, project_type_id, project_subtype_id, name, description, difficulty,
      created_by, publication_status, visibility, author_abandoned_at
    )
    values (
      ('e0000000-0000-4000-8000-000000000' || item.suffix)::uuid,
      type_id, subtype_id, item.name, item.description, item.difficulty::smallint,
      creator_id, 'PUBLISHED', 'PUBLIC',
      case when item.abandoned then now() end
    )
    on conflict (id) do nothing;
  end loop;

  -- Tutorials: same column order as Patterns.
  for item in
    select *
    from (
      values
        ('401', 'Guide to Alpha Patterns', 'Looking to up your friendship bracelet skills? Look no further! Alpha patterns bring a whole new level of creativity to every design.', 2, 'Friendship Bracelet', 'Alpha Friendship Bracelet', false),
        ('402', 'Crochet Leaf Border', 'Add a delicate leaf border to your crochet project with this step-by-step tutorial.', 2, 'Crochet', null, false),
        ('403', 'Start + Ending Loops', 'Learn to create neat starting and ending loops for a polished bracelet finish.', 2, 'Friendship Bracelet', 'Regular Friendship Bracelet', false),
        ('404', 'Macrame Ending Tutorial', 'This tutorial offers a unique way to complete your alpha patterns using macrame.', 3, 'Macrame', null, false),
        ('405', 'Double Diamond', null, null, 'Friendship Bracelet', null, false),
        ('406', 'Woodland Friends', null, null, 'Crochet', 'Amigurumi', false),
        ('407', 'Sunrise Chain', null, null, 'Crochet', null, true)
    ) as v(suffix, name, description, difficulty, type_name, subtype_name, abandoned)
  loop
    select id into type_id from public.project_types where name = item.type_name;
    select s.id into subtype_id
    from public.project_subtypes as s
    where s.project_type_id = type_id and s.name = item.subtype_name;

    insert into public.tutorials (
      id, project_type_id, project_subtype_id, name, description, difficulty,
      created_by, publication_status, visibility, author_abandoned_at
    )
    values (
      ('e0000000-0000-4000-8000-000000000' || item.suffix)::uuid,
      type_id, subtype_id, item.name, item.description, item.difficulty::smallint,
      creator_id, 'PUBLISHED', 'PUBLIC',
      case when item.abandoned then now() end
    )
    on conflict (id) do nothing;
  end loop;
end
$fixture$;
