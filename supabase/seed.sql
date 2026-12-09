-- Local-only FK identities. These synthetic Auth rows have no passwords or
-- sign-in credentials; only the minimal fields used by existing local tests.
insert into auth.users (id, aud, role, email)
values
  ('d0000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'unwind-dev-current@example.invalid'),
  ('d0000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'unwind-dev-hearts@example.invalid'),
  ('d0000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'unwind-dev-chevron@example.invalid'),
  ('d0000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'unwind-dev-bunny@example.invalid'),
  ('d0000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'unwind-dev-alpha-guide@example.invalid'),
  ('d0000000-0000-4000-8000-000000000006', 'authenticated', 'authenticated', 'unwind-dev-macrame@example.invalid'),
  ('d0000000-0000-4000-8000-000000000007', 'authenticated', 'authenticated', 'unwind-dev-start-loops@example.invalid'),
  ('d0000000-0000-4000-8000-000000000008', 'authenticated', 'authenticated', 'unwind-dev-reviewer@example.invalid')
on conflict (id) do nothing;

insert into public.profiles (
  id,
  username,
  avatar_path,
  is_anonymized,
  created_at,
  updated_at
)
values
  ('d0000000-0000-4000-8000-000000000001', 'loopandpurl_dev', null, false, '2026-11-01 00:00:00+00', '2026-11-01 00:00:00+00'),
  ('d0000000-0000-4000-8000-000000000002', 'luna_forest_dev', null, false, '2026-11-01 00:00:00+00', '2026-11-01 00:00:00+00'),
  ('d0000000-0000-4000-8000-000000000003', 'clothes33_dev', null, false, '2026-11-01 00:00:00+00', '2026-11-01 00:00:00+00'),
  ('d0000000-0000-4000-8000-000000000004', 'loopedbylena_dev', null, false, '2026-11-01 00:00:00+00', '2026-11-01 00:00:00+00'),
  ('d0000000-0000-4000-8000-000000000005', 'sweet_aelynn_dev', null, false, '2026-11-01 00:00:00+00', '2026-11-01 00:00:00+00'),
  ('d0000000-0000-4000-8000-000000000006', 'shadow2020_dev', null, false, '2026-11-01 00:00:00+00', '2026-11-01 00:00:00+00'),
  ('d0000000-0000-4000-8000-000000000007', 'woven_willow_dev', null, false, '2026-11-01 00:00:00+00', '2026-11-01 00:00:00+00'),
  ('d0000000-0000-4000-8000-000000000008', 'stitching_sam_dev', null, false, '2026-11-01 00:00:00+00', '2026-11-01 00:00:00+00')
on conflict (id) do nothing;

insert into public.project_types (id, name, created_at)
values
  ('d0000000-0000-4000-8000-000000000101', 'Friendship Bracelet', '2026-11-01 00:00:00+00'),
  ('d0000000-0000-4000-8000-000000000102', 'Crochet', '2026-11-01 00:00:00+00'),
  ('d0000000-0000-4000-8000-000000000103', 'Macrame', '2026-11-01 00:00:00+00')
on conflict (id) do nothing;

insert into public.project_subtypes (id, project_type_id, name, created_at)
values
  ('d0000000-0000-4000-8000-000000000201', 'd0000000-0000-4000-8000-000000000101', 'Regular Friendship Bracelet', '2026-11-01 00:00:00+00'),
  ('d0000000-0000-4000-8000-000000000202', 'd0000000-0000-4000-8000-000000000101', 'Alpha Friendship Bracelet', '2026-11-01 00:00:00+00'),
  ('d0000000-0000-4000-8000-000000000203', 'd0000000-0000-4000-8000-000000000102', 'Amigurumi', '2026-11-01 00:00:00+00')
on conflict (id) do nothing;

-- Stuffed Bunny and Macrame Ending mock difficulties exceed the schema's 1-3 range;
-- keep them NULL rather than remapping the mock values.
insert into public.patterns (
  id,
  project_type_id,
  project_subtype_id,
  name,
  description,
  difficulty,
  created_by,
  remixed_from_pattern_id,
  publication_status,
  visibility,
  preview_media_path,
  author_abandoned_at,
  archived_at,
  archive_reason,
  created_at,
  updated_at
)
values
  (
    'd0000000-0000-4000-8000-000000000301',
    'd0000000-0000-4000-8000-000000000101',
    'd0000000-0000-4000-8000-000000000201',
    'Hearts',
    'Make a row of colorful hearts with this beginner-friendly friendship bracelet pattern. Adjust the colors to create a bracelet that feels like your own.',
    3,
    'd0000000-0000-4000-8000-000000000002',
    null,
    'PUBLISHED',
    'PUBLIC',
    null,
    null,
    null,
    null,
    '2026-11-01 00:00:00+00',
    '2026-11-01 00:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000302',
    'd0000000-0000-4000-8000-000000000101',
    'd0000000-0000-4000-8000-000000000201',
    'Chevron',
    'A simple friendship bracelet pattern for beginners. Practice clean chevrons and color changes.',
    2,
    'd0000000-0000-4000-8000-000000000003',
    null,
    'PUBLISHED',
    'PUBLIC',
    null,
    null,
    null,
    null,
    '2026-11-01 00:00:00+00',
    '2026-11-01 00:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000303',
    'd0000000-0000-4000-8000-000000000102',
    'd0000000-0000-4000-8000-000000000203',
    'Stuffed Bunny',
    'Crochet a soft little bunny with shaped ears and simple finishing details.',
    null,
    'd0000000-0000-4000-8000-000000000004',
    null,
    'PUBLISHED',
    'PUBLIC',
    null,
    null,
    null,
    null,
    '2026-11-01 00:00:00+00',
    '2026-11-01 00:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000304',
    'd0000000-0000-4000-8000-000000000101',
    'd0000000-0000-4000-8000-000000000202',
    'Simple Poinsettia',
    'Keywords: flowers, alpha, tricolor, Christmas. Happy Holidays!',
    3,
    'd0000000-0000-4000-8000-000000000001',
    null,
    'PUBLISHED',
    'PUBLIC',
    null,
    null,
    null,
    null,
    '2026-11-01 00:00:00+00',
    '2026-11-01 00:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000305',
    'd0000000-0000-4000-8000-000000000101',
    null,
    'Wave Diagonal',
    null,
    1,
    'd0000000-0000-4000-8000-000000000001',
    null,
    'DRAFT',
    'PRIVATE',
    null,
    null,
    null,
    null,
    '2026-11-01 00:00:00+00',
    '2026-11-01 00:00:00+00'
  )
on conflict (id) do nothing;

insert into public.tutorials (
  id,
  project_type_id,
  project_subtype_id,
  name,
  description,
  difficulty,
  created_by,
  publication_status,
  visibility,
  preview_media_path,
  author_abandoned_at,
  archived_at,
  archive_reason,
  created_at,
  updated_at
)
values
  (
    'd0000000-0000-4000-8000-000000000401',
    'd0000000-0000-4000-8000-000000000101',
    'd0000000-0000-4000-8000-000000000202',
    'Guide to Alpha Patterns',
    'Looking to up your friendship bracelet skills? Look no further! Alpha patterns bring a whole new level of creativity to every design.',
    2,
    'd0000000-0000-4000-8000-000000000005',
    'PUBLISHED',
    'PUBLIC',
    null,
    null,
    null,
    null,
    '2026-11-01 00:00:00+00',
    '2026-11-01 00:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000402',
    'd0000000-0000-4000-8000-000000000103',
    null,
    'Macrame Ending Tutorial',
    'This tutorial offers a unique way to complete your alpha patterns using macrame.',
    null,
    'd0000000-0000-4000-8000-000000000006',
    'PUBLISHED',
    'PUBLIC',
    null,
    null,
    null,
    null,
    '2026-11-01 00:00:00+00',
    '2026-11-01 00:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000403',
    'd0000000-0000-4000-8000-000000000101',
    'd0000000-0000-4000-8000-000000000201',
    'Start + Ending Loops',
    'Learn to create neat starting and ending loops for a polished bracelet finish.',
    2,
    'd0000000-0000-4000-8000-000000000007',
    'PUBLISHED',
    'PUBLIC',
    null,
    null,
    null,
    null,
    '2026-11-01 00:00:00+00',
    '2026-11-01 00:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000404',
    'd0000000-0000-4000-8000-000000000102',
    null,
    'Crochet Leaf Border',
    'Add a delicate leaf border to your crochet project with this step-by-step tutorial.',
    2,
    'd0000000-0000-4000-8000-000000000001',
    'PUBLISHED',
    'PUBLIC',
    null,
    null,
    null,
    null,
    '2026-11-01 00:00:00+00',
    '2026-11-01 00:00:00+00'
  )
on conflict (id) do nothing;

insert into public.user_patterns (
  id,
  user_id,
  pattern_id,
  status,
  percent_progress,
  saved_at,
  started_at,
  completed_at,
  created_at,
  updated_at
)
values
  (
    'd0000000-0000-4000-8000-000000000701',
    'd0000000-0000-4000-8000-000000000001',
    'd0000000-0000-4000-8000-000000000301',
    'NOT_STARTED',
    0,
    '2026-11-10 10:00:00+00',
    null,
    null,
    '2026-11-10 10:00:00+00',
    '2026-11-10 10:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000702',
    'd0000000-0000-4000-8000-000000000001',
    'd0000000-0000-4000-8000-000000000302',
    'IN_PROGRESS',
    12,
    null,
    '2026-11-18 17:00:00+00',
    null,
    '2026-11-18 17:00:00+00',
    '2026-11-18 17:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000703',
    'd0000000-0000-4000-8000-000000000001',
    'd0000000-0000-4000-8000-000000000304',
    'NOT_STARTED',
    0,
    null,
    null,
    null,
    '2026-11-10 10:00:00+00',
    '2026-11-10 10:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000704',
    'd0000000-0000-4000-8000-000000000001',
    'd0000000-0000-4000-8000-000000000305',
    'COMPLETED',
    100,
    null,
    '2026-10-10 09:00:00+00',
    '2026-10-15 18:30:00+00',
    '2026-10-10 09:00:00+00',
    '2026-10-15 18:30:00+00'
  )
on conflict (user_id, pattern_id) do nothing;

insert into public.user_tutorials (
  id,
  user_id,
  tutorial_id,
  status,
  percent_progress,
  saved_at,
  started_at,
  completed_at,
  created_at,
  updated_at
)
values
  (
    'd0000000-0000-4000-8000-000000000711',
    'd0000000-0000-4000-8000-000000000001',
    'd0000000-0000-4000-8000-000000000401',
    'IN_PROGRESS',
    71,
    '2026-11-20 09:00:00+00',
    '2026-11-20 09:00:00+00',
    null,
    '2026-11-20 09:00:00+00',
    '2026-11-20 09:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000712',
    'd0000000-0000-4000-8000-000000000001',
    'd0000000-0000-4000-8000-000000000402',
    'NOT_STARTED',
    0,
    '2026-11-12 10:00:00+00',
    null,
    null,
    '2026-11-12 10:00:00+00',
    '2026-11-12 10:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000713',
    'd0000000-0000-4000-8000-000000000001',
    'd0000000-0000-4000-8000-000000000403',
    'NOT_STARTED',
    0,
    null,
    null,
    null,
    '2026-11-12 10:00:00+00',
    '2026-11-12 10:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000714',
    'd0000000-0000-4000-8000-000000000001',
    'd0000000-0000-4000-8000-000000000404',
    'NOT_STARTED',
    0,
    null,
    null,
    null,
    '2026-11-12 10:00:00+00',
    '2026-11-12 10:00:00+00'
  )
on conflict (user_id, tutorial_id) do nothing;

insert into public.history_items (
  id,
  user_id,
  pattern_id,
  tutorial_id,
  status,
  started_at,
  ended_at,
  completed_at,
  created_at
)
values
  (
    'd0000000-0000-4000-8000-000000000801',
    'd0000000-0000-4000-8000-000000000001',
    'd0000000-0000-4000-8000-000000000302',
    null,
    'IN_PROGRESS',
    '2026-11-18 17:00:00+00',
    null,
    null,
    '2026-11-18 17:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000802',
    'd0000000-0000-4000-8000-000000000001',
    null,
    'd0000000-0000-4000-8000-000000000401',
    'IN_PROGRESS',
    '2026-11-20 09:00:00+00',
    null,
    null,
    '2026-11-20 09:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000803',
    'd0000000-0000-4000-8000-000000000001',
    'd0000000-0000-4000-8000-000000000305',
    null,
    'ABANDONED',
    '2026-08-03 10:00:00+00',
    '2026-08-04 11:00:00+00',
    null,
    '2026-08-03 10:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000804',
    'd0000000-0000-4000-8000-000000000001',
    'd0000000-0000-4000-8000-000000000305',
    null,
    'COMPLETED',
    '2026-10-10 09:00:00+00',
    '2026-10-15 18:30:00+00',
    '2026-10-15 18:30:00+00',
    '2026-10-10 09:00:00+00'
  )
on conflict (id) do nothing;

insert into public.reviews (
  id,
  user_id,
  pattern_id,
  tutorial_id,
  rating,
  review_text,
  created_at,
  updated_at
)
values
  (
    'd0000000-0000-4000-8000-000000000901',
    'd0000000-0000-4000-8000-000000000008',
    null,
    'd0000000-0000-4000-8000-000000000401',
    5.0,
    'A clear introduction to reading alpha patterns.',
    '2026-11-04 12:00:00+00',
    '2026-11-04 12:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000902',
    'd0000000-0000-4000-8000-000000000008',
    null,
    'd0000000-0000-4000-8000-000000000401',
    4.5,
    null,
    '2026-11-08 12:00:00+00',
    '2026-11-08 12:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000903',
    'd0000000-0000-4000-8000-000000000007',
    null,
    'd0000000-0000-4000-8000-000000000401',
    4.5,
    'The examples made the steps easy to follow.',
    '2026-10-29 12:00:00+00',
    '2026-10-29 12:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000904',
    'd0000000-0000-4000-8000-000000000008',
    'd0000000-0000-4000-8000-000000000301',
    null,
    5.0,
    'The instructions were clear and easy to follow.',
    '2026-11-02 12:00:00+00',
    '2026-11-02 12:00:00+00'
  ),
  (
    'd0000000-0000-4000-8000-000000000905',
    'd0000000-0000-4000-8000-000000000004',
    null,
    'd0000000-0000-4000-8000-000000000402',
    5.0,
    'A clever and tidy way to finish an alpha bracelet.',
    '2026-11-05 12:00:00+00',
    '2026-11-05 12:00:00+00'
  )
on conflict (id) do nothing;

insert into public.vendors (id, name, created_at)
values
  ('d0000000-0000-4000-8000-000000000501', 'Michaels', '2026-11-01 00:00:00+00'),
  ('d0000000-0000-4000-8000-000000000502', 'Amazon', '2026-11-01 00:00:00+00'),
  ('d0000000-0000-4000-8000-000000000503', 'JOANN Fabrics', '2026-11-01 00:00:00+00'),
  ('d0000000-0000-4000-8000-000000000504', 'Walmart', '2026-11-01 00:00:00+00')
on conflict (id) do nothing;

insert into public.inventory_items (
  id,
  user_id,
  name,
  notes,
  brand,
  color,
  item_type,
  size,
  sku,
  quantity,
  unit,
  created_at,
  updated_at
)
values (
  'd0000000-0000-4000-8000-000000000601',
  'd0000000-0000-4000-8000-000000000001',
  'Terracotta Floss - DMC 922',
  E'Use for color in orange cat pattern\nBought 3/11 at Michaels for $0.79\nGoes well with DMC 938',
  'DMC',
  'Terracotta - DMC 922',
  'Six-Strand Embroidery Floss',
  '8.7 yard/8 meter',
  '117MC-E_922',
  null,
  null,
  '2026-11-01 00:00:00+00',
  '2026-11-01 00:00:00+00'
)
on conflict (id) do nothing;

insert into public.inventory_item_vendors (
  inventory_item_id,
  vendor_id,
  created_at
)
values
  ('d0000000-0000-4000-8000-000000000601', 'd0000000-0000-4000-8000-000000000501', '2026-11-01 00:00:00+00'),
  ('d0000000-0000-4000-8000-000000000601', 'd0000000-0000-4000-8000-000000000502', '2026-11-01 00:00:00+00'),
  ('d0000000-0000-4000-8000-000000000601', 'd0000000-0000-4000-8000-000000000503', '2026-11-01 00:00:00+00'),
  ('d0000000-0000-4000-8000-000000000601', 'd0000000-0000-4000-8000-000000000504', '2026-11-01 00:00:00+00')
on conflict (inventory_item_id, vendor_id) do nothing;

insert into public.user_stats (
  user_id,
  daily_streak,
  longest_streak,
  last_activity_date,
  updated_at
)
values (
  'd0000000-0000-4000-8000-000000000001',
  15,
  30,
  null,
  '2026-11-01 00:00:00+00'
)
on conflict (user_id) do nothing;
