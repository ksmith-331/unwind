import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { DetailActionBar } from '@/components/detail-action-bar';
import {
  DetailOverlayShell,
  type CloseAfterAnimation,
} from '@/components/detail-overlay-shell';
import { InventoryDetailPresentation } from '@/components/inventory-detail-presentation';
import { inventoryDetailQueryOptions } from '@/lib/inventory-queries';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';
import type { DetailAction } from '@/types/detail-action';
import type { InventoryDetail } from '@/types/inventory-detail';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { INVENTORY_DETAIL_ACTIONS } from '@/utils/inventory-detail-actions';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

type InternalPage = 'main' | 'notes' | 'restock';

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
  const [bodyHeight, setBodyHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const reduceMotion = useReducedMotion();
  const maxCardHeight = height - Math.max(insets.top + theme.spacing[5], 48);
  const popupInternalWidth = Math.max(
    0,
    width - 2 * (theme.spacing[2] + theme.spacing[5]),
  );
  const pairedMediaHeight = popupInternalWidth / 2.69;
  const preferredHeight =
    56 +
    theme.spacing[1] +
    pairedMediaHeight +
    3 * theme.spacing[3] +
    128 +
    66 +
    136 +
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

  const handleAction = useCallback((_action: DetailAction) => undefined, []);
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
          <AppText variant="body">{detail.notes?.trim() || 'No notes added yet.'}</AppText>
        </View>
      );
    }

    return (
      <View style={styles.internalContent}>
        <AppText variant="body">{detail.restockDetails}</AppText>
      </View>
    );
  }, [detail, page]);

  return (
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