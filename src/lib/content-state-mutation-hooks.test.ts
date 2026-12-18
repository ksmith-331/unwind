import { useContentStateMutation } from '@/lib/content-state-mutation-hooks';

const { mutateContentStateMock, invalidateQueriesMock, useMutationMock } = vi.hoisted(() => ({
  mutateContentStateMock: vi.fn(),
  invalidateQueriesMock: vi.fn(),
  useMutationMock: vi.fn(),
}));

vi.mock('@/lib/content-state-mutation-repository', () => ({
  mutateContentState: mutateContentStateMock,
}));

vi.mock('@/lib/projects-queries', () => ({
  projectsQueryKeys: {
    inProgress: (userId: string) => ['projects', 'in-progress', userId],
    saved: (userId: string) => ['projects', 'saved', userId],
  },
}));

vi.mock('@/lib/discover-queries', () => ({
  discoverQueryKeys: {
    continueTutorialPreviews: (userId: string) => ['discover', 'continue-tutorial-previews', userId],
  },
}));

vi.mock('@/lib/history-queries', () => ({
  historyQueryKeys: {
    previews: (userId: string) => ['history', 'previews', userId],
  },
}));

vi.mock('@/lib/statistics-queries', () => ({
  statisticsQueryKeys: {
    user: (userId: string) => ['statistics', 'user', userId],
  },
}));

vi.mock('@/lib/content-detail-queries', () => ({
  contentDetailQueryKeys: {
    pattern: (userId: string, contentId: string) => ['content-detail', 'pattern', userId, contentId],
    tutorial: (userId: string, contentId: string) => ['content-detail', 'tutorial', userId, contentId],
  },
}));

vi.mock('@tanstack/react-query', async () => {
  const actual = await vi.importActual('@tanstack/react-query');
  return {
    ...actual,
    useQueryClient: () => ({
      invalidateQueries: invalidateQueriesMock,
    }),
    useMutation: useMutationMock,
  };
});

describe('content state mutation invalidation', () => {
  it.each([
    'START',
    'RESTART',
    'COMPLETE',
    'REMOVE_FROM_IN_PROGRESS',
  ] as const)(
    'invalidates dependent collections for %s actions',
    async (action) => {
      useMutationMock.mockImplementation((options: unknown) => options);

      useContentStateMutation();
      const options = useMutationMock.mock.calls[0]?.[0] as {
        onSuccess?: (
          result: unknown,
          variables: {
            userId: string;
            contentId: string;
            kind: 'pattern' | 'tutorial';
            action: string;
          },
        ) => Promise<void>;
      };

      await options.onSuccess?.(
        {
          status: 'IN_PROGRESS',
          percentProgress: 10,
          savedAt: null,
          startedAt: null,
          completedAt: null,
        },
        {
          userId: 'user-a',
          contentId: 'pattern-1',
          kind: 'pattern',
          action,
        },
      );

      expect(invalidateQueriesMock).toHaveBeenCalledWith({
        queryKey: ['projects', 'in-progress', 'user-a'],
      });
      expect(invalidateQueriesMock).toHaveBeenCalledWith({
        queryKey: ['projects', 'saved', 'user-a'],
      });
      expect(invalidateQueriesMock).toHaveBeenCalledWith({
        queryKey: ['discover', 'continue-tutorial-previews', 'user-a'],
      });
      expect(invalidateQueriesMock).toHaveBeenCalledWith({
        queryKey: ['history', 'previews', 'user-a'],
      });
      expect(invalidateQueriesMock).toHaveBeenCalledWith({
        queryKey: ['statistics', 'user', 'user-a'],
      });
      expect(invalidateQueriesMock).toHaveBeenCalledWith({
        queryKey: ['content-detail', 'pattern', 'user-a', 'pattern-1'],
      });
    },
  );
});
