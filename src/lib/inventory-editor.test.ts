import {
  buildInventoryUpsertInput,
  createEmptyInventoryDraft,
  hasUnsavedInventoryChanges,
  parseInventoryQuantity,
} from '@/lib/inventory-editor';

describe('inventory editor utilities', () => {
  it('rejects missing inventory item names and invalid negative quantities', () => {
    const emptyDraft = createEmptyInventoryDraft();
    expect(buildInventoryUpsertInput('user-a', emptyDraft)).toBe('invalid-name');

    const invalidQuantityResult = buildInventoryUpsertInput('user-a', {
      ...emptyDraft,
      name: 'Yarn',
      quantity: '-0.5',
    });
    expect(invalidQuantityResult).toBe('invalid-quantity');
  });

  it('normalizes optional fields and vendor IDs for submit payloads', () => {
    const result = buildInventoryUpsertInput('user-a', {
      name: '  DMC 922 ',
      brand: '  ',
      color: ' Terracotta ',
      itemType: '',
      size: ' 8.7 yard ',
      sku: '',
      quantity: '2.375',
      unit: ' skeins ',
      notes: '  restock soon ',
      vendorIds: [' vendor-1 ', 'vendor-1', 'vendor-2'],
    });

    expect(result).toEqual({
      userId: 'user-a',
      name: 'DMC 922',
      brand: null,
      color: 'Terracotta',
      itemType: null,
      size: '8.7 yard',
      sku: null,
      quantity: 2.375,
      unit: 'skeins',
      notes: 'restock soon',
      vendorIds: ['vendor-1', 'vendor-2'],
    });
  });

  it('detects unsaved changes for text fields and vendor selections', () => {
    const initial = {
      ...createEmptyInventoryDraft(),
      name: 'Item',
      vendorIds: ['vendor-1'],
    };

    expect(hasUnsavedInventoryChanges(initial, initial)).toBe(false);
    expect(
      hasUnsavedInventoryChanges(initial, {
        ...initial,
        notes: 'Updated notes',
      }),
    ).toBe(true);
    expect(
      hasUnsavedInventoryChanges(initial, {
        ...initial,
        vendorIds: ['vendor-2'],
      }),
    ).toBe(true);
  });

  it('parses empty and numeric quantities with nonnegative validation', () => {
    expect(parseInventoryQuantity('')).toBeNull();
    expect(parseInventoryQuantity('0')).toBe(0);
    expect(parseInventoryQuantity('1.5')).toBe(1.5);
    expect(parseInventoryQuantity('-1')).toBe('invalid');
    expect(parseInventoryQuantity('abc')).toBe('invalid');
  });
});
