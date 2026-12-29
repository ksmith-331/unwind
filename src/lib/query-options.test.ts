import {
  continueTutorialPreviewsQueryOptions,
  discoverQueryKeys,
  myPatternPreviewsQueryOptions,
} from '@/lib/discover-queries';
import { historyPreviewsQueryOptions, historyQueryKeys } from '@/lib/history-queries';
import {
  inventoryCollectionQueryOptions,
  inventoryDetailQueryOptions,
  inventoryQueryKeys,
  inventoryVendorsQueryOptions,
} from '@/lib/inventory-queries';
import {
  inProgressProjectsQueryOptions,
  projectsQueryKeys,
  savedProjectsQueryOptions,
} from '@/lib/projects-queries';
import { profileQueryKeys, currentUserIdentityQueryOptions } from '@/lib/profile-queries';
import { statisticsQueryKeys, userStatisticsQueryOptions } from '@/lib/statistics-queries';

vi.mock('@/lib/discover-repository', () => ({
  fetchContinueTutorialPreviews: vi.fn(),
  fetchMyPatternPreviews: vi.fn(),
  fetchMyTutorialPreviews: vi.fn(),
  fetchPublishedPatternContent: vi.fn(),
  fetchPublishedPatternPreviews: vi.fn(),
  fetchPublishedTutorialContent: vi.fn(),
  fetchPublishedTutorialPreviews: vi.fn(),
}));

vi.mock('@/lib/projects-repository', () => ({
  fetchInProgressProjectItems: vi.fn(),
  fetchSavedProjectItems: vi.fn(),
}));

vi.mock('@/lib/history-repository', () => ({
  fetchHistoryPreviews: vi.fn(),
}));

vi.mock('@/lib/inventory-repository', () => ({
  fetchInventoryCollectionItems: vi.fn(),
  fetchInventoryDetailItem: vi.fn(),
  fetchInventoryVendors: vi.fn(),
}));

vi.mock('@/lib/profile-repository', () => ({
  fetchCurrentUserIdentity: vi.fn(),
}));

vi.mock('@/lib/statistics-repository', () => ({
  fetchUserStatistics: vi.fn(),
}));

describe('query option user scoping', () => {
  it('disables user-scoped queries when user id is empty', () => {
    expect(myPatternPreviewsQueryOptions('').enabled).toBe(false);
    expect(continueTutorialPreviewsQueryOptions('').enabled).toBe(false);
    expect(inProgressProjectsQueryOptions('').enabled).toBe(false);
    expect(savedProjectsQueryOptions('').enabled).toBe(false);
    expect(historyPreviewsQueryOptions('').enabled).toBe(false);
    expect(inventoryCollectionQueryOptions('').enabled).toBe(false);
    expect(inventoryVendorsQueryOptions('').enabled).toBe(false);
    expect(currentUserIdentityQueryOptions('').enabled).toBe(false);
    expect(userStatisticsQueryOptions('').enabled).toBe(false);
  });

  it('includes user ids in query keys to isolate cache entries', () => {
    const userA = 'user-a';
    const userB = 'user-b';

    expect(discoverQueryKeys.myPatternPreviews(userA)).not.toEqual(
      discoverQueryKeys.myPatternPreviews(userB),
    );
    expect(projectsQueryKeys.saved(userA)).not.toEqual(projectsQueryKeys.saved(userB));
    expect(historyQueryKeys.previews(userA)).not.toEqual(historyQueryKeys.previews(userB));
    expect(inventoryQueryKeys.collection(userA)).not.toEqual(
      inventoryQueryKeys.collection(userB),
    );
    expect(profileQueryKeys.identity(userA)).not.toEqual(profileQueryKeys.identity(userB));
    expect(statisticsQueryKeys.user(userA)).not.toEqual(statisticsQueryKeys.user(userB));
  });

  it('requires both user and inventory ids for inventory detail query', () => {
    expect(inventoryDetailQueryOptions('', '').enabled).toBe(false);
    expect(inventoryDetailQueryOptions('user-a', '').enabled).toBe(false);
    expect(inventoryDetailQueryOptions('', 'item-1').enabled).toBe(false);
    expect(inventoryDetailQueryOptions('user-a', 'item-1').enabled).toBe(true);
  });
});
