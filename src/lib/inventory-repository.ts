import { supabase } from '@/lib/supabase';
import type { Tables } from '@/types/database.types';
import type { InventoryThumbnail } from '@/types/inventory-preview';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

type InventoryRow = Pick<
  Tables<'inventory_items'>,
  | 'id'
  | 'name'
  | 'user_id'
  | 'brand'
  | 'color'
  | 'item_type'
  | 'size'
  | 'sku'
  | 'quantity'
  | 'unit'
  | 'notes'
  | 'created_at'
  | 'updated_at'
>;

const PLACEHOLDER_PALETTE = [
  { color: '#C94824', strandColor: '#F5A05A' },
  { color: '#A64C9C', strandColor: '#E4A8D9' },
  { color: '#245A35', strandColor: '#78A36D' },
  { color: '#C3B995', strandColor: '#F0E7C8' },
  { color: '#39342D', strandColor: '#8B8174' },
  { color: '#55546C', strandColor: '#AAA8C1' },
  { color: '#168C7E', strandColor: '#7BD1BC' },
  { color: '#762E38', strandColor: '#C76D68' },
  { color: '#C81722', strandColor: '#F16A62' },
  { color: '#D98212', strandColor: '#F7C75D' },
  { color: '#075D69', strandColor: '#55A9AE' },
] as const;

export type InventoryCollectionItem = {
  id: string;
  userId: string;
  name: string;
  brand: string | null;
  color: string | null;
  itemType: string | null;
  size: string | null;
  sku: string | null;
  quantity: number | null;
  unit: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  thumbnail: InventoryThumbnail;
};

export type InventoryDetailItem = {
  id: string;
  userId: string;
  name: string;
  brand: string | null;
  color: string | null;
  itemType: string | null;
  size: string | null;
  sku: string | null;
  quantity: number | null;
  unit: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  thumbnail: InventoryThumbnail;
};

export async function fetchInventoryCollectionItems(
  userId: string,
): Promise<InventoryCollectionItem[]> {
  await requireAuthenticatedUser(userId);

  const { data: rows, error } = await supabase
    .from('inventory_items')
    .select(
      'id, user_id, name, brand, color, item_type, size, sku, quantity, unit, notes, created_at, updated_at',
    )
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load inventory items: ${error.message}`);
  }

  return (rows as InventoryRow[]).map((row, index) => mapInventoryItem(row, index));
}

export async function fetchInventoryDetailItem(
  userId: string,
  inventoryItemId: string,
): Promise<InventoryDetailItem | null> {
  await requireAuthenticatedUser(userId);

  const { data: row, error } = await supabase
    .from('inventory_items')
    .select(
      'id, user_id, name, brand, color, item_type, size, sku, quantity, unit, notes, created_at, updated_at',
    )
    .eq('id', inventoryItemId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load inventory detail: ${error.message}`);
  }

  if (!row) {
    return null;
  }

  return mapInventoryRow(row as InventoryRow, 0);
}

function mapInventoryItem(row: InventoryRow, index: number): InventoryCollectionItem {
  return mapInventoryRow(row, index);
}

function mapInventoryRow(row: InventoryRow, index: number): InventoryDetailItem {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    brand: row.brand,
    color: row.color,
    itemType: row.item_type,
    size: row.size,
    sku: row.sku,
    quantity: row.quantity,
    unit: row.unit,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    thumbnail: placeholderFromIndex(index),
  };
}

function placeholderFromIndex(index: number): InventoryThumbnail {
  const palette = PLACEHOLDER_PALETTE[index % PLACEHOLDER_PALETTE.length];
  return {
    state: 'placeholder',
    color: palette.color,
    strandColor: palette.strandColor,
  };
}

async function requireAuthenticatedUser(expectedUserId: string) {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw new Error(
      getUserFacingErrorMessage(
        error,
        'Unable to verify your session. Please try again.',
      ),
    );
  }

  if (!user || user.id !== expectedUserId) {
    throw new Error('Authenticated user does not match the requested user scope.');
  }
}
