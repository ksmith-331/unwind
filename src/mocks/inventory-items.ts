import type { InventoryPreview } from '@/types/inventory-preview';
import { inventoryMediaById } from '@/mocks/content-media';

// Development-only examples; these are not fetched or persisted.
export const inventoryItems = [
  {
    id: 'sunset-cotton-yarn',
    name: 'Sunset cotton yarn',
    thumbnail: { state: 'placeholder' },
  },
  {
    id: 'orchid-acrylic-yarn',
    name: 'Orchid acrylic yarn',
    thumbnail: { state: 'placeholder' },
  },
  {
    id: 'forest-wool-yarn',
    name: 'Forest wool yarn',
    thumbnail: { state: 'placeholder' },
  },
  {
    id: 'natural-linen-thread',
    name: 'Natural linen thread',
    thumbnail: { state: 'placeholder' },
  },
  {
    id: 'charcoal-wool-yarn',
    name: 'Charcoal wool yarn',
    thumbnail: { state: 'placeholder' },
  },
  {
    id: 'slate-cotton-yarn',
    name: 'Slate cotton yarn',
    thumbnail: { state: 'placeholder' },
  },
  {
    id: 'seafoam-cotton-yarn',
    name: 'Seafoam cotton yarn',
    thumbnail: { state: 'placeholder' },
  },
  {
    id: 'berry-wool-yarn',
    name: 'Berry wool yarn',
    thumbnail: { state: 'placeholder' },
  },
  {
    id: 'peach-embroidery-thread',
    name: 'Terracotta Floss - DMC 922',
    thumbnail: {
      state: 'image',
      source: inventoryMediaById['peach-embroidery-thread'].thumbnail,
    },
  },
  {
    id: 'cherry-cotton-yarn',
    name: 'Cherry cotton yarn',
    thumbnail: { state: 'placeholder' },
  },
  {
    id: 'marigold-acrylic-yarn',
    name: 'Marigold acrylic yarn',
    thumbnail: { state: 'placeholder' },
  },
  {
    id: 'deep-teal-wool-yarn',
    name: 'Deep teal wool yarn',
    thumbnail: { state: 'placeholder' },
  },
] satisfies readonly InventoryPreview[];
