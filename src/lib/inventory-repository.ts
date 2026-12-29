import { supabase } from '@/lib/supabase';
import {
  copyInventoryImageFile,
  createInventoryImageStoragePath,
  inferInventoryImageExtension,
  removeInventoryImage,
  resolveInventoryImageSignedUrl,
  uploadInventoryImageFile,
  type InventoryImageUploadInput,
} from '@/lib/inventory-image-storage';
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

type InventoryVendorRow = {
  vendor_id: string;
  vendors?: { id: string; name: string } | { id: string; name: string }[] | null;
};

type InventoryDetailRow = InventoryRow & {
  inventory_item_vendors?: InventoryVendorRow[] | null;
  inventory_item_media?: InventoryMediaRow[] | null;
};

type InventoryCollectionRow = InventoryRow & {
  inventory_item_media?: InventoryMediaRow[] | null;
};

type InventoryMediaRow = Pick<
  Tables<'inventory_item_media'>,
  'id' | 'display_order' | 'storage_path' | 'inventory_item_id'
>;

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
  vendorIds: string[];
  vendorNames: string[];
  media: InventoryMediaItem[];
};

export type InventoryMediaItem = {
  id: string;
  displayOrder: number;
  storagePath: string;
  signedUrl: string | null;
};

export type InventoryVendorOption = {
  id: string;
  name: string;
};

export type InventoryUpsertInput = {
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
  vendorIds: string[];
};

export type InventoryMutationResult =
  | { success: true; inventoryItemId: string }
  | { success: false; reason: 'duplicate-name' | 'item-not-found' };

export type InventoryMediaMutationInput =
  | {
      kind: 'remove';
      displayOrder: number;
      previousStoragePath: string;
    }
  | {
      kind: 'upload';
      displayOrder: number;
      previousStoragePath: string | null;
      file: InventoryImageUploadInput;
    }
  | {
      kind: 'copy';
      displayOrder: number;
      previousStoragePath: string | null;
      sourceStoragePath: string;
    };

export type InventoryMediaMutationResult =
  | { success: true; warning: string | null }
  | { success: false; reason: 'image-upload-failed' | 'image-link-failed' | 'image-cleanup-failed'; message: string };

type InventoryVendorInsertRow = {
  inventory_item_id: string;
  vendor_id: string;
};

