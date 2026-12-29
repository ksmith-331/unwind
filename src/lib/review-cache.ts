import type { QueryClient } from '@tanstack/react-query';

import { contentDetailQueryKeys } from '@/lib/content-detail-queries';
import { discoverQueryKeys } from '@/lib/discover-queries';
import { statisticsQueryKeys } from '@/lib/statistics-queries';

type ReviewCacheScope = {
  userId: string;
  kind: 'pattern' | 'tutorial';
  contentId: string;
};

export async function invalidateReviewCaches(
  queryClient: QueryClient,
  scope: ReviewCacheScope,
) {
  const queryKeys =
    scope.kind === 'pattern'
      ? [
          discoverQueryKeys.publishedPatternContent(scope.userId),
          discoverQueryKeys.publishedPatternPreviews(scope.userId),
          discoverQueryKeys.myPatternPreviews(scope.userId),
          contentDetailQueryKeys.pattern(scope.userId, scope.contentId),
          statisticsQueryKeys.user(scope.userId),
        ]
      : [
          discoverQueryKeys.publishedTutorialContent(scope.userId),
          discoverQueryKeys.publishedTutorialPreviews(scope.userId),
          discoverQueryKeys.myTutorialPreviews(scope.userId),
          contentDetailQueryKeys.tutorial(scope.userId, scope.contentId),
          statisticsQueryKeys.user(scope.userId),
        ];

  await Promise.all(
    queryKeys.map((queryKey) =>
      queryClient.invalidateQueries({
        queryKey,
      }),
    ),
  );
}
