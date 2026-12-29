import type { InventoryDetailItem, InventoryUpsertInput } from '@/lib/inventory-repository';

export type InventoryDraft = {
  name: string;
  brand: string;
  color: string;
  itemType: string;
  size: string;
  sku: string;
  quantity: string;
  unit: string;
  notes: string;
  vendorIds: string[];
};

export function createEmptyInventoryDraft(): InventoryDraft {
  return {
    name: '',
    brand: '',
    color: '',
    itemType: '',
    size: '',
    sku: '',
    quantity: '',
    unit: '',
    notes: '',
    vendorIds: [],
  };
}

export function createInventoryDraftFromItem(item: InventoryDetailItem): InventoryDraft {
  return {
    name: item.name,
    brand: item.brand ?? '',
    color: item.color ?? '',
    itemType: item.itemType ?? '',
    size: item.size ?? '',
    sku: item.sku ?? '',
    quantity: item.quantity === null ? '' : item.quantity.toString(),
    unit: item.unit ?? '',
    notes: item.notes ?? '',
    vendorIds: item.vendorIds,
  };
}

export function hasUnsavedInventoryChanges(
  initialDraft: InventoryDraft,
  currentDraft: InventoryDraft,
): boolean {
  if (
    initialDraft.name !== currentDraft.name ||
    initialDraft.brand !== currentDraft.brand ||
    initialDraft.color !== currentDraft.color ||
    initialDraft.itemType !== currentDraft.itemType ||
    initialDraft.size !== currentDraft.size ||
    initialDraft.sku !== currentDraft.sku ||
    initialDraft.quantity !== currentDraft.quantity ||
    initialDraft.unit !== currentDraft.unit ||
    initialDraft.notes !== currentDraft.notes
  ) {
    return true;
  }

  if (initialDraft.vendorIds.length !== currentDraft.vendorIds.length) {
    return true;
  }

  const initialVendorIds = [...initialDraft.vendorIds].sort();
  const currentVendorIds = [...currentDraft.vendorIds].sort();
  return initialVendorIds.some((vendorId, index) => vendorId !== currentVendorIds[index]);
}

export function normalizeInventoryName(value: string): string {
  return value.trim();
}

export function parseInventoryQuantity(value: string): number | null | 'invalid' {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return 'invalid';
  }

  if (parsed < 0) {
    return 'invalid';
  }

  return parsed;
}

export function buildInventoryUpsertInput(
  userId: string,
  draft: InventoryDraft,
): InventoryUpsertInput | 'invalid-name' | 'invalid-quantity' {
  const name = normalizeInventoryName(draft.name);
  if (!name) {
    return 'invalid-name';
  }

  const quantity = parseInventoryQuantity(draft.quantity);
  if (quantity === 'invalid') {
    return 'invalid-quantity';
  }

  return {
    userId,
    name,
    brand: normalizeOptionalText(draft.brand),
    color: normalizeOptionalText(draft.color),
    itemType: normalizeOptionalText(draft.itemType),
    size: normalizeOptionalText(draft.size),
    sku: normalizeOptionalText(draft.sku),
    quantity,
    unit: normalizeOptionalText(draft.unit),
    notes: normalizeOptionalText(draft.notes),
    vendorIds: normalizeVendorIds(draft.vendorIds),
  };
}

function normalizeOptionalText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeVendorIds(vendorIds: string[]): string[] {
  return Array.from(
    new Set(vendorIds.map((vendorId) => vendorId.trim()).filter((vendorId) => vendorId.length > 0)),
  );
}