export async function fetchInventoryCollectionItems(
  userId: string,
): Promise<InventoryCollectionItem[]> {
  await requireAuthenticatedUser(userId);

  const { data: rows, error } = await supabase
    .from('inventory_items')
    .select(
      `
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
      notes,
      created_at,
      updated_at,
      inventory_item_media (
        id,
        inventory_item_id,
        storage_path,
        display_order
      )
      `,
    )
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load inventory items: ${error.message}`);
  }

  const mappedItems = await Promise.all(
    ((rows ?? []) as InventoryCollectionRow[]).map((row, index) =>
      mapInventoryItem(row, index),
    ),
  );
  return mappedItems;
}

export async function fetchInventoryDetailItem(
  userId: string,
  inventoryItemId: string,
): Promise<InventoryDetailItem | null> {
  await requireAuthenticatedUser(userId);

  const { data: row, error } = await supabase
    .from('inventory_items')
    .select(
      `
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
      notes,
      created_at,
      updated_at,
      inventory_item_vendors (
        vendor_id,
        vendors ( id, name )
      ),
      inventory_item_media (
        id,
        inventory_item_id,
        storage_path,
        display_order
      )
      `,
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

  return await mapInventoryRow(row as InventoryDetailRow, 0);
}

export async function fetchInventoryVendors(
  userId: string,
): Promise<InventoryVendorOption[]> {
  await requireAuthenticatedUser(userId);

  const { data: rows, error } = await supabase
    .from('vendors')
    .select('id, name')
    .order('name', { ascending: true });

  if (error) {
    throw new Error(`Failed to load vendors: ${error.message}`);
  }

  return (rows ?? []).map((row) => ({
    id: row.id,
    name: row.name,
  }));
}

export async function createInventoryItem(
  input: InventoryUpsertInput,
): Promise<InventoryMutationResult> {
  await requireAuthenticatedUser(input.userId);
  const duplicateItemId = await findDuplicateInventoryItemId(
    input.userId,
    input.name,
    null,
  );
  if (duplicateItemId) {
    return { success: false, reason: 'duplicate-name' };
  }

  const { data: createdItem, error: createError } = await supabase
    .from('inventory_items')
    .insert({
      user_id: input.userId,
      name: input.name,
      brand: input.brand,
      color: input.color,
      item_type: input.itemType,
      size: input.size,
      sku: input.sku,
      quantity: input.quantity,
      unit: input.unit,
      notes: input.notes,
    })
    .select('id')
    .single();

  if (createError) {
    if (createError.code === '23505') {
      return { success: false, reason: 'duplicate-name' };
    }

    throw new Error(`Failed to create inventory item: ${createError.message}`);
  }

  const inventoryItemId = createdItem.id;
  const vendorIds = normalizeVendorIds(input.vendorIds);
  if (vendorIds.length > 0) {
    const { error: vendorsError } = await supabase
      .from('inventory_item_vendors')
      .insert(
        vendorIds.map<InventoryVendorInsertRow>((vendorId) => ({
          inventory_item_id: inventoryItemId,
          vendor_id: vendorId,
        })),
      );

    if (vendorsError) {
      throw new Error(`Failed to assign inventory vendors: ${vendorsError.message}`);
    }
  }

  return { success: true, inventoryItemId };
}

export async function updateInventoryItem(
  inventoryItemId: string,
  input: InventoryUpsertInput,
): Promise<InventoryMutationResult> {
  await requireAuthenticatedUser(input.userId);
  const duplicateItemId = await findDuplicateInventoryItemId(
    input.userId,
    input.name,
    inventoryItemId,
  );
  if (duplicateItemId) {
    return { success: false, reason: 'duplicate-name' };
  }

  const { data: updatedItem, error: updateError } = await supabase
    .from('inventory_items')
    .update({
      name: input.name,
      brand: input.brand,
      color: input.color,
      item_type: input.itemType,
      size: input.size,
      sku: input.sku,
      quantity: input.quantity,
      unit: input.unit,
      notes: input.notes,
    })
    .eq('id', inventoryItemId)
    .eq('user_id', input.userId)
    .select('id')
    .maybeSingle();

  if (updateError) {
    if (updateError.code === '23505') {
      return { success: false, reason: 'duplicate-name' };
    }

    throw new Error(`Failed to update inventory item: ${updateError.message}`);
  }

  if (!updatedItem) {
    return { success: false, reason: 'item-not-found' };
  }

  const { error: removeVendorsError } = await supabase
    .from('inventory_item_vendors')
    .delete()
    .eq('inventory_item_id', inventoryItemId);

  if (removeVendorsError) {
    throw new Error(`Failed to update inventory vendors: ${removeVendorsError.message}`);
  }

  const vendorIds = normalizeVendorIds(input.vendorIds);
  if (vendorIds.length > 0) {
    const { error: insertVendorsError } = await supabase
      .from('inventory_item_vendors')
      .insert(
        vendorIds.map<InventoryVendorInsertRow>((vendorId) => ({
          inventory_item_id: inventoryItemId,
          vendor_id: vendorId,
        })),
      );

    if (insertVendorsError) {
      throw new Error(`Failed to update inventory vendors: ${insertVendorsError.message}`);
    }
  }

  return { success: true, inventoryItemId };
}

export async function deleteInventoryItem(
  userId: string,
  inventoryItemId: string,
): Promise<InventoryMutationResult> {
  await requireAuthenticatedUser(userId);

  const mediaPaths = await fetchInventoryItemMediaPaths(userId, inventoryItemId);

  const { data, error } = await supabase
    .from('inventory_items')
    .delete()
    .eq('id', inventoryItemId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to delete inventory item: ${error.message}`);
  }

  if (!data) {
    return { success: false, reason: 'item-not-found' };
  }

  const cleanupFailures: string[] = [];
  for (const mediaPath of mediaPaths) {
    const cleanupResult = await removeInventoryImage(mediaPath);
    if (!cleanupResult.success) {
      cleanupFailures.push(cleanupResult.message);
    }
  }

  if (cleanupFailures.length > 0) {
    throw new Error(
      `Inventory item deleted, but associated image cleanup failed: ${cleanupFailures.join(' ')}`,
    );
  }

  return { success: true, inventoryItemId };
}

