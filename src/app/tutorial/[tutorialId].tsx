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
import { ContentDetailPresentation } from '@/components/content-detail-presentation';
import { DetailActionBar } from '@/components/detail-action-bar';
import { DetailReviewList } from '@/components/detail-review-list';
import {
  DetailOverlayShell,
  type CloseAfterAnimation,
} from '@/components/detail-overlay-shell';
import { tutorialDetailContentQueryOptions } from '@/lib/content-detail-queries';
import { useContentStateMutation } from '@/lib/content-state-mutation-hooks';
import { useAuth } from '@/providers/auth-provider';
import type { DetailAction, DetailActionId } from '@/types/detail-action';
import { theme } from '@/theme';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { resolveTutorialDetailActions } from '@/utils/tutorial-detail-actions';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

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
  const [restartConfirmation, setRestartConfirmation] = useState<
    'in-progress' | 'completed' | null
  >(null);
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
      if (!tutorial || contentStateMutation.isPending) {
        return;
      }

      contentStateMutation.reset();
      await contentStateMutation.mutateAsync({
        action,
        contentId: tutorial.tutorialId,
        kind: 'tutorial',
        userId,
      });
    },
    [contentStateMutation, tutorial, userId],
  );

  const handleAction = useCallback(
    (action: DetailAction) => {
      if (!tutorial || contentStateMutation.isPending) {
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
          if (tutorial.status === 'in-progress') {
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
      runMutation,
      tutorial,
    ],
  );

  const title =
    page === 'main'
      ? tutorial?.title ?? (isLoadingTutorial ? 'Tutorial details' : 'Tutorial unavailable')
      : page === 'description'
        ? 'Description'
        : 'Reviews';

  return (
    <>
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
                  loadingActionId={loadingActionId}
                  onAction={handleAction}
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
              {getUserFacingErrorMessage(error, 'Unable to load tutorial detail.')}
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
          <View style={styles.mainPage}>
            <ContentDetailPresentation
              contentType="Tutorial"
              detail={{ ...tutorial, type: tutorialType }}
              onOpenDescription={() => setPage('description')}
              onOpenReviews={() => setPage('reviews')}
            />
            {contentStateMutation.isPending ? (
              <AppText accessibilityLiveRegion="polite" style={styles.mutationMessage} variant="caption">
                Updating tutorial…
              </AppText>
            ) : null}
            {contentStateMutation.isError ? (
              <AppText accessibilityLiveRegion="polite" style={styles.mutationError} variant="caption">
                Unable to update tutorial state. Please try again.
              </AppText>
            ) : null}
          </View>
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
            ? 'Choose how to restart this tutorial.'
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
