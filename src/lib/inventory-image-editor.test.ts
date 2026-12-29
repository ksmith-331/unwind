import {
  buildInventoryMediaMutations,
  createInventoryImageDraftFromItem,
} from '@/lib/inventory-image-editor';
import type { InventoryDetailItem } from '@/lib/inventory-repository';

function createDetailItem(overrides?: Partial<InventoryDetailItem>): InventoryDetailItem {
  return {
    id: 'item-1',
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
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    thumbnail: { state: 'placeholder' },
    vendorIds: [],
    vendorNames: [],
    media: [],
    ...overrides,
  };
}

describe('inventory image editor duplicate mutations', () => {
  it('builds thumbnail-only copy mutation', () => {
    const sourceItem = createDetailItem({
      media: [
        {
          id: 'media-thumb',
          displayOrder: 0,
          storagePath: 'user-a/source-item/thumb.jpg',
          signedUrl: 'https://example.com/thumb.jpg',
        },
      ],
    });

    const imageDraft = createInventoryImageDraftFromItem(sourceItem, 'duplicate');
    const mutations = buildInventoryMediaMutations({
      currentDraft: imageDraft,
      existingItemMedia: [],
    });

    expect(mutations).toEqual([
      {
        kind: 'copy',
        displayOrder: 0,
        previousStoragePath: null,
        sourceStoragePath: 'user-a/source-item/thumb.jpg',
      },
    ]);
  });

  it('builds additional-images-only copy mutations', () => {
    const sourceItem = createDetailItem({
      media: [
        {
          id: 'media-1',
          displayOrder: 1,
          storagePath: 'user-a/source-item/additional-1.png',
          signedUrl: 'https://example.com/additional-1.png',
        },
        {
          id: 'media-2',
          displayOrder: 2,
          storagePath: 'user-a/source-item/additional-2.webp',
          signedUrl: 'https://example.com/additional-2.webp',
        },
      ],
    });

    const imageDraft = createInventoryImageDraftFromItem(sourceItem, 'duplicate');
    const mutations = buildInventoryMediaMutations({
      currentDraft: imageDraft,
      existingItemMedia: [],
    });

    expect(mutations).toEqual([
      {
        kind: 'copy',
        displayOrder: 1,
        previousStoragePath: null,
        sourceStoragePath: 'user-a/source-item/additional-1.png',
      },
      {
        kind: 'copy',
        displayOrder: 2,
        previousStoragePath: null,
        sourceStoragePath: 'user-a/source-item/additional-2.webp',
      },
    ]);
  });

  it('builds all-three copy mutations in display-order sequence', () => {
    const sourceItem = createDetailItem({
      media: [
        {
          id: 'media-additional-2',
          displayOrder: 2,
          storagePath: 'user-a/source-item/additional-2.webp',
          signedUrl: 'https://example.com/additional-2.webp',
        },
        {
          id: 'media-thumb',
          displayOrder: 0,
          storagePath: 'user-a/source-item/thumb.jpg',
          signedUrl: 'https://example.com/thumb.jpg',
        },
        {
          id: 'media-additional-1',
          displayOrder: 1,
          storagePath: 'user-a/source-item/additional-1.png',
          signedUrl: 'https://example.com/additional-1.png',
        },
      ],
    });

    const imageDraft = createInventoryImageDraftFromItem(sourceItem, 'duplicate');
    const mutations = buildInventoryMediaMutations({
      currentDraft: imageDraft,
      existingItemMedia: [],
    });

    expect(mutations.map((mutation) => mutation.displayOrder)).toEqual([0, 1, 2]);
    expect(
      mutations.every(
        (mutation) => mutation.kind === 'copy' && mutation.previousStoragePath === null,
      ),
    ).toBe(true);
  });
});
