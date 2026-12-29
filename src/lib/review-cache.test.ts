import { invalidateReviewCaches } from '@/lib/review-cache';

vi.mock('@/lib/content-detail-queries', () => ({
  contentDetailQueryKeys: {
    pattern: (userId: string, contentId: string) => ['content-detail', 'pattern', userId, contentId],
    tutorial: (userId: string, contentId: string) => ['content-detail', 'tutorial', userId, contentId],
  },
}));

vi.mock('@/lib/discover-queries', () => ({
  discoverQueryKeys: {
    publishedPatternContent: (userId: string) => ['discover', 'published-pattern-content', userId],
    publishedPatternPreviews: (userId: string) => ['discover', 'published-pattern-previews', userId],
    myPatternPreviews: (userId: string) => ['discover', 'my-pattern-previews', userId],
    publishedTutorialContent: (userId: string) => ['discover', 'published-tutorial-content', userId],
    publishedTutorialPreviews: (userId: string) => ['discover', 'published-tutorial-previews', userId],
    myTutorialPreviews: (userId: string) => ['discover', 'my-tutorial-previews', userId],
  },
}));

vi.mock('@/lib/statistics-queries', () => ({
  statisticsQueryKeys: {
    user: (userId: string) => ['statistics', 'user', userId],
  },
}));

describe('review cache invalidation', () => {
  it('invalidates pattern-related review cache keys', async () => {
    const invalidateQueries = vi.fn(async () => undefined);
    const queryClient = { invalidateQueries } as never;

    await invalidateReviewCaches(queryClient, {
      userId: 'user-a',
      kind: 'pattern',
      contentId: 'pattern-1',
    });

    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['content-detail', 'pattern', 'user-a', 'pattern-1'],
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['statistics', 'user', 'user-a'],
    });
  });

  it('invalidates tutorial-related review cache keys', async () => {
    const invalidateQueries = vi.fn(async () => undefined);
    const queryClient = { invalidateQueries } as never;

    await invalidateReviewCaches(queryClient, {
      userId: 'user-a',
      kind: 'tutorial',
      contentId: 'tutorial-1',
    });

    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['content-detail', 'tutorial', 'user-a', 'tutorial-1'],
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['statistics', 'user', 'user-a'],
    });
  });
});
