import type { DetailAction } from '@/types/detail-action';

export type ContentProgressStatus =
  | 'not-started'
  | 'in-progress'
  | 'completed';

const PROGRESS_ACTIONS: Record<
  ContentProgressStatus,
  readonly DetailAction[]
> = {
  'not-started': [{ id: 'start', label: 'Start' }],
  'in-progress': [
    { id: 'continue', label: 'Continue' },
    { id: 'restart', label: 'Restart' },
    { id: 'complete', label: 'Complete' },
  ],
  completed: [{ id: 'restart', label: 'Restart' }],
};

export function resolveContentDetailActions({
  status,
  isSaved,
  ownershipActions,
}: {
  status: ContentProgressStatus;
  isSaved: boolean;
  ownershipActions: readonly DetailAction[];
}): readonly DetailAction[] {
  return [
    ...PROGRESS_ACTIONS[status],
    isSaved
      ? { id: 'remove-saved', label: 'Remove' }
      : { id: 'save', label: 'Save' },
    ...(status === 'in-progress' ? [] : ownershipActions),
  ];
}
