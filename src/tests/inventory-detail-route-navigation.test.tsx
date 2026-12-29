import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';

import InventoryDetailRoute from '@/app/inventory/[inventoryItemId]';

const {
  pushMock,
  dismissToMock,
  dismissMock,
  useLocalSearchParamsMock,
  useAuthMock,
  useQueryMock,
  useMutationMock,
  useQueryClientMock,
} = vi.hoisted(() => ({
  pushMock: vi.fn(),
  dismissToMock: vi.fn(),
  dismissMock: vi.fn(),
  useLocalSearchParamsMock: vi.fn(),
  useAuthMock: vi.fn(),
  useQueryMock: vi.fn(),
  useMutationMock: vi.fn(),
  useQueryClientMock: vi.fn(),
}));

vi.mock('expo-router', () => ({
  router: {
    push: pushMock,
    dismissTo: dismissToMock,
    dismiss: dismissMock,
  },
  useLocalSearchParams: useLocalSearchParamsMock,
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: useQueryMock,
  useMutation: useMutationMock,
  useQueryClient: useQueryClientMock,
}));

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

vi.mock('@/providers/auth-provider', () => ({
  useAuth: useAuthMock,
}));

vi.mock('@/hooks/use-reduced-motion', () => ({
  useReducedMotion: () => true,
}));

vi.mock('@/components/app-text', () => ({
  AppText: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

vi.mock('@/components/app-button', () => ({
  AppButton: ({ label }: { label: string }) => <button type="button">{label}</button>,
}));

vi.mock('@/components/confirmation-alert', () => ({
  ConfirmationAlert: () => null,
}));

vi.mock('@/components/notice-alert', () => ({
  NoticeAlert: () => null,
}));

vi.mock('@/lib/inventory-queries', () => ({
  inventoryDetailQueryOptions: () => ({
    queryKey: ['inventory', 'detail'],
    queryFn: vi.fn(),
    enabled: true,
  }),
}));

vi.mock('@/lib/inventory-repository', () => ({
  deleteInventoryItem: vi.fn(async () => ({ success: true, inventoryItemId: 'item-1' })),
}));

vi.mock('@/lib/inventory-cache', () => ({
  invalidateInventoryCaches: vi.fn(async () => undefined),
}));

vi.mock('@/components/inventory-detail-presentation', () => ({
  InventoryDetailPresentation: () => <div>Detail Body</div>,
}));

vi.mock('@/components/detail-overlay-shell', () => ({
  DetailOverlayShell: ({
    children,
    actions,
  }: {
    children: ReactNode;
    actions?: (closeAfterAnimation: () => void) => ReactNode;
  }) => (
    <div>
      {actions ? actions(() => undefined) : null}
      {children}
    </div>
  ),
}));

vi.mock('@/components/detail-action-bar', () => ({
  DetailActionBar: ({
    actions,
    onAction,
  }: {
    actions: { id: string; label: string }[];
    onAction: (action: { id: string; label: string }) => void;
  }) => (
    <div>
      {actions.map((action) => (
        <button key={action.id} onClick={() => onAction(action)} type="button">
          {action.label}
        </button>
      ))}
    </div>
  ),
}));

describe('Inventory detail action navigation', () => {
  beforeEach(() => {
    pushMock.mockReset();
    useLocalSearchParamsMock.mockReturnValue({
      inventoryItemId: '00000000-0000-4000-8000-000000000001',
    });
    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      isDevelopmentBypass: false,
      isInitializing: false,
      user: { id: 'user-a' },
    });
    useQueryMock.mockReturnValue({
      data: {
        id: '00000000-0000-4000-8000-000000000001',
        name: 'Terracotta Floss',
        brand: null,
        color: null,
        itemType: null,
        size: null,
        sku: null,
        quantity: null,
        unit: null,
        vendorNames: [],
        notes: null,
      },
      error: null,
      isError: false,
      isPending: false,
      refetch: vi.fn(),
    });
    useMutationMock.mockReturnValue({
      mutateAsync: vi.fn(async () => undefined),
    });
    useQueryClientMock.mockReturnValue({
      invalidateQueries: vi.fn(async () => undefined),
    });
  });

  it('navigates to edit inventory route with item id', () => {
    render(<InventoryDetailRoute />);

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));

    expect(pushMock).toHaveBeenCalledWith({
      pathname: '/inventory/edit/[inventoryItemId]',
      params: { inventoryItemId: '00000000-0000-4000-8000-000000000001' },
    });
  });

  it('navigates to create inventory route with duplicate source id', () => {
    render(<InventoryDetailRoute />);

    fireEvent.click(screen.getByRole('button', { name: 'Duplicate' }));

    expect(pushMock).toHaveBeenCalledWith({
      pathname: '/inventory/create',
      params: { duplicateFromId: '00000000-0000-4000-8000-000000000001' },
    });
  });
});
