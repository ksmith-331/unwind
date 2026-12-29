import { invalidateInventoryCaches } from '@/lib/inventory-cache';
import { inventoryQueryKeys } from '@/lib/inventory-queries';

vi.mock('@/lib/inventory-queries', () => ({
  inventoryQueryKeys: {
    collection: (userId: string) => ['inventory', 'collection', userId],
    vendors: (userId: string) => ['inventory', 'vendors', userId],
    detail: (userId: string, inventoryItemId: string) => [
      'inventory',
      'detail',
      userId,
      inventoryItemId,
    ],
  },
}));

describe('invalidateInventoryCaches', () => {
  it('invalidates inventory collection and vendors for a user', async () => {
    const invalidateQueries = vi.fn(async () => undefined);
    const queryClient = { invalidateQueries } as never;

    await invalidateInventoryCaches(queryClient, 'user-a');

    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: inventoryQueryKeys.collection('user-a'),
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: inventoryQueryKeys.vendors('user-a'),
    });
  });

  it('also invalidates detail cache when an inventory item id is provided', async () => {
    const invalidateQueries = vi.fn(async () => undefined);
    const queryClient = { invalidateQueries } as never;

    await invalidateInventoryCaches(queryClient, 'user-a', 'item-1');

    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: inventoryQueryKeys.detail('user-a', 'item-1'),
    });
  });
});
