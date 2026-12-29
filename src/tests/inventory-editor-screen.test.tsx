import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';

import { InventoryEditorScreen } from '@/components/inventory-editor-screen';

const {
  useAuthMock,
  useQueryMock,
  useMutationMock,
  useQueryClientMock,
  dismissToMock,
  pushMock,
  backMock,
  refetchVendorsMock,
  createInventoryItemMock,
  updateInventoryItemMock,
  applyInventoryMediaMutationsMock,
  deleteInventoryItemMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useQueryMock: vi.fn(),
  useMutationMock: vi.fn(),
  useQueryClientMock: vi.fn(),
  dismissToMock: vi.fn(),
  pushMock: vi.fn(),
  backMock: vi.fn(),
  refetchVendorsMock: vi.fn(async () => undefined),
  createInventoryItemMock: vi.fn(),
  updateInventoryItemMock: vi.fn(),
  applyInventoryMediaMutationsMock: vi.fn(),
  deleteInventoryItemMock: vi.fn(),
}));

vi.mock('expo-router', () => ({
  router: {
    dismissTo: dismissToMock,
    push: pushMock,
    back: backMock,
  },
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: useQueryMock,
  useMutation: useMutationMock,
  useQueryClient: useQueryClientMock,
}));

vi.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('react-native', async () => {
  const actual = await vi.importActual<typeof import('react-native')>('react-native');
  return {
    ...actual,
    BackHandler: {
      addEventListener: () => ({ remove: vi.fn() }),
    },
  };
});

vi.mock('@/providers/auth-provider', () => ({
  useAuth: useAuthMock,
}));

vi.mock('@/components/app-back-header', () => ({
  AppBackHeader: ({
    title,
    onBack,
  }: {
    title: string;
    onBack: () => void;
  }) => (
    <div>
      <button onClick={onBack} type="button">Back</button>
      <span>{title}</span>
    </div>
  ),
}));

