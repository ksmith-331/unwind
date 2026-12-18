import type { QueryClient } from '@tanstack/react-query';

const PRIVATE_QUERY_GROUPS = [
  'projects',
  'discover',
  'content-detail',
  'profile',
  'inventory',
  'history',
  'statistics',
] as const;

export function clearPrivateQueryCache(queryClient: QueryClient) {
  for (const group of PRIVATE_QUERY_GROUPS) {
    void queryClient.cancelQueries({ queryKey: [group] });
    queryClient.removeQueries({ queryKey: [group] });
  }
}
