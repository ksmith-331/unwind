import { fetchHistoryPreviews } from '@/lib/history-repository';

const { getUserMock, fromMock } = vi.hoisted(() => ({
  getUserMock: vi.fn(),
  fromMock: vi.fn(),
}));

vi.mock('@/mocks/content-media', () => ({
  getContentMedia: vi.fn((kind: string, id: string) => `${kind}:${id}`),
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: getUserMock,
    },
    from: fromMock,
  },
}));

function createQueryBuilder(result: { data: unknown; error: unknown }) {
  const builder = {
    select: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    order: vi.fn(() => builder),
    then: (onFulfilled: (value: { data: unknown; error: unknown }) => unknown) =>
      Promise.resolve(onFulfilled(result)),
  };

  return builder;
}

describe('history repository', () => {
  it('keeps separate occurrences, preserves statuses, and excludes archived content', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const historyBuilder = createQueryBuilder({
      data: [
        {
          id: 'history-1',
          status: 'COMPLETED',
          pattern_id: 'pattern-1',
          tutorial_id: null,
          pattern: { id: 'pattern-1', name: 'Pattern One', difficulty: 2, archived_at: null },
          tutorial: null,
        },
        {
          id: 'history-2',
          status: 'ABANDONED',
          pattern_id: 'pattern-1',
          tutorial_id: null,
          pattern: { id: 'pattern-1', name: 'Pattern One', difficulty: 2, archived_at: null },
          tutorial: null,
        },
        {
          id: 'history-3',
          status: 'COMPLETED',
          pattern_id: 'pattern-2',
          tutorial_id: null,
          pattern: {
            id: 'pattern-2',
            name: 'Archived Pattern',
            difficulty: 1,
            archived_at: '2026-01-01T00:00:00Z',
          },
          tutorial: null,
        },
      ],
      error: null,
    });

    fromMock.mockReturnValueOnce(historyBuilder);

    const previews = await fetchHistoryPreviews('user-a');

    expect(previews).toEqual([
      {
        historyId: 'history-1',
        contentId: 'pattern-1',
        kind: 'pattern',
        title: 'Pattern One',
        difficulty: 2,
        isComplete: true,
        thumbnail: 'pattern:pattern-1',
      },
      {
        historyId: 'history-2',
        contentId: 'pattern-1',
        kind: 'pattern',
        title: 'Pattern One',
        difficulty: 2,
        isComplete: false,
        thumbnail: 'pattern:pattern-1',
      },
    ]);

    expect(historyBuilder.eq).toHaveBeenCalledWith('user_id', 'user-a');
    expect(historyBuilder.order).toHaveBeenNthCalledWith(1, 'started_at', { ascending: false });
    expect(historyBuilder.order).toHaveBeenNthCalledWith(2, 'id', { ascending: false });
  });
});
