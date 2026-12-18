import { fetchContinueTutorialPreviews, fetchMyPatternPreviews } from '@/lib/discover-repository';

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
    is: vi.fn(() => builder),
    not: vi.fn(() => builder),
    in: vi.fn(async () => result),
    order: vi.fn(async () => result),
    maybeSingle: vi.fn(async () => result),
  };

  return builder;
}

describe('discover repository', () => {
  it('loads personal patterns by created_by ownership', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const patternsBuilder = createQueryBuilder({
      data: [
        { id: 'pattern-1', name: 'Pattern One', difficulty: 2, preview_media_path: null },
      ],
      error: null,
    });

    fromMock.mockReturnValueOnce(patternsBuilder);

    await fetchMyPatternPreviews('user-a');

    expect(fromMock).toHaveBeenCalledWith('patterns');
    expect(patternsBuilder.eq).toHaveBeenCalledWith('created_by', 'user-a');
    expect(patternsBuilder.is).toHaveBeenCalledWith('archived_at', null);
    expect(patternsBuilder.order).toHaveBeenCalledWith('updated_at', { ascending: false });
  });

  it('loads continue tutorials from IN_PROGRESS user_tutorial state only', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const tutorialsBuilder = createQueryBuilder({
      data: [
        {
          status: 'IN_PROGRESS',
          percent_progress: 42.6,
          tutorial: { id: 'tutorial-1', name: 'Tutorial One', difficulty: 2, preview_media_path: null },
        },
      ],
      error: null,
    });

    fromMock.mockReturnValueOnce(tutorialsBuilder);

    const result = await fetchContinueTutorialPreviews('user-a');

    expect(fromMock).toHaveBeenCalledWith('user_tutorials');
    expect(tutorialsBuilder.eq).toHaveBeenCalledWith('user_id', 'user-a');
    expect(tutorialsBuilder.eq).toHaveBeenCalledWith('status', 'IN_PROGRESS');
    expect(result).toEqual([
      {
        id: 'tutorial-1',
        title: 'Tutorial One',
        difficulty: 2,
        thumbnail: 'tutorial:tutorial-1',
        progress: 43,
      },
    ]);
  });
});
