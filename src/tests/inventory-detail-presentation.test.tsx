import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';

import { InventoryDetailPresentation } from '@/components/inventory-detail-presentation';
import type { InventoryDetail } from '@/types/inventory-detail';

vi.mock('expo-symbols', () => ({
  SymbolView: () => null,
}));

vi.mock('expo-image', () => ({
  Image: () => <div data-testid="inventory-image" />,
}));

vi.mock('@/components/app-text', () => ({
  AppText: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

function createDetail(overrides?: Partial<InventoryDetail>): InventoryDetail {
  return {
    inventoryItemId: 'item-1',
    title: 'Terracotta Floss',
    brand: null,
    color: null,
    type: null,
    size: null,
    sku: null,
    quantity: null,
    unit: null,
    vendors: [],
    imageUris: [],
    notes: null,
    restockPreview: 'Find a store near me . . .',
    restockDetails: 'restock details',
    ...overrides,
  };
}

describe('InventoryDetailPresentation', () => {
  it('hides image gallery when no images exist', () => {
    render(
      <InventoryDetailPresentation
        detail={createDetail({ imageUris: [] })}
        onOpenNotes={() => undefined}
        onOpenRestock={() => undefined}
      />,
    );

    expect(screen.queryAllByTestId('inventory-image')).toHaveLength(0);
  });

  it('hides vendor section when no vendors exist', () => {
    render(
      <InventoryDetailPresentation
        detail={createDetail({ vendors: [] })}
        onOpenNotes={() => undefined}
        onOpenRestock={() => undefined}
      />,
    );

    expect(screen.queryByText('Michaels')).toBeNull();
    expect(screen.queryByText('Amazon')).toBeNull();
    expect(screen.queryByText('× Michaels')).toBeNull();
  });

  it('renders vendor pills as read-only labels without remove icons', () => {
    render(
      <InventoryDetailPresentation
        detail={createDetail({ vendors: ['Michaels', 'Amazon'] })}
        onOpenNotes={() => undefined}
        onOpenRestock={() => undefined}
      />,
    );

    expect(screen.getByText('Michaels')).toBeTruthy();
    expect(screen.getByText('Amazon')).toBeTruthy();
    expect(screen.queryByText('× Michaels')).toBeNull();
    expect(screen.queryByText('× Amazon')).toBeNull();
  });
});
