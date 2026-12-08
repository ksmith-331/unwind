import type { DetailAction } from '@/types/detail-action';
import type {
  TutorialActionResolution,
  TutorialDetail,
} from '@/types/tutorial-detail';
import { resolveContentDetailActions } from '@/utils/content-detail-actions';

export function resolveTutorialDetailActions(
  tutorial: Pick<
    TutorialDetail,
    'status' | 'isSaved' | 'isOwnedByCurrentUser'
  >,
): TutorialActionResolution {
  const ownershipActions: readonly DetailAction[] = tutorial.isOwnedByCurrentUser
    ? [
        { id: 'edit', label: 'Edit' },
        { id: 'delete', label: 'Delete' },
      ]
    : [];

  return {
    supported: true,
    actions: resolveContentDetailActions({
      status: tutorial.status,
      isSaved: tutorial.isSaved,
      ownershipActions,
    }),
  };
}
