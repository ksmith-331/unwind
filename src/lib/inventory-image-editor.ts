import type { InventoryDetailItem, InventoryMediaMutationInput } from '@/lib/inventory-repository';
import type { InventoryImageUploadInput } from '@/lib/inventory-image-storage';

export type InventoryImageSlot = 0 | 1 | 2;

export type InventoryDraftImage =
  | {
      kind: 'remote';
      storagePath: string;
      uri: string;
    }
  | {
      kind: 'local';
      file: InventoryImageUploadInput;
      uri: string;
    }
  | {
      kind: 'copy';
      sourceStoragePath: string;
      uri: string;
    };

export type InventoryImageDraft = {
  thumbnail: InventoryDraftImage | null;
  additionalImageOne: InventoryDraftImage | null;
  additionalImageTwo: InventoryDraftImage | null;
};

const INVENTORY_IMAGE_SLOT_KEYS = ['thumbnail', 'additionalImageOne', 'additionalImageTwo'] as const;

export function createEmptyInventoryImageDraft(): InventoryImageDraft {
  return {
    thumbnail: null,
    additionalImageOne: null,
    additionalImageTwo: null,
  };
}

export function createInventoryImageDraftFromItem(
  item: InventoryDetailItem,
  mode: 'edit' | 'duplicate',
): InventoryImageDraft {
  const draft = createEmptyInventoryImageDraft();
  const mediaItems = Array.isArray(item.media) ? item.media : [];
  for (const media of mediaItems) {
    const key = resolveImageKey(media.displayOrder);
    if (!key || !media.signedUrl) {
      continue;
    }

    draft[key] =
      mode === 'edit'
        ? {
            kind: 'remote',
            storagePath: media.storagePath,
            uri: media.signedUrl,
          }
        : {
            kind: 'copy',
            sourceStoragePath: media.storagePath,
            uri: media.signedUrl,
          };
  }

  return draft;
}

export function hasUnsavedInventoryImageChanges(
  initialDraft: InventoryImageDraft,
  currentDraft: InventoryImageDraft,
) {
  return INVENTORY_IMAGE_SLOT_KEYS.some((key) => {
    const initialImage = initialDraft[key];
    const currentImage = currentDraft[key];

    if (!initialImage && !currentImage) {
      return false;
    }

    if (!initialImage || !currentImage) {
      return true;
    }

    return getDraftImageSignature(initialImage) !== getDraftImageSignature(currentImage);
  });
}

export function setInventoryImageForSlot(
  draft: InventoryImageDraft,
  slot: InventoryImageSlot,
  image: InventoryDraftImage | null,
): InventoryImageDraft {
  const key = resolveImageKey(slot);
  if (!key) {
    return draft;
  }

  return {
    ...draft,
    [key]: image,
  };
}

export function buildInventoryMediaMutations(params: {
  currentDraft: InventoryImageDraft;
  existingItemMedia: InventoryDetailItem['media'];
}): InventoryMediaMutationInput[] {
  const mutations: InventoryMediaMutationInput[] = [];

  const existingByOrder = new Map(
    params.existingItemMedia.map((media) => [media.displayOrder, media]),
  );
  for (const slot of [0, 1, 2] as const) {
    const key = resolveImageKey(slot);
    if (!key) {
      continue;
    }

    const currentImage = params.currentDraft[key];
    const previousStoragePath = existingByOrder.get(slot)?.storagePath ?? null;

    if (!currentImage) {
      if (previousStoragePath) {
        mutations.push({
          kind: 'remove',
          displayOrder: slot,
          previousStoragePath,
        });
      }
      continue;
    }

    if (currentImage.kind === 'remote') {
      continue;
    }

    if (currentImage.kind === 'local') {
      mutations.push({
        kind: 'upload',
        displayOrder: slot,
        previousStoragePath,
        file: currentImage.file,
      });
      continue;
    }

    mutations.push({
      kind: 'copy',
      displayOrder: slot,
      previousStoragePath,
      sourceStoragePath: currentImage.sourceStoragePath,
    });
  }

  return mutations;
}

function resolveImageKey(slot: number) {
  if (slot === 0) {
    return 'thumbnail' as const;
  }
  if (slot === 1) {
    return 'additionalImageOne' as const;
  }
  if (slot === 2) {
    return 'additionalImageTwo' as const;
  }

  return null;
}

function getDraftImageSignature(image: InventoryDraftImage) {
  if (image.kind === 'remote') {
    return `remote:${image.storagePath}`;
  }
  if (image.kind === 'copy') {
    return `copy:${image.sourceStoragePath}`;
  }

  return `local:${image.uri}`;
}
