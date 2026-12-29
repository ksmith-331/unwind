import type { QueryClient } from '@tanstack/react-query';

import { inventoryQueryKeys } from '@/lib/inventory-queries';

export async function invalidateInventoryCaches(
  queryClient: QueryClient,
  userId: string,
  inventoryItemId?: string,
) {
  const queryKeys: readonly (readonly unknown[])[] = inventoryItemId
    ? [
        inventoryQueryKeys.collection(userId),
        inventoryQueryKeys.vendors(userId),
        inventoryQueryKeys.detail(userId, inventoryItemId),
      ]
    : [
        inventoryQueryKeys.collection(userId),
        inventoryQueryKeys.vendors(userId),
      ];

  await Promise.all(
    queryKeys.map((queryKey) =>
      queryClient.invalidateQueries({
        queryKey,
      }),
    ),
  );
}
