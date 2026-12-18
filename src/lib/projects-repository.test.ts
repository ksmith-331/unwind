import { fetchInProgressProjectItems, fetchSavedProjectItems } from '@/lib/projects-repository';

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

function createBuilder(result: { data: unknown; error: unknown }) {
  const builder = {
    select: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    not: vi.fn(() => builder),
    order: vi.fn(async () => result),
  };

  return builder;
}

describe('projects repository', () => {
  it('keeps saved and in-progress queries independent', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const savedPatterns = createBuilder({ data: [], error: null });
    const savedTutorials = createBuilder({ data: [], error: null });
    fromMock.mockReturnValueOnce(savedPatterns).mockReturnValueOnce(savedTutorials);

    await fetchSavedProjectItems('user-a');

    expect(savedPatterns.eq).toHaveBeenCalledWith('user_id', 'user-a');
    expect(savedPatterns.not).toHaveBeenCalledWith('saved_at', 'is', null);
    expect(savedPatterns.eq).not.toHaveBeenCalledWith('status', 'IN_PROGRESS');
    expect(savedTutorials.not).toHaveBeenCalledWith('saved_at', 'is', null);

    const inProgressPatterns = createBuilder({ data: [], error: null });
    const inProgressTutorials = createBuilder({ data: [], error: null });
    fromMock.mockReturnValueOnce(inProgressPatterns).mockReturnValueOnce(inProgressTutorials);

    await fetchInProgressProjectItems('user-a');

    expect(inProgressPatterns.eq).toHaveBeenCalledWith('status', 'IN_PROGRESS');
    expect(inProgressTutorials.eq).toHaveBeenCalledWith('status', 'IN_PROGRESS');
  });
});
