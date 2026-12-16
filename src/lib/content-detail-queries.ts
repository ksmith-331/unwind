import { queryOptions } from '@tanstack/react-query';

import {
  fetchPatternDetailContent,
  fetchTutorialDetailContent,
} from '@/lib/content-detail-repository';

export const contentDetailQueryKeys = {
  all: ['content-detail'] as const,
  pattern: (userId: string, patternId: string) =>
    [...contentDetailQueryKeys.all, 'pattern', userId, patternId] as const,
  tutorial: (userId: string, tutorialId: string) =>
    [...contentDetailQueryKeys.all, 'tutorial', userId, tutorialId] as const,
};

export function patternDetailContentQueryOptions(
  userId: string,
  patternId: string,
) {
  return queryOptions({
    queryKey: contentDetailQueryKeys.pattern(userId, patternId),
    queryFn: () => fetchPatternDetailContent(userId, patternId),
    enabled: userId.length > 0 && patternId.length > 0,
  });
}

export function tutorialDetailContentQueryOptions(
  userId: string,
  tutorialId: string,
) {
  return queryOptions({
    queryKey: contentDetailQueryKeys.tutorial(userId, tutorialId),
    queryFn: () => fetchTutorialDetailContent(userId, tutorialId),
    enabled: userId.length > 0 && tutorialId.length > 0,
  });
}
