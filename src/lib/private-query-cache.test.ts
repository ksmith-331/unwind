import { QueryClient } from '@tanstack/react-query';

import { clearPrivateQueryCache } from '@/lib/private-query-cache';

describe('clearPrivateQueryCache', () => {
  it('removes private query groups used by authenticated screens', async () => {
    const queryClient = new QueryClient();
    const userA = 'user-a';
    const userB = 'user-b';

    await queryClient.prefetchQuery({
      queryKey: ['statistics', 'user', userA],
      queryFn: async () => ({ value: 'user-a-stats' }),
    });
    await queryClient.prefetchQuery({
      queryKey: ['statistics', 'user', userB],
      queryFn: async () => ({ value: 'user-b-stats' }),
    });
    await queryClient.prefetchQuery({
      queryKey: ['public', 'welcome'],
      queryFn: async () => ({ value: 'public' }),
    });

    clearPrivateQueryCache(queryClient);

    expect(queryClient.getQueryData(['statistics', 'user', userA])).toBeUndefined();
    expect(queryClient.getQueryData(['statistics', 'user', userB])).toBeUndefined();
    expect(queryClient.getQueryData(['public', 'welcome'])).toEqual({ value: 'public' });
  });
});
