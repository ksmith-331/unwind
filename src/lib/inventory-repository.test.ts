import {
  applyInventoryMediaMutations,
  createInventoryItem,
  deleteInventoryItem,
  fetchInventoryCollectionItems,
  fetchInventoryDetailItem,
  fetchInventoryVendors,
  updateInventoryItem,
} from '@/lib/inventory-repository';

const {
  getUserMock,
  fromMock,
  storageFromMock,
  storageUploadMock,
  storageRemoveMock,
  storageDownloadMock,
  storageCopyMock,
  storageCreateSignedUrlMock,
} = vi.hoisted(() => ({
  getUserMock: vi.fn(),
  fromMock: vi.fn(),
  storageFromMock: vi.fn(),
  storageUploadMock: vi.fn(),
  storageRemoveMock: vi.fn(),
  storageDownloadMock: vi.fn(),
  storageCopyMock: vi.fn(),
  storageCreateSignedUrlMock: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: getUserMock,
    },
    from: fromMock,
    storage: {
      from: storageFromMock,
    },
  },
}));

function createCollectionBuilder(result: { data: unknown; error: unknown }) {
  const builder = {
    select: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    order: vi.fn(async () => result),
  };

  return builder;
}

function createDetailBuilder(result: { data: unknown; error: unknown }) {
  const builder = {
    select: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    maybeSingle: vi.fn(async () => result),
  };

  return builder;
}

function createMutationBuilder(result: { data: unknown; error: unknown }) {
  const builder = {
    select: vi.fn(() => builder),
    insert: vi.fn(() => builder),
    upsert: vi.fn(() => builder),
    update: vi.fn(() => builder),
    delete: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    single: vi.fn(async () => result),
    maybeSingle: vi.fn(async () => result),
    order: vi.fn(async () => result),
  };

  return builder;
}

