import { useLocalSearchParams } from 'expo-router';

import { InventoryEditorScreen } from '@/components/inventory-editor-screen';

export default function EditInventoryRoute() {
  const { inventoryItemId } = useLocalSearchParams<{ inventoryItemId: string }>();
  const normalizedInventoryItemId =
    typeof inventoryItemId === 'string' ? inventoryItemId : '';

  return <InventoryEditorScreen inventoryItemId={normalizedInventoryItemId} mode="edit" />;
}
