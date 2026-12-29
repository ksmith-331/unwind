import { queryOptions } from '@tanstack/react-query';

import {
  fetchInventoryCollectionItems,
  fetchInventoryDetailItem,
  fetchInventoryVendors,
} from '@/lib/inventory-repository';

export const inventoryQueryKeys = {
  all: ['inventory'] as const,
  collection: (userId: string) => [...inventoryQueryKeys.all, 'collection', userId] as const,
  detail: (userId: string, inventoryItemId: string) =>
    [...inventoryQueryKeys.all, 'detail', userId, inventoryItemId] as const,
  vendors: (userId: string) => [...inventoryQueryKeys.all, 'vendors', userId] as const,
};

export function inventoryCollectionQueryOptions(userId: string) {
  return queryOptions({
    queryKey: inventoryQueryKeys.collection(userId),
    queryFn: () => fetchInventoryCollectionItems(userId),
    enabled: userId.length > 0,
  });
}

export function inventoryDetailQueryOptions(userId: string, inventoryItemId: string) {
  return queryOptions({
    queryKey: inventoryQueryKeys.detail(userId, inventoryItemId),
    queryFn: () => fetchInventoryDetailItem(userId, inventoryItemId),
    enabled: userId.length > 0 && inventoryItemId.length > 0,
  });
}

export function inventoryVendorsQueryOptions(userId: string) {
  return queryOptions({
    queryKey: inventoryQueryKeys.vendors(userId),
    queryFn: () => fetchInventoryVendors(userId),
    enabled: userId.length > 0,
  });
}
