create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null
    references public.profiles(id) on delete cascade,
  name text not null,
  notes text,
  brand text,
  color text,
  item_type text,
  size text,
  sku text,
  quantity numeric(12, 3),
  unit text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint inventory_items_quantity_check
    check (quantity >= 0)
);

create trigger set_inventory_items_updated_at
before update on public.inventory_items
for each row
execute function public.set_updated_at();

create table public.vendors (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table public.inventory_item_vendors (
  inventory_item_id uuid not null
    references public.inventory_items(id) on delete cascade,
  vendor_id uuid not null
    references public.vendors(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (inventory_item_id, vendor_id)
);

create table public.inventory_item_media (
  id uuid primary key default gen_random_uuid(),
  inventory_item_id uuid not null
    references public.inventory_items(id) on delete cascade,
  storage_path text not null,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint inventory_item_media_display_order_check
    check (display_order >= 0),
  constraint inventory_item_media_inventory_item_id_display_order_key
    unique (inventory_item_id, display_order),
  constraint inventory_item_media_inventory_item_id_storage_path_key
    unique (inventory_item_id, storage_path)
);