vi.mock('@/components/app-text', () => ({
  AppText: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

vi.mock('@/components/app-button', () => ({
  AppButton: ({
    label,
    onPress,
  }: {
    label: string;
    onPress: () => void;
  }) => (
    <button onClick={onPress} type="button">
      {label}
    </button>
  ),
}));

vi.mock('@/components/confirmation-alert', () => ({
  ConfirmationAlert: () => null,
}));

vi.mock('@/components/notice-alert', () => ({
  NoticeAlert: () => null,
}));

vi.mock('@/lib/inventory-queries', () => ({
  inventoryQueryKeys: {
    all: ['inventory'],
    collection: (userId: string) => ['inventory', 'collection', userId],
    detail: (userId: string, inventoryItemId: string) => [
      'inventory',
      'detail',
      userId,
      inventoryItemId,
    ],
    vendors: (userId: string) => ['inventory', 'vendors', userId],
  },
  inventoryDetailQueryOptions: () => ({
    queryKey: ['inventory', 'detail'],
    queryFn: vi.fn(),
    enabled: false,
  }),
  inventoryVendorsQueryOptions: () => ({
    queryKey: ['inventory', 'vendors'],
    queryFn: vi.fn(),
    enabled: true,
  }),
}));

vi.mock('@/lib/inventory-repository', () => ({
  applyInventoryMediaMutations: applyInventoryMediaMutationsMock,
  createInventoryItem: createInventoryItemMock,
  deleteInventoryItem: deleteInventoryItemMock,
  updateInventoryItem: updateInventoryItemMock,
}));

vi.mock('@/lib/inventory-image-storage', () => ({
  validateInventoryImageUploadInput: () => null,
}));

vi.mock('@/components/inventory-editor-form', () => ({
  InventoryEditorForm: ({
    draft,
    vendorOptions,
    vendorErrorMessage,
    onRetryVendors,
    onChangeField,
    onSubmit,
  }: {
    draft: { name: string };
    vendorOptions: { id: string; name: string }[];
    vendorErrorMessage?: string | null;
    onRetryVendors?: () => void;
    onChangeField: (field: 'name', value: string) => void;
    onSubmit: () => void;
  }) => (
    <div>
      <span data-testid="inventory-form">Inventory Form</span>
      <span data-testid="draft-name">{draft.name}</span>
      <span data-testid="vendor-count">{vendorOptions.length}</span>
      <button onClick={() => onChangeField('name', 'Terracotta Floss')} type="button">
        Set valid name
      </button>
      <button onClick={onSubmit} type="button">
        Save
      </button>
      {vendorErrorMessage ? <span>{vendorErrorMessage}</span> : null}
      {onRetryVendors ? (
        <button onClick={onRetryVendors} type="button">
          Retry vendors
        </button>
      ) : null}
    </div>
  ),
}));

vi.mock('@/utils/user-facing-error', () => ({
  getUserFacingErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

describe('InventoryEditorScreen', () => {
  let sourceQueryResponse: {
    data: unknown;
    isPending: boolean;
    isError: boolean;
    error: unknown;
  };
  let vendorQueryResponse: {
    data: unknown;
    isPending: boolean;
    isError: boolean;
    error: unknown;
    refetch: () => Promise<void>;
  };

  beforeEach(() => {
    useAuthMock.mockReset();
    useQueryMock.mockReset();
    useMutationMock.mockReset();
    useQueryClientMock.mockReset();
    dismissToMock.mockReset();
    pushMock.mockReset();
    refetchVendorsMock.mockReset();
    createInventoryItemMock.mockReset();
    updateInventoryItemMock.mockReset();
    applyInventoryMediaMutationsMock.mockReset();
    deleteInventoryItemMock.mockReset();

    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      isDevelopmentBypass: false,
      isInitializing: false,
      user: { id: 'user-a' },
    });
    createInventoryItemMock.mockResolvedValue({
      success: true,
      inventoryItemId: 'created-item-id',
    });
    updateInventoryItemMock.mockResolvedValue({
      success: true,
      inventoryItemId: 'updated-item-id',
    });
    applyInventoryMediaMutationsMock.mockResolvedValue({
      success: true,
      warning: null,
    });
    deleteInventoryItemMock.mockResolvedValue({
      success: true,
      inventoryItemId: 'created-item-id',
    });
    useMutationMock.mockImplementation((options: { mutationFn: () => Promise<void> }) => ({
      isPending: false,
      mutateAsync: options.mutationFn,
    }));
    useQueryClientMock.mockReturnValue({
      invalidateQueries: vi.fn(async () => undefined),
    });
    sourceQueryResponse = {
      data: null,
      isPending: true,
      isError: false,
      error: null,
    };
    vendorQueryResponse = {
      data: [],
      isPending: false,
      isError: false,
      error: null,
      refetch: refetchVendorsMock,
    };
    useQueryMock.mockImplementation((options: { queryKey: string[] }) => {
      if (options.queryKey[1] === 'vendors') {
        return vendorQueryResponse;
      }

      return sourceQueryResponse;
    });
  });

  it('loads Create Inventory form when source detail query is disabled but pending', () => {
    vendorQueryResponse = {
      data: [{ id: 'vendor-1', name: 'Michaels' }],
      isPending: false,
      isError: false,
      error: null,
      refetch: refetchVendorsMock,
    };

    render(<InventoryEditorScreen mode="create" />);

    expect(screen.queryByText('Loading inventory form…')).toBeNull();
    expect(screen.getByTestId('inventory-form')).toBeTruthy();
  });

  it('loads Create Inventory form when vendors table is empty', () => {
    render(<InventoryEditorScreen mode="create" />);

    expect(screen.getByTestId('inventory-form')).toBeTruthy();
    expect(screen.getByTestId('vendor-count').textContent).toBe('0');
  });

  it('shows vendor-specific error and allows retry without blocking the form', () => {
    vendorQueryResponse = {
      data: [],
      isPending: false,
      isError: true,
      error: new Error('vendor load failed'),
      refetch: refetchVendorsMock,
    };

    render(<InventoryEditorScreen mode="create" />);

    expect(screen.getByTestId('inventory-form')).toBeTruthy();
    expect(screen.getByText('Unable to load vendors.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry vendors' }));
    expect(refetchVendorsMock).toHaveBeenCalledTimes(1);
  });

  it('prefills edit mode fields from the existing inventory item', () => {
    sourceQueryResponse = {
      data: {
        id: 'item-1',
        name: 'Terracotta Floss',
        brand: null,
        color: null,
        itemType: null,
        size: null,
        sku: null,
        quantity: null,
        unit: null,
        notes: null,
        vendorIds: [],
      },
      isPending: false,
      isError: false,
      error: null,
    };

    render(<InventoryEditorScreen inventoryItemId="item-1" mode="edit" />);

    expect(screen.getByTestId('draft-name').textContent).toBe('Terracotta Floss');
  });

  it('prefills duplicate mode fields from the source inventory item', () => {
    sourceQueryResponse = {
      data: {
        id: 'item-1',
        name: 'Terracotta Floss',
        brand: null,
        color: null,
        itemType: null,
        size: null,
        sku: null,
        quantity: null,
        unit: null,
        notes: null,
        vendorIds: [],
      },
      isPending: false,
      isError: false,
      error: null,
    };

    render(<InventoryEditorScreen duplicateFromId="item-1" mode="create" />);

    expect(screen.getByTestId('draft-name').textContent).toBe('Terracotta Floss');
  });

  it('navigates to new inventory detail after create save succeeds', async () => {
    render(<InventoryEditorScreen mode="create" />);

    fireEvent.click(screen.getByRole('button', { name: 'Set valid name' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(dismissToMock).toHaveBeenCalledWith('/profile/library/inventory');
      expect(pushMock).toHaveBeenCalledWith({
        pathname: '/inventory/[inventoryItemId]',
        params: { inventoryItemId: 'created-item-id' },
      });
    });
    expect(dismissToMock.mock.invocationCallOrder[0]).toBeLessThan(
      pushMock.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    );
  });

  it('navigates to updated inventory detail after edit save succeeds', async () => {
    sourceQueryResponse = {
      data: {
        id: 'item-1',
        name: 'Terracotta Floss',
        brand: null,
        color: null,
        itemType: null,
        size: null,
        sku: null,
        quantity: null,
        unit: null,
        notes: null,
        vendorIds: [],
      },
      isPending: false,
      isError: false,
      error: null,
    };

    render(<InventoryEditorScreen inventoryItemId="item-1" mode="edit" />);

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(updateInventoryItemMock).toHaveBeenCalledTimes(1);
      expect(pushMock).toHaveBeenCalledWith({
        pathname: '/inventory/[inventoryItemId]',
        params: { inventoryItemId: 'updated-item-id' },
      });
    });
  });

  it('navigates to new duplicate detail after duplicate save succeeds', async () => {
    sourceQueryResponse = {
      data: {
        id: 'item-1',
        name: 'Terracotta Floss',
        brand: null,
        color: null,
        itemType: null,
        size: null,
        sku: null,
        quantity: null,
        unit: null,
        notes: null,
        vendorIds: [],
      },
      isPending: false,
      isError: false,
      error: null,
    };
    createInventoryItemMock.mockResolvedValue({
      success: true,
      inventoryItemId: 'duplicate-created-item-id',
    });

    render(<InventoryEditorScreen duplicateFromId="item-1" mode="create" />);

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith({
        pathname: '/inventory/[inventoryItemId]',
        params: { inventoryItemId: 'duplicate-created-item-id' },
      });
    });
  });

  it('keeps form open when save fails', async () => {
    createInventoryItemMock.mockResolvedValue({
      success: false,
      reason: 'item-not-found',
    });

    render(<InventoryEditorScreen mode="create" />);

    fireEvent.click(screen.getByRole('button', { name: 'Set valid name' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(createInventoryItemMock).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByTestId('inventory-form')).toBeTruthy();
    expect(pushMock).not.toHaveBeenCalled();
  });
});
