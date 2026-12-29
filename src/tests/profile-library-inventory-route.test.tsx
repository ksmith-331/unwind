import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';

import InventoryLibraryRoute from '@/app/(app)/(tabs)/profile/library/inventory';

const { useAuthMock, useQueryMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useQueryMock: vi.fn(),
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: useQueryMock,
}));

vi.mock('expo-router', () => ({
  router: {
    push: vi.fn(),
  },
}));

vi.mock('@/providers/auth-provider', () => ({
  useAuth: useAuthMock,
}));

vi.mock('@/components/search-input', () => ({
  SEARCH_FILTER_ICON: 'filter',
  SearchInput: ({
    value,
    onChangeText,
  }: {
    value: string;
    onChangeText: (value: string) => void;
  }) => (
    <input
      aria-label="Search inventory"
      onChange={(event) => onChangeText(event.currentTarget.value)}
      value={value}
    />
  ),
}));

vi.mock('@/components/inventory-tile', () => ({
  InventoryTile: ({ item }: { item: { name: string } }) => <span>{item.name}</span>,
}));

vi.mock('@/components/app-text', () => ({
  AppText: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

vi.mock('@/lib/inventory-queries', () => ({
  inventoryCollectionQueryOptions: () => ({
    queryKey: ['inventory', 'collection'],
    queryFn: vi.fn(),
    enabled: true,
  }),
}));

describe('Profile inventory route header actions', () => {
  beforeEach(() => {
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
      refetch: vi.fn(),
    });
  });

  it('does not render a separate Create Inventory header button', () => {
    render(<InventoryLibraryRoute />);

    expect(screen.queryByRole('button', { name: 'Create Inventory Item' })).toBeNull();
  });
});
