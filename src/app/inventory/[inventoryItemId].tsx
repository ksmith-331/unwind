import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { ConfirmationAlert } from '@/components/confirmation-alert';
import { DetailActionBar } from '@/components/detail-action-bar';
import {
  DetailOverlayShell,
  type CloseAfterAnimation,
} from '@/components/detail-overlay-shell';
import { InventoryDetailPresentation } from '@/components/inventory-detail-presentation';
import { NoticeAlert } from '@/components/notice-alert';
import { invalidateInventoryCaches } from '@/lib/inventory-cache';
import { deleteInventoryItem } from '@/lib/inventory-repository';
import { inventoryDetailQueryOptions } from '@/lib/inventory-queries';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';
import type { DetailAction } from '@/types/detail-action';
import type { InventoryDetail } from '@/types/inventory-detail';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { INVENTORY_DETAIL_ACTIONS } from '@/utils/inventory-detail-actions';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

type InternalPage = 'main' | 'notes' | 'restock';
const DELETE_INVENTORY_ITEM_DESCRIPTION =
  'Are you sure you’d like to permanently delete this inventory item? You will not be able to recover it later.';

export default function InventoryDetailRoute() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { inventoryItemId } = useLocalSearchParams<{
    inventoryItemId: string;
  }>();
  const { isAuthenticated, isDevelopmentBypass, isInitializing, user } = useAuth();
  const userId = user?.id ?? '';
  const normalizedInventoryItemId =
    typeof inventoryItemId === 'string' ? inventoryItemId : '';
  const isValidInventoryItemId = UUID_PATTERN.test(normalizedInventoryItemId);
  const isQueryEnabled =
    !isInitializing &&
    isAuthenticated &&
    !isDevelopmentBypass &&
    userId.length > 0 &&
    isValidInventoryItemId;
  const {
    data: inventoryItem,
    error,
    isError,
    isPending,
    refetch,
  } = useQuery({
    ...inventoryDetailQueryOptions(userId, normalizedInventoryItemId),
    enabled: isQueryEnabled,
  });
  const detail = useMemo<InventoryDetail | null>(() => {
    if (!inventoryItem) {
      return null;
    }

    const mediaItems = Array.isArray(inventoryItem.media) ? inventoryItem.media : [];

    return {
      inventoryItemId: inventoryItem.id,
      title: inventoryItem.name,
      brand: inventoryItem.brand,
      color: inventoryItem.color,
      type: inventoryItem.itemType,
      size: inventoryItem.size,
      sku: inventoryItem.sku,
      quantity: inventoryItem.quantity,
      unit: inventoryItem.unit,
      vendors: inventoryItem.vendorNames,
      imageUris: mediaItems
        .filter((mediaItem) => mediaItem.displayOrder > 0 && mediaItem.signedUrl)
        .map((mediaItem) => mediaItem.signedUrl as string),
      notes: inventoryItem.notes,
      restockPreview: 'Find a store near me . . .',
      restockDetails:
        'This restock reminder will help you find stores that may carry this item. Store search is not available yet.',
    };
  }, [inventoryItem]);
  const isLoadingDetail = isQueryEnabled && isPending;
  const detailErrorMessage =
    getUserFacingErrorMessage(error, 'Unable to load inventory details.');
  const [page, setPage] = useState<InternalPage>('main');
  const [inventoryItemToDelete, setInventoryItemToDelete] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ title: string; description: string } | null>(null);
  const [bodyHeight, setBodyHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const reduceMotion = useReducedMotion();
  const queryClient = useQueryClient();
  const maxCardHeight = height - Math.max(insets.top + theme.spacing[5], 48);
  const popupInternalWidth = Math.max(
    0,
    width - 2 * (theme.spacing[2] + theme.spacing[5]),
  );
  const pairedMediaHeight = popupInternalWidth / 2.69;
  const hasImages = Boolean(detail && detail.imageUris.length > 0);
  const preferredHeight =
    56 +
    theme.spacing[1] +
    (hasImages ? pairedMediaHeight + theme.spacing[3] : 0) +
    3 * theme.spacing[3] +
    128 +
    66 +
    86 +
    64 +
    64 +
    theme.spacing[3] +
    Math.max(insets.bottom, theme.spacing[4]);
  const title =
    page === 'main'
      ? detail?.title ?? (isLoadingDetail ? 'Loading inventory…' : 'Inventory unavailable')
      : page === 'notes'
        ? 'Notes'
        : 'Restock';

  const handleBack = useCallback(
    (closeAfterAnimation: CloseAfterAnimation) => {
      if (page === 'main') {
        closeAfterAnimation();
      } else {
        setPage('main');
      }
    },
    [page],
  );

  const deleteInventoryMutation = useMutation({
    mutationFn: async () => {
      if (!inventoryItemToDelete) {
        return;
      }

      const deleteResult = await deleteInventoryItem(userId, inventoryItemToDelete);
      if (!deleteResult.success) {
        setNotice({
          title: 'Delete Inventory Item',
          description: 'Inventory item is unavailable or not owned by this account.',
        });
        return;
      }

      await invalidateInventoryCaches(queryClient, userId, inventoryItemToDelete);
      setInventoryItemToDelete(null);
      router.dismissTo('/profile/library/inventory');
    },
  });
  const handleAction = useCallback(
    (action: DetailAction) => {
      if (!detail) {
        return;
      }

      if (action.id === 'duplicate') {
        router.push({
          pathname: '/inventory/create',
          params: { duplicateFromId: detail.inventoryItemId },
        });
        return;
      }

      if (action.id === 'edit') {
        router.push({
          pathname: '/inventory/edit/[inventoryItemId]',
          params: { inventoryItemId: detail.inventoryItemId },
        });
        return;
      }

      if (action.id === 'delete') {
        setInventoryItemToDelete(detail.inventoryItemId);
      }
    },
    [detail],
  );
  const scrollEnabled = contentHeight > bodyHeight + 1;
  const bodyContent = useMemo(() => {
    if (!isValidInventoryItemId) {
      return (
        <View style={styles.unavailable}>
          <AppText variant="body">
            Invalid inventory item ID.
          </AppText>
        </View>
      );
    }

    if (isLoadingDetail) {
      return (
        <View style={styles.unavailable}>
          <AppText variant="body">Loading inventory details…</AppText>
        </View>
      );
    }

    if (isError) {
      return (
        <View style={styles.unavailable}>
          <AppText accessibilityLiveRegion="polite" style={styles.errorText} variant="body">
            {detailErrorMessage}
          </AppText>
          <AppButton label="Retry" onPress={() => void refetch()} style={styles.retryButton} />
        </View>
      );
    }

    if (!detail) {
      return (
        <View style={styles.unavailable}>
          <AppText variant="body">
            Inventory item unavailable or not owned by this account.
          </AppText>
        </View>
      );
    }

    if (page === 'main') {
      return (
        <InventoryDetailPresentation
          detail={detail}
          onOpenNotes={() => setPage('notes')}
          onOpenRestock={() => setPage('restock')}
        />
      );
    }

    if (page === 'notes') {
      return (
        <View style={styles.internalContent}>
          <AppText variant="body">{detail.notes?.trim() || '-'}</AppText>
        </View>
      );
    }

    return (
      <View style={styles.internalContent}>
        <AppText variant="body">{detail.restockDetails}</AppText>
      </View>
    );
  }, [
    detail,
    detailErrorMessage,
    isError,
    isLoadingDetail,
    isValidInventoryItemId,
    page,
    refetch,
  ]);

  return (
    <>
      <DetailOverlayShell
      backAccessibilityLabel={
        page === 'main' ? 'Close inventory details' : 'Back to inventory details'
      }
      onBack={handleBack}
      onDismiss={() => router.dismiss()}
      preferredHeight={detail ? Math.min(preferredHeight, maxCardHeight) : 200}
      minimumHeight={maxCardHeight}
      reduceMotion={reduceMotion}
      title={title}
      actions={
        page === 'main' && detail
          ? () => (
              <DetailActionBar
                actions={INVENTORY_DETAIL_ACTIONS}
                onAction={handleAction}
              />
            )
          : undefined
      }>
      <ScrollView
        key={page}
        onContentSizeChange={(_width, nextHeight) => setContentHeight(nextHeight)}
        onLayout={(event) => setBodyHeight(event.nativeEvent.layout.height)}
        scrollEnabled={scrollEnabled}
        showsVerticalScrollIndicator={false}>
        {bodyContent}
      </ScrollView>
      </DetailOverlayShell>
      <ConfirmationAlert
        actions={[
          {
            id: 'delete-no',
            label: 'No',
            onPress: () => setInventoryItemToDelete(null),
          },
          {
            id: 'delete-yes',
            label: 'Yes',
            onPress: async () => {
              await deleteInventoryMutation.mutateAsync();
            },
          },
        ]}
        description={DELETE_INVENTORY_ITEM_DESCRIPTION}
        onDismiss={() => setInventoryItemToDelete(null)}
        title="Delete Inventory Item"
        visible={inventoryItemToDelete !== null}
      />
      <NoticeAlert
        description={notice?.description ?? ''}
        onAcknowledge={() => setNotice(null)}
        onDismiss={() => setNotice(null)}
        title={notice?.title ?? ''}
        visible={notice !== null}
      />
    </>
  );
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const styles = StyleSheet.create({
  unavailable: {
    alignItems: 'center',
    flex: 1,
    gap: theme.spacing[3],
    justifyContent: 'center',
    padding: theme.spacing[5],
  },
  errorText: {
    textAlign: 'center',
  },
  retryButton: {
    minWidth: 140,
  },
  internalContent: {
    gap: theme.spacing[4],
    paddingBottom: theme.spacing[5],
    paddingTop: theme.spacing[4],
  },
});