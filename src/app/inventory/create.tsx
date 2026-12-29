import { useLocalSearchParams } from 'expo-router';

import { InventoryEditorScreen } from '@/components/inventory-editor-screen';

export default function CreateInventoryRoute() {
  const { duplicateFromId } = useLocalSearchParams<{ duplicateFromId?: string }>();
  const normalizedDuplicateFromId =
    typeof duplicateFromId === 'string' ? duplicateFromId : '';

  return <InventoryEditorScreen duplicateFromId={normalizedDuplicateFromId} mode="create" />;
}
