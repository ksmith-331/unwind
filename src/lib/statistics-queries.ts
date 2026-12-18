import { queryOptions } from '@tanstack/react-query';

import { fetchUserStatistics } from '@/lib/statistics-repository';

export const statisticsQueryKeys = {
  all: ['statistics'] as const,
  user: (userId: string) => [...statisticsQueryKeys.all, 'user', userId] as const,
};

export function userStatisticsQueryOptions(userId: string) {
  return queryOptions({
    queryKey: statisticsQueryKeys.user(userId),
    queryFn: () => fetchUserStatistics(userId),
    enabled: userId.length > 0,
  });
}
