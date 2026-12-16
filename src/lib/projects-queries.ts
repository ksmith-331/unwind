import { queryOptions } from '@tanstack/react-query';

import {
  fetchInProgressProjectItems,
  fetchSavedProjectItems,
} from '@/lib/projects-repository';

export const projectsQueryKeys = {
  all: ['projects'] as const,
  inProgress: (userId: string) =>
    [...projectsQueryKeys.all, 'in-progress', userId] as const,
  saved: (userId: string) =>
    [...projectsQueryKeys.all, 'saved', userId] as const,
};

export function inProgressProjectsQueryOptions(userId: string) {
  return queryOptions({
    queryKey: projectsQueryKeys.inProgress(userId),
    queryFn: () => fetchInProgressProjectItems(userId),
    enabled: userId.length > 0,
  });
}

export function savedProjectsQueryOptions(userId: string) {
  return queryOptions({
    queryKey: projectsQueryKeys.saved(userId),
    queryFn: () => fetchSavedProjectItems(userId),
    enabled: userId.length > 0,
  });
}