export async function applyInventoryMediaMutations(params: {
  userId: string;
  inventoryItemId: string;
  mutations: InventoryMediaMutationInput[];
}): Promise<InventoryMediaMutationResult> {
  await requireAuthenticatedUser(params.userId);

  let warning: string | null = null;
  for (const mutation of params.mutations) {
    if (mutation.kind === 'remove') {
      const { error: removeMetadataError } = await supabase
        .from('inventory_item_media')
        .delete()
        .eq('inventory_item_id', params.inventoryItemId)
        .eq('display_order', mutation.displayOrder);

      if (removeMetadataError) {
        return {
          success: false,
          reason: 'image-link-failed',
          message: `Unable to remove inventory image metadata. ${removeMetadataError.message}`,
        };
      }

      const cleanupResult = await removeInventoryImage(mutation.previousStoragePath);
      if (!cleanupResult.success) {
        warning = `Inventory item was saved, but we could not clean up a removed image file. ${cleanupResult.message}`;
      }
      continue;
    }

    const inferredExtension =
      mutation.kind === 'upload'
        ? inferInventoryImageExtension(mutation.file)
        : inferInventoryImageExtension({
            uri: mutation.sourceStoragePath,
            mimeType: null,
          });
    if (!inferredExtension) {
      return {
        success: false,
        reason: 'image-upload-failed',
        message: 'Please choose a JPEG, PNG, or WebP image file.',
      };
    }

    const nextStoragePath = createInventoryImageStoragePath(
      params.userId,
      params.inventoryItemId,
      inferredExtension,
    );
    const uploadResult =
      mutation.kind === 'upload'
        ? await uploadInventoryImageFile(nextStoragePath, mutation.file)
        : await copyInventoryImageFile(mutation.sourceStoragePath, nextStoragePath);
    if (!uploadResult.success) {
      return {
        success: false,
        reason: 'image-upload-failed',
        message: 'Unable to upload the selected inventory image.',
      };
    }

    const saveMetadataResult = mutation.previousStoragePath
      ? await supabase
          .from('inventory_item_media')
          .update({
            storage_path: nextStoragePath,
            display_order: mutation.displayOrder,
          })
          .eq('inventory_item_id', params.inventoryItemId)
          .eq('display_order', mutation.displayOrder)
      : await supabase
          .from('inventory_item_media')
          .insert({
            inventory_item_id: params.inventoryItemId,
            display_order: mutation.displayOrder,
            storage_path: nextStoragePath,
          });
    if (saveMetadataResult.error) {
      await removeInventoryImage(nextStoragePath);
      return {
        success: false,
        reason: 'image-link-failed',
        message: `Unable to save inventory image metadata. ${saveMetadataResult.error.message}`,
      };
    }

    if (
      mutation.previousStoragePath &&
      mutation.previousStoragePath !== nextStoragePath
    ) {
      const cleanupResult = await removeInventoryImage(mutation.previousStoragePath);
      if (!cleanupResult.success) {
        warning = `Inventory item was saved, but we could not clean up a replaced image file. ${cleanupResult.message}`;
      }
    }
  }

  return {
    success: true,
    warning,
  };
}

async function mapInventoryItem(
  row: InventoryCollectionRow,
  index: number,
): Promise<InventoryCollectionItem> {
  return mapInventoryRow(row, index);
}

async function mapInventoryRow(
  row: InventoryRow | InventoryDetailRow,
  index: number,
): Promise<InventoryDetailItem> {
  const vendorRows = 'inventory_item_vendors' in row ? row.inventory_item_vendors ?? [] : [];
  const mediaRows = 'inventory_item_media' in row ? row.inventory_item_media ?? [] : [];
  const vendorIds = vendorRows.map((vendorRow) => vendorRow.vendor_id);
  const vendorNames = vendorRows
    .map((vendorRow) => {
      if (!vendorRow.vendors) {
        return null;
      }

      if (Array.isArray(vendorRow.vendors)) {
        return vendorRow.vendors[0]?.name ?? null;
      }

      return vendorRow.vendors.name;
    })
    .filter((name): name is string => Boolean(name));
  const media = await Promise.all(
    mediaRows
      .slice()
      .sort((left, right) => left.display_order - right.display_order)
      .map(async (mediaRow) => ({
        id: mediaRow.id,
        displayOrder: mediaRow.display_order,
        storagePath: mediaRow.storage_path,
        signedUrl: await resolveInventoryImageSignedUrl(mediaRow.storage_path),
      })),
  );
  const thumbnailMedia = media.find((mediaItem) => mediaItem.displayOrder === 0);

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
    thumbnail:
      thumbnailMedia?.signedUrl
        ? { state: 'image', source: { uri: thumbnailMedia.signedUrl } }
        : placeholderFromIndex(index),
    vendorIds,
    vendorNames,
    media,
  };
}

function placeholderFromIndex(_index: number): InventoryThumbnail {
  return {
    state: 'placeholder',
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

function normalizeVendorIds(vendorIds: string[]): string[] {
  return Array.from(
    new Set(vendorIds.map((vendorId) => vendorId.trim()).filter((vendorId) => vendorId.length > 0)),
  );
}

async function findDuplicateInventoryItemId(
  userId: string,
  name: string,
  excludeInventoryItemId: string | null,
): Promise<string | null> {
  const normalizedName = name.trim().toLowerCase();
  if (!normalizedName) {
    return null;
  }

  const { data, error } = await supabase
    .from('inventory_items')
    .select('id, name')
    .eq('user_id', userId)
    .order('id', { ascending: true });

  if (error) {
    throw new Error(`Failed to verify inventory item name uniqueness: ${error.message}`);
  }

  const duplicateRow = (data ?? []).find((row) => {
    if (excludeInventoryItemId && row.id === excludeInventoryItemId) {
      return false;
    }

    return row.name.trim().toLowerCase() === normalizedName;
  });

  return duplicateRow?.id ?? null;
}

async function fetchInventoryItemMediaPaths(userId: string, inventoryItemId: string) {
  const { data: mediaRows, error } = await supabase
    .from('inventory_item_media')
    .select('storage_path')
    .eq('inventory_item_id', inventoryItemId);

  if (error) {
    throw new Error(`Failed to load inventory media before deletion: ${error.message}`);
  }

  const normalizedUserId = userId.trim();
  return (mediaRows ?? [])
    .map((row) => row.storage_path)
    .filter((path) => path.startsWith(`${normalizedUserId}/`));
}
