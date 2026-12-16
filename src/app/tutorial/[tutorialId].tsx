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
import { ContentDetailPresentation } from '@/components/content-detail-presentation';
import { DetailActionBar } from '@/components/detail-action-bar';
import { DetailReviewList } from '@/components/detail-review-list';
import {
  DetailOverlayShell,
  type CloseAfterAnimation,
} from '@/components/detail-overlay-shell';
import { tutorialDetailContentQueryOptions } from '@/lib/content-detail-queries';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { resolveTutorialDetailActions } from '@/utils/tutorial-detail-actions';

type InternalPage = 'main' | 'description' | 'reviews';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default function TutorialDetailRoute() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { isAuthenticated, isDevelopmentBypass, isInitializing, user } = useAuth();
  const { tutorialId } = useLocalSearchParams<{ tutorialId: string }>();
  const userId = user?.id ?? '';
  const isValidTutorialId = typeof tutorialId === 'string' && UUID_PATTERN.test(tutorialId);
  const isQueryEnabled =
    !isInitializing &&
    isAuthenticated &&
    !isDevelopmentBypass &&
    userId.length > 0 &&
    isValidTutorialId;
  const {
    data,
    error,
    isError,
    isPending,
    refetch,
  } = useQuery({
    ...tutorialDetailContentQueryOptions(userId, isValidTutorialId ? tutorialId : ''),
    enabled: isQueryEnabled,
  });
  const tutorial = data?.detail;
  const [page, setPage] = useState<InternalPage>('main');
  const reduceMotion = useReducedMotion();
  const popupInternalWidth = Math.max(
    0,
    width - 2 * (theme.spacing[2] + theme.spacing[5]),
  );
  const previewHeight = popupInternalWidth * (220 / 294);
  const preferredHeight =
    56 +
    theme.spacing[1] +
    previewHeight +
    3 * theme.spacing[5] +
    80 +
    68 +
    68 +
    theme.spacing[4] +
    theme.spacing[3] +
    64 +
    Math.max(insets.bottom, theme.spacing[4]);
  const maxCardHeight = height - Math.max(insets.top + theme.spacing[5], 48);
  const resolution = useMemo(
    () =>
      tutorial
        ? resolveTutorialDetailActions(tutorial)
        : {
            supported: false as const,
            reason: 'Tutorial detail is unavailable.',
          },
    [tutorial],
  );
  const disabledActionIds = useMemo(
    () => resolution.supported ? resolution.actions.map((action) => action.id) : [],
    [resolution],
  );
  const isLoadingTutorial = isQueryEnabled && isPending;
  const unavailableReason = !isValidTutorialId
    ? 'Invalid tutorial ID.'
    : isQueryEnabled
      ? 'Tutorial detail is unavailable.'
      : 'Tutorial detail is unavailable.';
  const tutorialType = data?.projectSubtype ?? data?.projectType ?? undefined;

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

  const title =
    page === 'main'
      ? tutorial?.title ?? (isLoadingTutorial ? 'Tutorial details' : 'Tutorial unavailable')
      : page === 'description'
        ? 'Description'
        : 'Reviews';

  return (
    <DetailOverlayShell
      backAccessibilityLabel={
        page === 'main' ? 'Close tutorial details' : 'Back to tutorial details'
      }
      onBack={handleBack}
      onDismiss={() => router.dismiss()}
      preferredHeight={
        tutorial ? Math.min(preferredHeight, maxCardHeight) : 200
      }
      minimumHeight={maxCardHeight}
      reduceMotion={reduceMotion}
      title={title}
      actions={
        page === 'main' && tutorial && resolution.supported && resolution.actions.length > 0
          ? () => (
              <DetailActionBar
                actions={resolution.actions}
                disabledActionIds={disabledActionIds}
                onAction={() => {}}
              />
            )
          : undefined
      }>
      {isLoadingTutorial ? (
        <View style={styles.unavailable}>
          <AppText accessibilityLiveRegion="polite" variant="body">
            Loading tutorial…
          </AppText>
        </View>
      ) : isError ? (
        <View style={styles.unavailable}>
          <AppText accessibilityLiveRegion="polite" style={styles.errorText} variant="body">
            {error instanceof Error
              ? error.message
              : 'Unable to load tutorial detail.'}
          </AppText>
          <AppButton label="Retry" onPress={() => void refetch()} style={styles.retryButton} />
        </View>
      ) : !tutorial || !resolution.supported ? (
        <View style={styles.unavailable}>
          <AppText variant="body">
            {resolution.supported === false
              ? resolution.reason
              : unavailableReason}
          </AppText>
        </View>
      ) : page === 'main' ? (
        <ContentDetailPresentation
          contentType="Tutorial"
          detail={{ ...tutorial, type: tutorialType }}
          onOpenDescription={() => setPage('description')}
          onOpenReviews={() => setPage('reviews')}
        />
      ) : page === 'description' ? (
        <ScrollView
          contentContainerStyle={styles.internalContent}
          showsVerticalScrollIndicator={false}>
          <AppText variant="body">
            {tutorial.description.trim().length > 0
              ? tutorial.description
              : 'No description available.'}
          </AppText>
        </ScrollView>
      ) : (
        tutorial.reviews.length > 0 ? (
          <DetailReviewList reviews={tutorial.reviews} />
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
