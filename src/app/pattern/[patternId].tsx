import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import {
  ContentDetailPresentation,
  RemixedFromPatternLink,
} from '@/components/content-detail-presentation';
import { DetailActionBar } from '@/components/detail-action-bar';
import { DetailReviewList } from '@/components/detail-review-list';
import {
  DetailOverlayShell,
  type CloseAfterAnimation,
} from '@/components/detail-overlay-shell';
import { patternDetailContentQueryOptions } from '@/lib/content-detail-queries';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { resolvePatternDetailActions } from '@/utils/pattern-detail-actions';

type InternalPage = 'main' | 'description' | 'reviews';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default function PatternDetailRoute() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { isAuthenticated, isDevelopmentBypass, isInitializing, user } = useAuth();
  const { patternId } = useLocalSearchParams<{ patternId: string }>();
  const userId = user?.id ?? '';
  const isValidPatternId = typeof patternId === 'string' && UUID_PATTERN.test(patternId);
  const isQueryEnabled =
    !isInitializing &&
    isAuthenticated &&
    !isDevelopmentBypass &&
    userId.length > 0 &&
    isValidPatternId;
  const {
    data,
    error,
    isError,
    isPending,
    refetch,
  } = useQuery({
    ...patternDetailContentQueryOptions(userId, isValidPatternId ? patternId : ''),
    enabled: isQueryEnabled,
  });
  const pattern = data?.detail;
  const remixedPatternId = pattern?.remixedFromPatternId ?? '';
  const {
    data: remixedPatternData,
  } = useQuery({
    ...patternDetailContentQueryOptions(userId, remixedPatternId),
    enabled: isQueryEnabled && remixedPatternId.length > 0,
  });
  const remixedFromPattern = remixedPatternData?.detail
    ? {
        patternId: remixedPatternData.detail.patternId,
        title: remixedPatternData.detail.title,
        creator: remixedPatternData.detail.creator,
      }
    : undefined;
  const [page, setPage] = useState<InternalPage>('main');
  const reduceMotion = useReducedMotion();
  const popupInternalWidth = Math.max(
    0,
    width - 2 * (theme.spacing[2] + theme.spacing[5]),
  );
  const usesCompactPatternLayout =
    pattern?.status === 'in-progress' ||
    (pattern?.status === 'not-started' && !pattern.isSaved);
  const previewHeight =
    popupInternalWidth * ((usesCompactPatternLayout ? 230.588 : 220) / 294);
  const preferredHeight =
    56 +
    theme.spacing[1] +
    previewHeight +
    3 * theme.spacing[5] +
    80 +
    (usesCompactPatternLayout ? 72 : 68) +
    (usesCompactPatternLayout ? 49 : 68) +
    theme.spacing[4] +
    theme.spacing[3] +
    64 +
    Math.max(insets.bottom, theme.spacing[4]);
  const maxCardHeight = height - Math.max(insets.top + theme.spacing[5], 48);
  const resolution = useMemo(
    () =>
      pattern
        ? resolvePatternDetailActions(pattern)
        : { supported: false as const, reason: 'Pattern detail is unavailable.' },
    [pattern],
  );
  const disabledActionIds = useMemo(
    () => resolution.supported ? resolution.actions.map((action) => action.id) : [],
    [resolution],
  );
  const isLoadingPattern = isQueryEnabled && isPending;
  const unavailableReason = !isValidPatternId
    ? 'Invalid pattern ID.'
    : isQueryEnabled
      ? 'Pattern detail is unavailable.'
      : 'Pattern detail is unavailable.';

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

  const openRemixedFromPattern = useCallback(() => {
    if (remixedFromPattern) {
      router.push({
        pathname: '/pattern/[patternId]',
        params: { patternId: remixedFromPattern.patternId },
      });
    }
  }, [remixedFromPattern]);

  const title =
    page === 'main'
      ? pattern?.title ?? (isLoadingPattern ? 'Pattern details' : 'Pattern unavailable')
      : page === 'description'
        ? 'Description'
        : 'Reviews';

  return (
    <DetailOverlayShell
      backAccessibilityLabel={
        page === 'main' ? 'Close pattern details' : 'Back to pattern details'
      }
      onBack={handleBack}
      onDismiss={() => router.dismiss()}
      preferredHeight={
        pattern ? Math.min(preferredHeight, maxCardHeight) : 200
      }
      minimumHeight={maxCardHeight}
      reduceMotion={reduceMotion}
      title={title}
      actions={
        page === 'main' && pattern && resolution.supported && resolution.actions.length > 0
          ? () => (
              <DetailActionBar
                actions={resolution.actions}
                disabledActionIds={disabledActionIds}
                onAction={() => {}}
              />
            )
          : undefined
      }>
      {isLoadingPattern ? (
        <View style={styles.unavailable}>
          <AppText accessibilityLiveRegion="polite" variant="body">
            Loading pattern…
          </AppText>
        </View>
      ) : isError ? (
        <View style={styles.unavailable}>
          <AppText accessibilityLiveRegion="polite" style={styles.errorText} variant="body">
            {error instanceof Error
              ? error.message
              : 'Unable to load pattern detail.'}
          </AppText>
          <AppButton label="Retry" onPress={() => void refetch()} style={styles.retryButton} />
        </View>
      ) : !pattern || !resolution.supported ? (
        <View style={styles.unavailable}>
          <AppText variant="body">
            {resolution.supported === false
              ? resolution.reason
              : unavailableReason}
          </AppText>
        </View>
      ) : page === 'main' ? (
        <ContentDetailPresentation
          contentType="Pattern"
          detail={pattern}
          layoutVariant={usesCompactPatternLayout ? 'compact-pattern' : 'standard'}
          onOpenRemixedPattern={openRemixedFromPattern}
          onOpenDescription={() => setPage('description')}
          onOpenReviews={() => setPage('reviews')}
          remixedFromPattern={remixedFromPattern}
        />
      ) : page === 'description' ? (
        <ScrollView
          contentContainerStyle={styles.internalContent}
          showsVerticalScrollIndicator={false}>
          {remixedFromPattern ? (
            <RemixedFromPatternLink
              onPress={openRemixedFromPattern}
              pattern={remixedFromPattern}
            />
          ) : null}
          <AppText variant="body">
            {pattern.description.trim().length > 0
              ? pattern.description
              : 'No description available.'}
          </AppText>
        </ScrollView>
      ) : (
        pattern.reviews.length > 0 ? (
          <DetailReviewList reviews={pattern.reviews} />
        ) : (
          <View style={styles.unavailable}>
            <AppText variant="body">No reviews available yet.</AppText>
          </View>
        )
      )}
    </DetailOverlayShell>
  );
}

const styles = StyleSheet.create({
  unavailable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing[5],
    rowGap: theme.spacing[3],
  },
  internalContent: {
    paddingBottom: theme.spacing[5],
    paddingTop: theme.spacing[3],
  },
  errorText: {
    textAlign: 'center',
  },
  retryButton: {
    minWidth: 140,
  },
});