import type { ImageSourcePropType } from 'react-native';

export type InventoryThumbnail =
  | {
      state: 'placeholder';
    }
  | {
      state: 'image';
      source: ImageSourcePropType;
    };

export type InventoryPreview = {
  id: string;
  name: string;
  thumbnail: InventoryThumbnail;
};
