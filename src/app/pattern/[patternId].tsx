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
import { ConfirmationAlert } from '@/components/confirmation-alert';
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
import { useContentStateMutation } from '@/lib/content-state-mutation-hooks';
import { useAuth } from '@/providers/auth-provider';
import type { DetailAction, DetailActionId } from '@/types/detail-action';
import { theme } from '@/theme';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { resolvePatternDetailActions } from '@/utils/pattern-detail-actions';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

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
  const [restartConfirmation, setRestartConfirmation] = useState<
    'in-progress' | 'completed' | null
  >(null);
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
  const contentStateMutation = useContentStateMutation();
  const loadingActionId = useMemo<DetailActionId | null>(() => {
    if (!contentStateMutation.isPending || !contentStateMutation.variables) {
      return null;
    }

    switch (contentStateMutation.variables.action) {
      case 'remove-from-progress':
        return 'restart';
      case 'remove-saved':
      case 'save':
      case 'start':
      case 'restart':
      case 'complete':
        return contentStateMutation.variables.action;
    }
  }, [contentStateMutation.isPending, contentStateMutation.variables]);
  const disabledActionIds = useMemo(
    () => {
      if (!resolution.supported) {
        return [];
      }

      const disabled = new Set<DetailActionId>([
        'continue',
        'edit',
        'delete',
        'remix',
      ]);
      if (contentStateMutation.isPending) {
        resolution.actions.forEach((action) => {
          disabled.add(action.id);
        });
      }

      return Array.from(disabled);
    },
    [contentStateMutation.isPending, resolution],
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

  const runMutation = useCallback(
    async (
      action:
        | 'save'
        | 'remove-saved'
        | 'start'
        | 'restart'
        | 'remove-from-progress'
        | 'complete',
    ) => {
      if (!pattern || contentStateMutation.isPending) {
        return;
      }

      contentStateMutation.reset();
      await contentStateMutation.mutateAsync({
        action,
        contentId: pattern.patternId,
        kind: 'pattern',
        userId,
      });
    },
    [contentStateMutation, pattern, userId],
  );

  const handleAction = useCallback(
    (action: DetailAction) => {
      if (!pattern || contentStateMutation.isPending) {
        return;
      }

      switch (action.id) {
        case 'save':
          void runMutation('save');
          return;
        case 'remove-saved':
          void runMutation('remove-saved');
          return;
        case 'start':
          void runMutation('start');
          return;
        case 'complete':
          void runMutation('complete');
          return;
        case 'restart':
          if (pattern.status === 'in-progress') {
            setRestartConfirmation('in-progress');
          } else {
            setRestartConfirmation('completed');
          }
          return;
        default:
          return;
      }
    },
    [
      contentStateMutation.isPending,
      pattern,
      runMutation,
    ],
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
    <>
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
                  loadingActionId={loadingActionId}
                  onAction={handleAction}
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
              {getUserFacingErrorMessage(error, 'Unable to load pattern detail.')}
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
          <View style={styles.mainPage}>
            <ContentDetailPresentation
              contentType="Pattern"
              detail={pattern}
              layoutVariant={usesCompactPatternLayout ? 'compact-pattern' : 'standard'}
              onOpenRemixedPattern={openRemixedFromPattern}
              onOpenDescription={() => setPage('description')}
              onOpenReviews={() => setPage('reviews')}
              remixedFromPattern={remixedFromPattern}
            />
            {contentStateMutation.isPending ? (
              <AppText accessibilityLiveRegion="polite" style={styles.mutationMessage} variant="caption">
                Updating pattern…
              </AppText>
            ) : null}
            {contentStateMutation.isError ? (
              <AppText accessibilityLiveRegion="polite" style={styles.mutationError} variant="caption">
                Unable to update pattern state. Please try again.
              </AppText>
            ) : null}
          </View>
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
      <ConfirmationAlert
        actions={
          restartConfirmation === 'in-progress'
            ? [
                {
                  id: 'cancel',
                  label: 'Cancel',
                  onPress: () => setRestartConfirmation(null),
                },
                {
                  id: 'remove-from-progress',
                  label: 'Remove from In Progress',
                  onPress: async () => {
                    setRestartConfirmation(null);
                    await runMutation('remove-from-progress');
                  },
                  tone: 'destructive',
                },
                {
                  id: 'restart',
                  label: 'Restart from 0%',
                  onPress: async () => {
                    setRestartConfirmation(null);
                    await runMutation('restart');
                  },
                },
              ]
            : [
                {
                  id: 'cancel',
                  label: 'Cancel',
                  onPress: () => setRestartConfirmation(null),
                },
                {
                  id: 'restart',
                  label: 'Restart from 0%',
                  onPress: async () => {
                    setRestartConfirmation(null);
                    await runMutation('restart');
                  },
                },
              ]
        }
        description={
          restartConfirmation === 'in-progress'
            ? 'Choose how to restart this pattern.'
            : 'Restart from 0% and begin a new in-progress occurrence?'
        }
        onDismiss={() => setRestartConfirmation(null)}
        title="Restart"
        visible={restartConfirmation !== null}
      />
    </>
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
  mainPage: {
    flex: 1,
  },
  errorText: {
    textAlign: 'center',
  },
  mutationMessage: {
    paddingTop: theme.spacing[2],
    textAlign: 'center',
  },
  mutationError: {
    color: theme.colors.primaryAction,
    paddingTop: theme.spacing[2],
    textAlign: 'center',
  },
  retryButton: {
    minWidth: 140,
  },
});