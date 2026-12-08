import type { PatternActionResolution, PatternDetail } from '@/types/pattern-detail';
import type { DetailAction } from '@/types/detail-action';
import { resolveContentDetailActions } from '@/utils/content-detail-actions';

export function resolvePatternDetailActions(
  pattern: Pick<
    PatternDetail,
    'status' | 'isSaved' | 'isOwnedByCurrentUser' | 'canRemix'
  >,
): PatternActionResolution {
  const ownershipActions: readonly DetailAction[] = pattern.isOwnedByCurrentUser
    ? [
        { id: 'edit', label: 'Edit' },
        { id: 'delete', label: 'Delete' },
      ]
    : pattern.canRemix
      ? [{ id: 'remix', label: 'Remix' }]
      : [];

  return {
    supported: true,
    actions: resolveContentDetailActions({
      status: pattern.status,
      isSaved: pattern.isSaved,
      ownershipActions,
    }),
  };
}
