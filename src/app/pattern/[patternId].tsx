import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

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
import { NoticeAlert } from '@/components/notice-alert';
import { ReviewEditorForm } from '@/components/review-editor-form';
import { patternDetailContentQueryOptions } from '@/lib/content-detail-queries';
import { useContentStateMutation } from '@/lib/content-state-mutation-hooks';
import { invalidateReviewCaches } from '@/lib/review-cache';
import {
  createEmptyReviewDraft,
  hasUnsavedReviewChanges,
  REVIEW_IMAGE_CROP_ASPECT,
  resolveReviewImageMutationIntent,
  validateReviewDraftForSubmit,
  type ReviewDraft,
  type ReviewDraftImage,
} from '@/lib/review-editor';
import {
  validateReviewImageUploadInput,
} from '@/lib/review-image-storage';
import {
  createReview,
  deleteReview,
  updateReview,
} from '@/lib/review-repository';
import { useAuth } from '@/providers/auth-provider';
import type { DetailAction, DetailActionId } from '@/types/detail-action';
import type { Review } from '@/types/review';
import { theme } from '@/theme';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { resolvePatternDetailActions } from '@/utils/pattern-detail-actions';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

type InternalPage =
  | 'main'
  | 'description'
  | 'reviews'
  | 'create-review'
  | 'edit-review';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DELETE_REVIEW_DESCRIPTION =
  'Are you sure you’d like to permanently delete you review? You will not be able to recover it later.';
const EXIT_WITHOUT_SAVING_DESCRIPTION =
  'Are you sure you’d like to stop editing? All unsaved changes will be lost.';
const CREATE_REVIEW_ICON = {
  ios: 'plus',
  android: 'add',
  web: 'add',
} as const;

