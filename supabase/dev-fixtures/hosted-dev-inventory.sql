-- DEVELOPMENT ONLY. Do NOT run against production.
--
-- Canonical hosted-development inventory fixtures for UnWind-Dev.
-- This file is NOT a migration and is intended for manual execution in
-- Supabase SQL editor (or psql) during development.
--
-- What it does:
--   * requires existing public.profiles rows for User A and User B;
--   * inserts six deterministic inventory_items rows (three per user);
--   * does not create Auth users, profiles, media, or vendors.
-- What it does NOT do:
--   * modify existing inventory rows;
--   * create inventory_item_media records;
--   * reset or delete any data.

do $fixture$
declare
  user_a_id constant uuid := '2093fa01-72a6-48d2-8047-d0717b6425a8';
  user_b_id constant uuid := '097ed26d-638e-4b55-b140-cf3b9fb08530';
begin
  if not exists (select 1 from public.profiles where id = user_a_id) then
    raise exception 'No public.profiles row exists for User A: %', user_a_id;
  end if;

  if not exists (select 1 from public.profiles where id = user_b_id) then
    raise exception 'No public.profiles row exists for User B: %', user_b_id;
  end if;

  insert into public.inventory_items (
    id,
    user_id,
    name,
    brand,
    color,
    item_type,
    size,
    sku,
    quantity,
    unit,
    notes
  )
  values
    (
      'f0000000-0000-4000-8000-000000000531',
      user_a_id,
      'Cotton Crochet Yarn - Sage',
      'Example Craft Co.',
      'Sage Green',
      'Yarn',
      'Worsted / Medium (4)',
      'DEV-YARN-A01',
      2,
      'skeins',
      '100% cotton yarn. Approximately 180 yards per skein. Suitable for dishcloths, coasters, and small crochet projects.'
    ),
    (
      'f0000000-0000-4000-8000-000000000532',
      user_a_id,
      'Acrylic Yarn - Sunset',
      'Example Craft Co.',
      'Burnt Orange',
      'Yarn',
      'DK / Light (3)',
      'DEV-YARN-A02',
      4,
      'skeins',
      '100% acrylic yarn. Approximately 250 yards per skein. Intended for blankets, scarves, and decorative crochet projects.'
    ),
    (
      'f0000000-0000-4000-8000-000000000533',
      user_a_id,
      'Embroidery Floss - Ocean Blue',
      'Example Thread Co.',
      'Ocean Blue',
      'Embroidery Floss',
      '6-strand',
      'DEV-THREAD-A03',
      8,
      'skeins',
      'Six-strand cotton embroidery floss. Approximately 8 meters per skein. Suitable for embroidery and friendship bracelets.'
    ),
    (
      'f0000000-0000-4000-8000-000000000631',
      user_b_id,
      'Cotton Crochet Yarn - Cream',
      'Example Craft Co.',
      'Natural Cream',
      'Yarn',
      'Worsted / Medium (4)',
      'DEV-YARN-B01',
      3,
      'skeins',
      '100% cotton yarn. Approximately 180 yards per skein. Suitable for amigurumi, household accessories, and crochet decorations.'
    ),
    (
      'f0000000-0000-4000-8000-000000000632',
      user_b_id,
      'Acrylic Yarn - Lavender',
      'Example Craft Co.',
      'Lavender Purple',
      'Yarn',
      'DK / Light (3)',
      'DEV-YARN-B02',
      1.5,
      'skeins',
      '100% acrylic yarn. Approximately 250 yards per skein. Fractional quantity included to test numeric inventory values.'
    ),
    (
      'f0000000-0000-4000-8000-000000000633',
      user_b_id,
      'Embroidery Floss - Rose',
      'Example Thread Co.',
      'Dusty Rose',
      'Embroidery Floss',
      '6-strand',
      'DEV-THREAD-B03',
      5,
      'skeins',
      'Six-strand cotton embroidery floss. Approximately 8 meters per skein. Suitable for embroidery and friendship bracelet patterns.'
    )
  on conflict (id) do nothing;
end
$fixture$;
