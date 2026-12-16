import { queryOptions } from '@tanstack/react-query';

import {
  fetchPublishedPatternContent,
  fetchPublishedPatternPreviews,
  fetchPublishedTutorialContent,
  fetchPublishedTutorialPreviews,
} from '@/lib/discover-repository';

export const discoverQueryKeys = {
  all: ['discover'] as const,
  publishedPatternPreviews: (userId: string) =>
    [...discoverQueryKeys.all, 'published-pattern-previews', userId] as const,
  publishedTutorialPreviews: (userId: string) =>
    [...discoverQueryKeys.all, 'published-tutorial-previews', userId] as const,
  publishedPatternContent: (userId: string) =>
    [...discoverQueryKeys.all, 'published-pattern-content', userId] as const,
  publishedTutorialContent: (userId: string) =>
    [...discoverQueryKeys.all, 'published-tutorial-content', userId] as const,
};

export function publishedPatternPreviewsQueryOptions(userId: string) {
  return queryOptions({
    queryKey: discoverQueryKeys.publishedPatternPreviews(userId),
    queryFn: () => fetchPublishedPatternPreviews(userId),
    enabled: userId.length > 0,
  });
}

export function publishedTutorialPreviewsQueryOptions(userId: string) {
  return queryOptions({
    queryKey: discoverQueryKeys.publishedTutorialPreviews(userId),
    queryFn: () => fetchPublishedTutorialPreviews(userId),
    enabled: userId.length > 0,
  });
}

export function publishedPatternContentQueryOptions(userId: string) {
  return queryOptions({
    queryKey: discoverQueryKeys.publishedPatternContent(userId),
    queryFn: () => fetchPublishedPatternContent(userId),
    enabled: userId.length > 0,
  });
}

export function publishedTutorialContentQueryOptions(userId: string) {
  return queryOptions({
    queryKey: discoverQueryKeys.publishedTutorialContent(userId),
    queryFn: () => fetchPublishedTutorialContent(userId),
    enabled: userId.length > 0,
  });
}
