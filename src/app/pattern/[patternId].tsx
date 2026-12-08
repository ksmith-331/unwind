import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
import type { DetailAction } from '@/types/detail-action';
import { theme } from '@/theme';
import { patternDetails } from '@/mocks/pattern-details';
import {
  getMockContentKey,
  useMockContentState,
} from '@/mocks/content-state';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { resolvePatternDetailActions } from '@/utils/pattern-detail-actions';

type InternalPage = 'main' | 'description' | 'reviews';

export default function PatternDetailRoute() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { patternId } = useLocalSearchParams<{ patternId: string }>();
  const basePattern =
    typeof patternId === 'string' ? patternDetails[patternId] : undefined;
  const contentKey =
    typeof patternId === 'string'
      ? getMockContentKey('pattern', patternId)
      : '';
  const contentState = useMockContentState(
    (state) => state.contentStates[contentKey],
  );
  const setSaved = useMockContentState((state) => state.setSaved);
  const setProgress = useMockContentState((state) => state.setProgress);
  const pattern =
    basePattern && contentState
      ? { ...basePattern, ...contentState }
      : basePattern;
  const remixedFromPattern = pattern?.remixedFromPatternId
    ? patternDetails[pattern.remixedFromPatternId]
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

  const handleAction = useCallback(
    (
      action: DetailAction,
      closeAfterAnimation: CloseAfterAnimation,
    ) => {
      if (!pattern) {
        return;
      }

      if (action.id === 'save' || action.id === 'remove-saved') {
        setSaved('pattern', pattern.patternId, action.id === 'save');
      } else if (action.id === 'start') {
        setProgress('pattern', pattern.patternId, 'in-progress');
        closeAfterAnimation(() =>
          router.replace({
            pathname: '/workspace/pattern/[patternId]/track',
            params: { patternId: pattern.patternId },
          }),
        );
      } else if (action.id === 'continue') {
        closeAfterAnimation(() =>
          router.replace({
            pathname: '/workspace/pattern/[patternId]/track',
            params: { patternId: pattern.patternId },
          }),
        );
      } else if (action.id === 'edit') {
        closeAfterAnimation(() =>
          router.replace({
            pathname: '/workspace/pattern/[patternId]/edit',
            params: { patternId: pattern.patternId },
          }),
        );
      } else if (action.id === 'remix') {
        closeAfterAnimation(() =>
          router.replace({
            pathname: '/workspace/pattern/[patternId]/edit',
            params: {
              patternId: pattern.patternId,
              sourcePatternId: pattern.patternId,
              mode: 'remix',
            },
          }),
        );
      } else if (action.id === 'complete') {
        setProgress('pattern', pattern.patternId, 'completed');
      } else if (action.id === 'restart') {
        if (pattern.status === 'completed') {
          setProgress('pattern', pattern.patternId, 'in-progress');
        } else {
          Alert.alert(
            'Restart',
            'Restart from 0% and remain In Progress, or remove from In Progress and return to Not Started?',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Remove from In Progress',
                style: 'destructive',
                onPress: () =>
                  setProgress('pattern', pattern.patternId, 'not-started'),
              },
              {
                text: 'Restart from 0%',
                onPress: () =>
                  setProgress('pattern', pattern.patternId, 'in-progress'),
              },
            ],
            { cancelable: true },
          );
        }
      }
    },
    [pattern, setProgress, setSaved],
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
      ? pattern?.title ?? 'Pattern unavailable'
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
        page === 'main' && pattern && resolution.supported
          ? (closeAfterAnimation) => (
              <DetailActionBar
                actions={resolution.actions}
                onAction={(action) => handleAction(action, closeAfterAnimation)}
              />
            )
          : undefined
      }>
      {!pattern || !resolution.supported ? (
        <View style={styles.unavailable}>
          <AppText variant="body">
            {resolution.supported === false
              ? resolution.reason
              : 'This development build does not include this Pattern yet.'}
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
          <AppText variant="body">{pattern.description}</AppText>
        </ScrollView>
      ) : (
        <DetailReviewList reviews={pattern.reviews} />
      )}
    </DetailOverlayShell>
  );
}

const styles = StyleSheet.create({
  unavailable: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing[5],
  },
  internalContent: {
    paddingBottom: theme.spacing[5],
    paddingTop: theme.spacing[3],
  },
});