describe('inventory repository', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    getUserMock.mockReset();
    fromMock.mockReset();
    storageFromMock.mockReset();
    storageUploadMock.mockReset();
    storageRemoveMock.mockReset();
    storageDownloadMock.mockReset();
    storageCopyMock.mockReset();
    storageCreateSignedUrlMock.mockReset();

    storageUploadMock.mockResolvedValue({ error: null });
    storageRemoveMock.mockResolvedValue({ error: null });
    storageDownloadMock.mockResolvedValue({ data: null, error: null });
    storageCopyMock.mockResolvedValue({ error: null });
    storageCreateSignedUrlMock.mockResolvedValue({
      data: { signedUrl: 'https://example.com/signed.jpg' },
      error: null,
    });
    storageFromMock.mockReturnValue({
      upload: storageUploadMock,
      remove: storageRemoveMock,
      download: storageDownloadMock,
      copy: storageCopyMock,
      createSignedUrl: storageCreateSignedUrlMock,
    });
  });

  it('scopes collection query to inventory owner and preserves fractional quantities', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const collectionBuilder = createCollectionBuilder({
      data: [
        {
          id: 'item-1',
          user_id: 'user-a',
          name: 'Yarn',
          brand: null,
          color: null,
          item_type: 'Yarn',
          size: null,
          sku: null,
          quantity: 1.5,
          unit: 'skeins',
          notes: null,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-02T00:00:00Z',
          inventory_item_media: [
            {
              id: 'media-1',
              inventory_item_id: 'item-1',
              storage_path: 'user-a/item-1/thumb.png',
              display_order: 0,
            },
          ],
        },
        {
          id: 'item-2',
          user_id: 'user-a',
          name: 'Thread',
          brand: null,
          color: null,
          item_type: 'Thread',
          size: null,
          sku: null,
          quantity: 2,
          unit: 'spools',
          notes: null,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-03T00:00:00Z',
          inventory_item_media: [],
        },
      ],
      error: null,
    });

    fromMock.mockReturnValueOnce(collectionBuilder);

    const items = await fetchInventoryCollectionItems('user-a');

    expect(collectionBuilder.eq).toHaveBeenCalledWith('user_id', 'user-a');
    expect(items[0]?.quantity).toBe(1.5);
    expect(items[0]?.thumbnail).toEqual({
      state: 'image',
      source: { uri: 'https://example.com/signed.jpg' },
    });
    expect(items[1]?.thumbnail).toEqual({ state: 'placeholder' });
  });

  it('returns null for missing detail record and keeps owner scope filters', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const detailBuilder = createDetailBuilder({
      data: null,
      error: null,
    });

    fromMock.mockReturnValueOnce(detailBuilder);

    const detail = await fetchInventoryDetailItem('user-a', 'missing-item');

    expect(detailBuilder.eq).toHaveBeenCalledWith('id', 'missing-item');
    expect(detailBuilder.eq).toHaveBeenCalledWith('user_id', 'user-a');
    expect(detail).toBeNull();
  });

  it('loads vendor options for inventory item association', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const vendorsBuilder = createMutationBuilder({
      data: [
        { id: 'vendor-1', name: 'Amazon' },
        { id: 'vendor-2', name: 'Michaels' },
      ],
      error: null,
    });

    fromMock.mockReturnValueOnce(vendorsBuilder);

    const vendors = await fetchInventoryVendors('user-a');
    expect(vendors).toEqual([
      { id: 'vendor-1', name: 'Amazon' },
      { id: 'vendor-2', name: 'Michaels' },
    ]);
  });

  it('creates inventory items and inserts selected vendor associations', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const duplicateCheckBuilder = createMutationBuilder({
      data: [],
      error: null,
    });
    const createItemBuilder = createMutationBuilder({
      data: { id: 'item-1' },
      error: null,
    });
    const createVendorBuilder = createMutationBuilder({
      data: null,
      error: null,
    });
    fromMock
      .mockReturnValueOnce(duplicateCheckBuilder)
      .mockReturnValueOnce(createItemBuilder)
      .mockReturnValueOnce(createVendorBuilder);

    const result = await createInventoryItem({
      userId: 'user-a',
      name: 'Terracotta Floss',
      brand: 'DMC',
      color: null,
      itemType: null,
      size: null,
      sku: null,
      quantity: 1,
      unit: 'skein',
      notes: null,
      vendorIds: ['vendor-1', 'vendor-2', 'vendor-1'],
    });

    expect(result).toEqual({ success: true, inventoryItemId: 'item-1' });
    expect(createItemBuilder.insert).toHaveBeenCalledWith({
      user_id: 'user-a',
      name: 'Terracotta Floss',
      brand: 'DMC',
      color: null,
      item_type: null,
      size: null,
      sku: null,
      quantity: 1,
      unit: 'skein',
      notes: null,
    });
    expect(createVendorBuilder.insert).toHaveBeenCalledWith([
      { inventory_item_id: 'item-1', vendor_id: 'vendor-1' },
      { inventory_item_id: 'item-1', vendor_id: 'vendor-2' },
    ]);
  });

  it('returns duplicate-name when client-side check finds a case-insensitive match', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const duplicateCheckBuilder = createMutationBuilder({
      data: [{ id: 'item-2', name: 'terracotta floss' }],
      error: null,
    });
    fromMock.mockReturnValueOnce(duplicateCheckBuilder);

    const result = await createInventoryItem({
      userId: 'user-a',
      name: 'Terracotta Floss',
      brand: null,
      color: null,
      itemType: null,
      size: null,
      sku: null,
      quantity: null,
      unit: null,
      notes: null,
      vendorIds: [],
    });

    expect(result).toEqual({ success: false, reason: 'duplicate-name' });
    expect(fromMock).toHaveBeenCalledTimes(1);
  });

  it('maps database unique violations to duplicate-name when server constraint rejects insert', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const duplicateCheckBuilder = createMutationBuilder({
      data: [],
      error: null,
    });
    const createItemBuilder = createMutationBuilder({
      data: null,
      error: { code: '23505', message: 'duplicate key' },
    });
    fromMock.mockReturnValueOnce(duplicateCheckBuilder).mockReturnValueOnce(createItemBuilder);

    const result = await createInventoryItem({
      userId: 'user-a',
      name: 'Terracotta Floss',
      brand: null,
      color: null,
      itemType: null,
      size: null,
      sku: null,
      quantity: null,
      unit: null,
      notes: null,
      vendorIds: [],
    });

    expect(result).toEqual({ success: false, reason: 'duplicate-name' });
  });

  it('updates inventory items, replaces vendor associations, and keeps ownership scope', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const duplicateCheckBuilder = createMutationBuilder({
      data: [],
      error: null,
    });
    const updateItemBuilder = createMutationBuilder({
      data: { id: 'item-1' },
      error: null,
    });
    const removeVendorsBuilder = createMutationBuilder({
      data: null,
      error: null,
    });
    const insertVendorsBuilder = createMutationBuilder({
      data: null,
      error: null,
    });
    fromMock
      .mockReturnValueOnce(duplicateCheckBuilder)
      .mockReturnValueOnce(updateItemBuilder)
      .mockReturnValueOnce(removeVendorsBuilder)
      .mockReturnValueOnce(insertVendorsBuilder);

    const result = await updateInventoryItem('item-1', {
      userId: 'user-a',
      name: 'Updated Name',
      brand: null,
      color: null,
      itemType: null,
      size: null,
      sku: null,
      quantity: null,
      unit: null,
      notes: null,
      vendorIds: ['vendor-3'],
    });

    expect(result).toEqual({ success: true, inventoryItemId: 'item-1' });
    expect(updateItemBuilder.eq).toHaveBeenCalledWith('id', 'item-1');
    expect(updateItemBuilder.eq).toHaveBeenCalledWith('user_id', 'user-a');
    expect(removeVendorsBuilder.eq).toHaveBeenCalledWith('inventory_item_id', 'item-1');
    expect(insertVendorsBuilder.insert).toHaveBeenCalledWith([
      { inventory_item_id: 'item-1', vendor_id: 'vendor-3' },
    ]);
  });

  it('returns item-not-found when update/delete affect no owner row', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const updateBuilder = createMutationBuilder({
      data: null,
      error: null,
    });
    const deleteBuilder = createMutationBuilder({
      data: null,
      error: null,
    });
    const mediaPathsBuilder = createMutationBuilder({
      data: [],
      error: null,
    });
    const duplicateCheckBuilder = createMutationBuilder({
      data: [],
      error: null,
    });
    fromMock
      .mockReturnValueOnce(duplicateCheckBuilder)
      .mockReturnValueOnce(updateBuilder)
      .mockReturnValueOnce(mediaPathsBuilder)
      .mockReturnValueOnce(deleteBuilder);

    const updateResult = await updateInventoryItem('missing-item', {
      userId: 'user-a',
      name: 'Missing Item',
      brand: null,
      color: null,
      itemType: null,
      size: null,
      sku: null,
      quantity: null,
      unit: null,
      notes: null,
      vendorIds: [],
    });
    expect(updateResult).toEqual({ success: false, reason: 'item-not-found' });

    const deleteResult = await deleteInventoryItem('user-a', 'missing-item');
    expect(deleteResult).toEqual({ success: false, reason: 'item-not-found' });
  });

  it('applies thumbnail upload mutation and inserts display_order 0', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const mediaInsertBuilder = createMutationBuilder({
      data: null,
      error: null,
    });
    fromMock.mockReturnValueOnce(mediaInsertBuilder);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(new Blob(['x'], { type: 'image/png' }))),
    );

    const result = await applyInventoryMediaMutations({
      userId: 'user-a',
      inventoryItemId: 'item-1',
      mutations: [
        {
          kind: 'upload',
          displayOrder: 0,
          previousStoragePath: null,
          file: {
            uri: 'file:///thumbnail.png',
            mimeType: 'image/png',
            fileSize: 1024,
          },
        },
      ],
    });

    expect(result.success).toBe(true);
    expect(mediaInsertBuilder.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        inventory_item_id: 'item-1',
        display_order: 0,
      }),
    );
  });

  it('applies duplicate copy mutation with new owner path and no source cleanup', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const mediaInsertBuilder = createMutationBuilder({
      data: null,
      error: null,
    });
    fromMock.mockReturnValueOnce(mediaInsertBuilder);

    const result = await applyInventoryMediaMutations({
      userId: 'user-a',
      inventoryItemId: 'item-1',
      mutations: [
        {
          kind: 'copy',
          displayOrder: 1,
          previousStoragePath: null,
          sourceStoragePath: 'user-a/source-item/additional.png',
        },
      ],
    });

    expect(result.success).toBe(true);
    expect(storageCopyMock).toHaveBeenCalledWith(
      'user-a/source-item/additional.png',
      expect.stringMatching(/^user-a\/item-1\//),
    );
    expect(mediaInsertBuilder.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        inventory_item_id: 'item-1',
        display_order: 1,
      }),
    );
    expect(storageRemoveMock).not.toHaveBeenCalled();
  });

  it('cleans up replaced storage path when copy replaces existing slot', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const mediaUpdateBuilder = createMutationBuilder({
      data: null,
      error: null,
    });
    fromMock.mockReturnValueOnce(mediaUpdateBuilder);

    const result = await applyInventoryMediaMutations({
      userId: 'user-a',
      inventoryItemId: 'item-1',
      mutations: [
        {
          kind: 'copy',
          displayOrder: 1,
          previousStoragePath: 'user-a/item-1/additional.png',
          sourceStoragePath: 'user-a/source-item/additional.png',
        },
      ],
    });

    expect(result.success).toBe(true);
    expect(mediaUpdateBuilder.update).toHaveBeenCalledTimes(1);
    expect(storageRemoveMock).toHaveBeenCalledWith(['user-a/item-1/additional.png']);
  });

  it('removes metadata and storage object when image is removed', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const mediaDeleteBuilder = createMutationBuilder({
      data: null,
      error: null,
    });
    fromMock.mockReturnValueOnce(mediaDeleteBuilder);

    const result = await applyInventoryMediaMutations({
      userId: 'user-a',
      inventoryItemId: 'item-1',
      mutations: [
        {
          kind: 'remove',
          displayOrder: 2,
          previousStoragePath: 'user-a/item-1/additional-two.webp',
        },
      ],
    });

    expect(result.success).toBe(true);
    expect(mediaDeleteBuilder.delete).toHaveBeenCalledTimes(1);
    expect(storageRemoveMock).toHaveBeenCalledWith(['user-a/item-1/additional-two.webp']);
  });

  it('returns image-upload-failed when upload step fails', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 500 })),
    );

    const result = await applyInventoryMediaMutations({
      userId: 'user-a',
      inventoryItemId: 'item-1',
      mutations: [
        {
          kind: 'upload',
          displayOrder: 0,
          previousStoragePath: null,
          file: {
            uri: 'file:///thumbnail.png',
            mimeType: 'image/png',
            fileSize: 1024,
          },
        },
      ],
    });

    expect(result).toEqual({
      success: false,
      reason: 'image-upload-failed',
      message: 'Unable to upload the selected inventory image.',
    });
  });

  it('returns image-upload-failed when storage copy fails', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });
    storageCopyMock.mockResolvedValue({
      error: { message: 'copy not permitted' },
    });

    const result = await applyInventoryMediaMutations({
      userId: 'user-a',
      inventoryItemId: 'item-1',
      mutations: [
        {
          kind: 'copy',
          displayOrder: 0,
          previousStoragePath: null,
          sourceStoragePath: 'user-a/source-item/thumbnail.png',
        },
      ],
    });

    expect(result).toEqual({
      success: false,
      reason: 'image-upload-failed',
      message: 'Unable to upload the selected inventory image.',
    });
  });
});
