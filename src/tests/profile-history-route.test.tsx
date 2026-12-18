import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';

import ProfileHistoryRoute from '@/app/(app)/(tabs)/profile/stats-history/history';

const { useAuthMock, useQueryMock, useFocusEffectMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useQueryMock: vi.fn(),
  useFocusEffectMock: vi.fn(),
}));

vi.mock('@/providers/auth-provider', () => ({
  useAuth: useAuthMock,
}));

vi.mock('@/lib/history-queries', () => ({
  historyPreviewsQueryOptions: (userId: string) => ({
    queryKey: ['history', 'previews', userId],
    queryFn: vi.fn(),
    enabled: userId.length > 0,
  }),
}));

vi.mock('expo-router', () => ({
  useFocusEffect: useFocusEffectMock,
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

vi.mock('@/components/search-input', () => ({
  SEARCH_FILTER_ICON: 'filter',
  SearchInput: ({
    value,
    onChangeText,
  }: {
    value: string;
    onChangeText: (nextValue: string) => void;
  }) => (
    <input
      aria-label="Search history"
      onChange={(event) => onChangeText(event.currentTarget.value)}
      value={value}
    />
  ),
}));

vi.mock('@/components/history-preview-card', () => ({
  HistoryPreviewCard: ({
    item,
  }: {
    item: { title: string };
  }) => <span>{item.title}</span>,
}));

describe('ProfileHistoryRoute', () => {
  it('refetches on focus when authenticated query is enabled', () => {
    const refetch = vi.fn();
    useFocusEffectMock.mockImplementation((callback: () => void) => callback());
    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      isDevelopmentBypass: false,
      isInitializing: false,
      user: { id: 'user-a' },
    });
    useQueryMock.mockReturnValue({
      data: [],
      error: null,
      isError: false,
      isPending: false,
      refetch,
    });

    render(<ProfileHistoryRoute />);
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('does not refetch on focus when query is disabled', () => {
    const refetch = vi.fn();
    useFocusEffectMock.mockImplementation((callback: () => void) => callback());
    useAuthMock.mockReturnValue({
      isAuthenticated: false,
      isDevelopmentBypass: false,
      isInitializing: false,
      user: null,
    });
    useQueryMock.mockReturnValue({
      data: [],
      error: null,
      isError: false,
      isPending: false,
      refetch,
    });

    render(<ProfileHistoryRoute />);
    expect(refetch).not.toHaveBeenCalled();
  });

  it('recomputes visible history when query data changes', () => {
    useFocusEffectMock.mockImplementation(() => undefined);
    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      isDevelopmentBypass: false,
      isInitializing: false,
      user: { id: 'user-a' },
    });

    const firstResult = {
      data: [
        {
          historyId: 'history-1',
          title: 'First Attempt',
        },
      ],
      error: null,
      isError: false,
      isPending: false,
      refetch: vi.fn(),
    };
    const secondResult = {
      ...firstResult,
      data: [
        {
          historyId: 'history-2',
          title: 'Second Attempt',
        },
      ],
    };
    useQueryMock.mockReturnValueOnce(firstResult).mockReturnValueOnce(secondResult);

    const rendered = render(<ProfileHistoryRoute />);
    expect(screen.getByText('First Attempt')).toBeTruthy();

    rendered.rerender(<ProfileHistoryRoute />);
    expect(screen.getByText('Second Attempt')).toBeTruthy();
  });

  it('keeps retry behavior for error states', () => {
    const refetch = vi.fn();
    useFocusEffectMock.mockImplementation(() => undefined);
    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      isDevelopmentBypass: false,
      isInitializing: false,
      user: { id: 'user-a' },
    });
    useQueryMock.mockReturnValue({
      data: [],
      error: new Error(
        'Failed to resolve authenticated user: fetch failed: java.net.UnknownHostException: Unable to resolve host jueltgrljnftxpgdhgoj.supabase.co',
      ),
      isError: true,
      isPending: false,
      refetch,
    });

    render(<ProfileHistoryRoute />);
    expect(
      screen.getByText('Connection error. Please check your internet connection and try again.'),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('recovers after connectivity returns and renders refreshed history', () => {
    useFocusEffectMock.mockImplementation(() => undefined);
    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      isDevelopmentBypass: false,
      isInitializing: false,
      user: { id: 'user-a' },
    });

    useQueryMock
      .mockReturnValueOnce({
        data: [],
        error: new Error('Failed to resolve authenticated user: fetch failed'),
        isError: true,
        isPending: false,
        refetch: vi.fn(),
      })
      .mockReturnValueOnce({
        data: [{ historyId: 'history-3', title: 'Recovered Attempt' }],
        error: null,
        isError: false,
        isPending: false,
        refetch: vi.fn(),
      });

    const rendered = render(<ProfileHistoryRoute />);
    expect(
      screen.getByText('Connection error. Please check your internet connection and try again.'),
    ).toBeTruthy();

    rendered.rerender(<ProfileHistoryRoute />);
    expect(screen.getByText('Recovered Attempt')).toBeTruthy();
  });
});
