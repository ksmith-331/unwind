export type InventoryDetail = {
  inventoryItemId: string;
  title: string;
  brand: string | null;
  color: string | null;
  type: string | null;
  size: string | null;
  sku: string | null;
  quantity: number | null;
  unit: string | null;
  vendors: string[];
  imageUris: string[];
  notes: string | null;
  restockPreview: string;
  restockDetails: string;
};
