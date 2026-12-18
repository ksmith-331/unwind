import { queryOptions } from '@tanstack/react-query';

import { fetchCurrentUserIdentity } from '@/lib/profile-repository';

export const profileQueryKeys = {
  all: ['profile'] as const,
  identity: (userId: string) => [...profileQueryKeys.all, 'identity', userId] as const,
};

export function currentUserIdentityQueryOptions(userId: string) {
  return queryOptions({
    queryKey: profileQueryKeys.identity(userId),
    queryFn: () => fetchCurrentUserIdentity(userId),
    enabled: userId.length > 0,
  });
}
