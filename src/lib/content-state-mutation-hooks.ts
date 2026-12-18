import { useMutation, useQueryClient } from '@tanstack/react-query';

import { contentDetailQueryKeys } from '@/lib/content-detail-queries';
import { discoverQueryKeys } from '@/lib/discover-queries';
import { historyQueryKeys } from '@/lib/history-queries';
import { mutateContentState, type ContentKind, type ContentStateMutationAction } from '@/lib/content-state-mutation-repository';
import { projectsQueryKeys } from '@/lib/projects-queries';
import { statisticsQueryKeys } from '@/lib/statistics-queries';

type MutateContentStateVariables = {
  userId: string;
  contentId: string;
  kind: ContentKind;
  action: ContentStateMutationAction;
};

export function useContentStateMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: mutateContentState,
    onSuccess: async (_result, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: projectsQueryKeys.inProgress(variables.userId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectsQueryKeys.saved(variables.userId),
        }),
        queryClient.invalidateQueries({
          queryKey: discoverQueryKeys.continueTutorialPreviews(variables.userId),
        }),
        queryClient.invalidateQueries({
          queryKey: historyQueryKeys.previews(variables.userId),
        }),
        queryClient.invalidateQueries({
          queryKey: statisticsQueryKeys.user(variables.userId),
        }),
        queryClient.invalidateQueries({
          queryKey:
            variables.kind === 'pattern'
              ? contentDetailQueryKeys.pattern(
                  variables.userId,
                  variables.contentId,
                )
              : contentDetailQueryKeys.tutorial(
                  variables.userId,
                  variables.contentId,
                ),
        }),
      ]);
    },
  });
}

export type { MutateContentStateVariables };
