import { fetchUserStatistics } from '@/lib/statistics-repository';

const { getUserMock, rpcMock } = vi.hoisted(() => ({
  getUserMock: vi.fn(),
  rpcMock: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: getUserMock,
    },
    rpc: rpcMock,
  },
}));

describe('statistics repository', () => {
  it('maps server statistics payload to client shape and keeps tutorial totals separate', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    rpcMock.mockResolvedValue({
      data: {
        daily_streak: 7,
        longest_streak: 10,
        projects_completed: 4,
        patterns_created: 2,
        tutorials_created: 3,
        tutorials_completed: 5,
        reviews_created: 6,
        materials_logged: 8,
        project_types_completed: 2,
      },
      error: null,
    });

    const stats = await fetchUserStatistics('user-a');

    expect(rpcMock).toHaveBeenCalledWith('get_user_statistics');
    expect(stats.projectsCompleted).toBe(4);
    expect(stats.tutorialsCompleted).toBe(5);
    expect(stats).toEqual({
      dailyStreak: 7,
      longestStreak: 10,
      projectsCompleted: 4,
      patternsCreated: 2,
      tutorialsCreated: 3,
      tutorialsCompleted: 5,
      reviewsCreated: 6,
      materialsLogged: 8,
      projectTypesCompleted: 2,
    });
  });

  it('sanitizes Supabase Auth network failures', async () => {
    getUserMock.mockResolvedValue({
      data: { user: null },
      error: new Error('Failed to resolve authenticated user: fetch failed'),
    });

    await expect(fetchUserStatistics('user-a')).rejects.toThrow(
      'Connection error. Please check your internet connection and try again.',
    );
  });

  it('sanitizes Supabase Auth DNS failures', async () => {
    getUserMock.mockResolvedValue({
      data: { user: null },
      error: new Error(
        'Failed to resolve authenticated user: java.net.UnknownHostException: Unable to resolve host jueltgrljnftxpgdhgoj.supabase.co',
      ),
    });

    await expect(fetchUserStatistics('user-a')).rejects.toThrow(
      'Connection error. Please check your internet connection and try again.',
    );
  });

  it('preserves invalid or expired authentication errors', async () => {
    getUserMock.mockResolvedValue({
      data: { user: null },
      error: new Error('Authentication is required'),
    });

    await expect(fetchUserStatistics('user-a')).rejects.toThrow(
      'Authentication is required',
    );
  });
});
