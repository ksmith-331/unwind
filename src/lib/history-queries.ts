import { queryOptions } from '@tanstack/react-query';

import { fetchHistoryPreviews } from '@/lib/history-repository';

export const historyQueryKeys = {
  all: ['history'] as const,
  previews: (userId: string) => [...historyQueryKeys.all, 'previews', userId] as const,
};

export function historyPreviewsQueryOptions(userId: string) {
  return queryOptions({
    queryKey: historyQueryKeys.previews(userId),
    queryFn: () => fetchHistoryPreviews(userId),
    enabled: userId.length > 0,
  });
}
