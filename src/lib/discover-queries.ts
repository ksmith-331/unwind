import { queryOptions } from '@tanstack/react-query';

import {
  fetchContinueTutorialPreviews,
  fetchMyPatternPreviews,
  fetchMyTutorialPreviews,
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
  myPatternPreviews: (userId: string) =>
    [...discoverQueryKeys.all, 'my-pattern-previews', userId] as const,
  myTutorialPreviews: (userId: string) =>
    [...discoverQueryKeys.all, 'my-tutorial-previews', userId] as const,
  continueTutorialPreviews: (userId: string) =>
    [...discoverQueryKeys.all, 'continue-tutorial-previews', userId] as const,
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

export function myPatternPreviewsQueryOptions(userId: string) {
  return queryOptions({
    queryKey: discoverQueryKeys.myPatternPreviews(userId),
    queryFn: () => fetchMyPatternPreviews(userId),
    enabled: userId.length > 0,
  });
}

export function myTutorialPreviewsQueryOptions(userId: string) {
  return queryOptions({
    queryKey: discoverQueryKeys.myTutorialPreviews(userId),
    queryFn: () => fetchMyTutorialPreviews(userId),
    enabled: userId.length > 0,
  });
}

export function continueTutorialPreviewsQueryOptions(userId: string) {
  return queryOptions({
    queryKey: discoverQueryKeys.continueTutorialPreviews(userId),
    queryFn: () => fetchContinueTutorialPreviews(userId),
    enabled: userId.length > 0,
  });
}
