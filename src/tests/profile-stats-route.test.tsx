import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';

import ProfileStatsRoute from '@/app/(app)/(tabs)/profile/stats-history/index';

const { useAuthMock, useQueryMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useQueryMock: vi.fn(),
}));

vi.mock('@/providers/auth-provider', () => ({
  useAuth: useAuthMock,
}));

vi.mock('@/lib/statistics-queries', () => ({
  userStatisticsQueryOptions: (userId: string) => ({
    queryKey: ['statistics', 'user', userId],
    queryFn: vi.fn(),
    enabled: userId.length > 0,
  }),
}));

vi.mock('@tanstack/react-query', async () => {
  const actual = await vi.importActual('@tanstack/react-query');
  return {
    ...actual,
    useQuery: useQueryMock,
  };
});

vi.mock('@/components/app-text', () => ({
  AppText: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

vi.mock('@/components/app-button', () => ({
  AppButton: ({ label, onPress }: { label: string; onPress: () => void }) => (
    <button onClick={onPress} type="button">
      {label}
    </button>
  ),
}));

vi.mock('@/components/stat-row', () => ({
  StatRow: ({ label, value }: { label: string; value: number }) => (
    <span>{`${label}: ${value}`}</span>
  ),
}));

vi.mock('@/components/streak-card', () => ({
  StreakCard: ({ streakCount, message }: { streakCount: number; message: string }) => (
    <div>
      <span>{`Streak ${streakCount}`}</span>
      <span>{message}</span>
    </div>
  ),
}));

describe('ProfileStatsRoute', () => {
  it('renders patterns completed from statistics payload and server streak values', () => {
    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      isDevelopmentBypass: false,
      isInitializing: false,
      user: { id: 'user-a' },
    });

    useQueryMock.mockReturnValue({
      data: {
        dailyStreak: 6,
        longestStreak: 12,
        projectsCompleted: 4,
        patternsCreated: 2,
        tutorialsCreated: 3,
        tutorialsCompleted: 1,
        reviewsCreated: 5,
        materialsLogged: 7,
        projectTypesCompleted: 2,
      },
      error: null,
      isError: false,
      isPending: false,
      refetch: vi.fn(),
    });

    render(<ProfileStatsRoute />);

    expect(screen.getByText('Patterns Completed: 4')).toBeTruthy();
    expect(screen.getByText('Tutorials Completed: 1')).toBeTruthy();
    expect(screen.getByText('Longest Streak: 12 days')).toBeTruthy();
    expect(screen.getByText('Streak 6')).toBeTruthy();
  });

  it('does not execute personal statistics queries during development bypass', () => {
    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      isDevelopmentBypass: true,
      isInitializing: false,
      user: { id: 'user-a' },
    });

    useQueryMock.mockReturnValue({
      data: null,
      error: null,
      isError: false,
      isPending: false,
      refetch: vi.fn(),
    });

    render(<ProfileStatsRoute />);

    const firstCall = useQueryMock.mock.calls[0]?.[0];
    expect(firstCall?.enabled).toBe(false);
  });

  it('keeps query disabled while authentication is initializing', () => {
    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      isDevelopmentBypass: false,
      isInitializing: true,
      user: { id: 'user-a' },
    });

    useQueryMock.mockReturnValue({
      data: null,
      error: null,
      isError: false,
      isPending: false,
      refetch: vi.fn(),
    });

    render(<ProfileStatsRoute />);

    const firstCall = useQueryMock.mock.calls[0]?.[0];
    expect(firstCall?.enabled).toBe(false);
  });

  it('renders signed-out empty guidance when personal queries are disabled', () => {
    useAuthMock.mockReturnValue({
      isAuthenticated: false,
      isDevelopmentBypass: false,
      isInitializing: false,
      user: null,
    });

    useQueryMock.mockReturnValue({
      data: null,
      error: null,
      isError: false,
      isPending: false,
      refetch: vi.fn(),
    });

    render(<ProfileStatsRoute />);
    expect(screen.getByText('Sign in with a real account to view statistics.')).toBeTruthy();
  });

  it('shows retry affordance for error states', () => {
    const refetch = vi.fn();

    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      isDevelopmentBypass: false,
      isInitializing: false,
      user: { id: 'user-a' },
    });

    useQueryMock.mockReturnValue({
      data: null,
      error: new Error('Unable to load statistics.'),
      isError: true,
      isPending: false,
      refetch,
    });

    render(<ProfileStatsRoute />);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
