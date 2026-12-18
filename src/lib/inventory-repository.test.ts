import { fetchInventoryCollectionItems, fetchInventoryDetailItem } from '@/lib/inventory-repository';

const { getUserMock, fromMock } = vi.hoisted(() => ({
  getUserMock: vi.fn(),
  fromMock: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: getUserMock,
    },
    from: fromMock,
  },
}));

function createCollectionBuilder(result: { data: unknown; error: unknown }) {
  const builder = {
    select: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    order: vi.fn(async () => result),
  };

  return builder;
}

function createDetailBuilder(result: { data: unknown; error: unknown }) {
  const builder = {
    select: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    maybeSingle: vi.fn(async () => result),
  };

  return builder;
}

describe('inventory repository', () => {
  it('scopes collection query to inventory owner and preserves fractional quantities', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const collectionBuilder = createCollectionBuilder({
      data: [
        {
          id: 'item-1',
          user_id: 'user-a',
          name: 'Yarn',
          brand: null,
          color: null,
          item_type: 'Yarn',
          size: null,
          sku: null,
          quantity: 1.5,
          unit: 'skeins',
          notes: null,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-02T00:00:00Z',
        },
      ],
      error: null,
    });

    fromMock.mockReturnValueOnce(collectionBuilder);

    const items = await fetchInventoryCollectionItems('user-a');

    expect(collectionBuilder.eq).toHaveBeenCalledWith('user_id', 'user-a');
    expect(items[0]?.quantity).toBe(1.5);
  });

  it('returns null for missing detail record and keeps owner scope filters', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const detailBuilder = createDetailBuilder({
      data: null,
      error: null,
    });

    fromMock.mockReturnValueOnce(detailBuilder);

    const detail = await fetchInventoryDetailItem('user-a', 'missing-item');

    expect(detailBuilder.eq).toHaveBeenCalledWith('id', 'missing-item');
    expect(detailBuilder.eq).toHaveBeenCalledWith('user_id', 'user-a');
    expect(detail).toBeNull();
  });
});