type PendingReviewExitTarget = 'reviews' | 'dismiss-overlay' | null;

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
  const [reviewDraft, setReviewDraft] = useState<ReviewDraft>(() =>
    createEmptyReviewDraft(),
  );
  const [initialReviewDraft, setInitialReviewDraft] = useState<ReviewDraft>(() =>
    createEmptyReviewDraft(),
  );
  const [reviewBeingEdited, setReviewBeingEdited] = useState<Review | null>(null);
  const [reviewToDelete, setReviewToDelete] = useState<Review | null>(null);
  const [showCompleteReviewPrompt, setShowCompleteReviewPrompt] = useState(false);
  const [showExitWithoutSavingAlert, setShowExitWithoutSavingAlert] = useState(false);
  const [pendingReviewExitTarget, setPendingReviewExitTarget] =
    useState<PendingReviewExitTarget>(null);
  const [notice, setNotice] = useState<{ title: string; description: string } | null>(null);
  const reduceMotion = useReducedMotion();
  const queryClient = useQueryClient();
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
  const isReviewDraftDirty = useMemo(
    () => hasUnsavedReviewChanges(initialReviewDraft, reviewDraft),
    [initialReviewDraft, reviewDraft],
  );
  const createReviewMutation = useMutation({
    mutationFn: createReview,
  });
  const updateReviewMutation = useMutation({
    mutationFn: updateReview,
  });
  const deleteReviewMutation = useMutation({
    mutationFn: deleteReview,
  });
  const isSavingReview = createReviewMutation.isPending || updateReviewMutation.isPending;
  const unavailableReason = !isValidPatternId
    ? 'Invalid pattern ID.'
    : isQueryEnabled
      ? 'Pattern detail is unavailable.'
      : 'Pattern detail is unavailable.';

  const resetReviewDraft = useCallback((nextDraft?: ReviewDraft) => {
    const draft = nextDraft ?? createEmptyReviewDraft();
    setInitialReviewDraft(draft);
    setReviewDraft(draft);
  }, []);

  const handleReviewImagePick = useCallback(async () => {
    const noticeTitle = page === 'edit-review' ? 'Edit Review' : 'Create Review';
    let pickerResult: {
      canceled: boolean;
      assets: {
        type?: string | null;
        uri: string;
        fileSize?: number;
        mimeType?: string | null;
      }[] | null;
    };
    try {
      const imagePicker = await import('expo-image-picker');
      pickerResult = await imagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [...REVIEW_IMAGE_CROP_ASPECT],
        quality: 0.72,
      });
    } catch {
      setNotice({
        title: noticeTitle,
        description:
          'Review image selection is unavailable in this Android build. Rebuild and reinstall the development build, then try again.',
      });
      return;
    }

    if (pickerResult.canceled) {
      return;
    }

    const asset = pickerResult.assets?.[0];
    if (!asset || asset.type !== 'image') {
      setNotice({
        title: noticeTitle,
        description: 'Please choose an image file for your review.',
      });
      return;
    }

    const image: ReviewDraftImage = {
      uri: asset.uri,
      mimeType: asset.mimeType?.toLowerCase() ?? null,
      fileSize: asset.fileSize ?? null,
    };
    const imageValidation = validateReviewImageUploadInput(image);
    if (imageValidation === 'file-too-large') {
      setNotice({
        title: noticeTitle,
        description: 'Please choose an image smaller than 5 MB.',
      });
      return;
    }
    if (imageValidation === 'invalid-type') {
      setNotice({
        title: noticeTitle,
        description: 'Please choose a JPEG, PNG, or WebP image for your review.',
      });
      return;
    }

    setReviewDraft((current) => ({ ...current, image }));
  }, [page]);

  const handleBack = useCallback(
    (closeAfterAnimation: CloseAfterAnimation) => {
      if (page === 'main') {
        closeAfterAnimation();
      } else if (page === 'create-review' || page === 'edit-review') {
        if (isReviewDraftDirty) {
          setPendingReviewExitTarget('reviews');
          setShowExitWithoutSavingAlert(true);
          return;
        }

        setReviewBeingEdited(null);
        resetReviewDraft();
        setPage('reviews');
      } else {
        setPage('main');
      }
    },
    [isReviewDraftDirty, page, resetReviewDraft],
  );

  const handleReviewScrimDismiss = useCallback(
    (closeAfterAnimation: CloseAfterAnimation) => {
      if (page === 'create-review' || page === 'edit-review') {
        if (isReviewDraftDirty) {
          setPendingReviewExitTarget('dismiss-overlay');
          setShowExitWithoutSavingAlert(true);
          return;
        }

        closeAfterAnimation();
        return;
      }

      closeAfterAnimation();
    },
    [isReviewDraftDirty, page],
  );

  const performReviewExit = useCallback(() => {
    if (pendingReviewExitTarget === 'dismiss-overlay') {
      setPendingReviewExitTarget(null);
      router.dismiss();
      return;
    }

    setPendingReviewExitTarget(null);
    resetReviewDraft();
    setReviewBeingEdited(null);
    setPage('reviews');
  }, [pendingReviewExitTarget, resetReviewDraft]);

  const openCreateReview = useCallback(() => {
    setReviewBeingEdited(null);
    resetReviewDraft();
    setPage('create-review');
  }, [resetReviewDraft]);

  const openEditReview = useCallback(
    (review: Review) => {
      const nextDraft: ReviewDraft = {
        rating: review.rating,
        reviewText: review.text ?? '',
        image: review.image?.kind === 'uri'
          ? { uri: review.image.uri, mimeType: null, fileSize: null }
          : null,
      };
      setReviewBeingEdited(review);
      resetReviewDraft(nextDraft);
      setPage('edit-review');
    },
    [resetReviewDraft],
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

  const completeAndPromptReview = useCallback(async () => {
    try {
      await runMutation('complete');
      setShowCompleteReviewPrompt(true);
    } catch {
      // Mutation error state is already surfaced in existing UI.
    }
  }, [runMutation]);

  const submitReview = useCallback(async () => {
    if (!pattern || isSavingReview) {
      return;
    }

    const validationError = validateReviewDraftForSubmit(reviewDraft);
    const rating = reviewDraft.rating;
    if (validationError || rating === null) {
      setNotice({
        title: page === 'edit-review' ? 'Edit Review' : 'Create Review',
        description: validationError ?? 'Please select a rating before submitting your review.',
      });
      return;
    }

    try {
      if (page === 'edit-review' && reviewBeingEdited) {
        const imageUpdate = resolveReviewImageMutationIntent({
          existingImagePath: reviewBeingEdited.imagePath ?? null,
          initialDraftImage: initialReviewDraft.image,
          currentDraftImage: reviewDraft.image,
        });
        const updateResult = await updateReviewMutation.mutateAsync({
          userId,
          reviewId: reviewBeingEdited.reviewId,
          rating,
          reviewText: reviewDraft.reviewText,
          imageUpdate,
          existingImagePath: reviewBeingEdited.imagePath ?? null,
        });
        if (!updateResult.success) {
          if (updateResult.reason === 'image-cleanup-failed') {
            await invalidateReviewCaches(queryClient, {
              userId,
              kind: 'pattern',
              contentId: pattern.patternId,
            });
            setNotice({
              title: 'Edit Review',
              description: updateResult.message,
            });
            resetReviewDraft();
            setReviewBeingEdited(null);
            setPage('reviews');
            return;
          }

          setNotice({
            title: 'Edit Review',
            description: updateResult.message,
          });
          return;
        }
      } else {
        const createResult = await createReviewMutation.mutateAsync({
          userId,
          kind: 'pattern',
          contentId: pattern.patternId,
          rating,
          reviewText: reviewDraft.reviewText,
          image: reviewDraft.image,
        });
        if (!createResult.success) {
          await invalidateReviewCaches(queryClient, {
            userId,
            kind: 'pattern',
            contentId: pattern.patternId,
          });
          setNotice({
            title: 'Create Review',
            description: createResult.message,
          });
          if (createResult.reviewId) {
            setReviewBeingEdited({
              reviewId: createResult.reviewId,
              userId,
              username: '',
              rating,
              text: reviewDraft.reviewText,
              date: '',
              imagePath: null,
              isOwnedByCurrentUser: true,
            });
            setInitialReviewDraft(reviewDraft);
            setPage('edit-review');
          }
          return;
        }
      }

      await invalidateReviewCaches(queryClient, {
        userId,
        kind: 'pattern',
        contentId: pattern.patternId,
      });

      setNotice({
        title: page === 'edit-review' ? 'Edit Review' : 'Create Review',
        description:
          page === 'edit-review'
            ? 'Your review was updated.'
            : 'Your review was submitted.',
      });
      resetReviewDraft();
      setReviewBeingEdited(null);
      setPage('reviews');
    } catch (reviewError) {
      setNotice({
        title: page === 'edit-review' ? 'Edit Review' : 'Create Review',
        description: getUserFacingErrorMessage(
          reviewError,
          'Unable to save your review. Please try again.',
        ),
      });
    }
  }, [
    createReviewMutation,
    initialReviewDraft,
    isSavingReview,
    page,
    pattern,
    queryClient,
    resetReviewDraft,
    reviewBeingEdited,
    reviewDraft,
    updateReviewMutation,
    userId,
  ]);

  const confirmDeleteReview = useCallback(async () => {
    if (!reviewToDelete || deleteReviewMutation.isPending || !pattern) {
      return;
    }

    try {
      const deleteResult = await deleteReviewMutation.mutateAsync({
        userId,
        reviewId: reviewToDelete.reviewId,
      });
      await invalidateReviewCaches(queryClient, {
        userId,
        kind: 'pattern',
        contentId: pattern.patternId,
      });
      if (!deleteResult.success) {
        setNotice({
          title: 'Delete Review',
          description: deleteResult.message,
        });
        setReviewToDelete(null);
        return;
      }
      setNotice({
        title: 'Delete Review',
        description: 'Your review was deleted.',
      });
      setReviewToDelete(null);
    } catch (reviewError) {
      setNotice({
        title: 'Delete Review',
        description: getUserFacingErrorMessage(
          reviewError,
          'Unable to delete your review. Please try again.',
        ),
      });
    }
  }, [deleteReviewMutation, pattern, queryClient, reviewToDelete, userId]);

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
          void completeAndPromptReview();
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
      completeAndPromptReview,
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
        : page === 'reviews'
          ? 'Reviews'
          : page === 'create-review'
            ? 'Create Review'
            : 'Edit Review';
  const headerRightAction = page === 'reviews'
    ? (
        <Pressable
          accessibilityLabel="Create review"
          accessibilityRole="button"
          onPress={openCreateReview}
          style={({ pressed }) => [styles.createReviewButton, pressed && styles.pressed]}>
          <SymbolView
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            name={CREATE_REVIEW_ICON}
            size={18}
            tintColor={theme.colors.navigation}
          />
        </Pressable>
      )
    : undefined;

  return (
    <>
      <DetailOverlayShell
        backAccessibilityLabel={
          page === 'main' ? 'Close pattern details' : 'Back to pattern details'
        }
        onBack={handleBack}
        onDismiss={() => router.dismiss()}
        onRequestDismiss={handleReviewScrimDismiss}
        preferredHeight={
          pattern ? Math.min(preferredHeight, maxCardHeight) : 200
        }
        minimumHeight={maxCardHeight}
        reduceMotion={reduceMotion}
        title={title}
        headerRightAction={headerRightAction}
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
        ) : page === 'reviews' ? (
          <View style={styles.reviewsPage}>
            {pattern.reviews.length > 0 ? (
              <DetailReviewList
                onDeleteReview={setReviewToDelete}
                onEditReview={openEditReview}
                reviews={pattern.reviews}
              />
            ) : (
              <View style={styles.unavailable}>
                <AppText variant="body">No reviews available yet.</AppText>
              </View>
            )}
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.internalContent} showsVerticalScrollIndicator={false}>
            <ReviewEditorForm
              draft={reviewDraft}
              isSubmitting={isSavingReview}
              onChangeReviewText={(value) => {
                setReviewDraft((current) => ({ ...current, reviewText: value }));
              }}
              onPickImage={() => {
                void handleReviewImagePick();
              }}
              onRemoveImage={() => {
                setReviewDraft((current) => ({ ...current, image: null }));
              }}
              onSelectRating={(rating) => {
                setReviewDraft((current) => ({ ...current, rating }));
              }}
              onSubmit={() => {
                void submitReview();
              }}
              submitLabel={page === 'edit-review' ? 'Update Review' : 'Submit Review'}
            />
          </ScrollView>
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
      <ConfirmationAlert
        actions={[
          {
            id: 'delete-review',
            label: 'Yes',
            loading: deleteReviewMutation.isPending,
            onPress: async () => {
              await confirmDeleteReview();
            },
          },
          {
            id: 'cancel-delete-review',
            label: 'No',
            onPress: () => setReviewToDelete(null),
          },
        ]}
        description={DELETE_REVIEW_DESCRIPTION}
        onDismiss={() => setReviewToDelete(null)}
        title="Delete Review"
        visible={reviewToDelete !== null}
      />
      <ConfirmationAlert
        actions={[
          {
            id: 'confirm-complete-review-prompt',
            label: 'Yes',
            onPress: () => {
              setShowCompleteReviewPrompt(false);
              openCreateReview();
            },
          },
          {
            id: 'cancel-complete-review-prompt',
            label: 'No',
            onPress: () => setShowCompleteReviewPrompt(false),
          },
        ]}
        description="Would you like to leave a review for this completed pattern?"
        onDismiss={() => setShowCompleteReviewPrompt(false)}
        title="Leave a Review?"
        visible={showCompleteReviewPrompt}
      />
      <ConfirmationAlert
        actions={[
          {
            id: 'confirm-exit-without-saving',
            label: 'Yes',
            onPress: () => {
              setShowExitWithoutSavingAlert(false);
              performReviewExit();
            },
          },
          {
            id: 'cancel-exit-without-saving',
            label: 'No',
            onPress: () => {
              setPendingReviewExitTarget(null);
              setShowExitWithoutSavingAlert(false);
            },
          },
        ]}
        description={EXIT_WITHOUT_SAVING_DESCRIPTION}
        onDismiss={() => {
          setPendingReviewExitTarget(null);
          setShowExitWithoutSavingAlert(false);
        }}
        title="Exit Without Saving"
        visible={showExitWithoutSavingAlert}
      />
      <NoticeAlert
        description={notice?.description ?? ''}
        onAcknowledge={() => setNotice(null)}
        title={notice?.title ?? 'Review'}
        visible={notice !== null}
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
  reviewsPage: {
    flex: 1,
  },
  createReviewButton: {
    alignItems: 'center',
    borderRadius: theme.radii.medium,
    height: 48,
    justifyContent: 'center',
    width: 48,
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
  pressed: {
    opacity: 0.7,
  },
});