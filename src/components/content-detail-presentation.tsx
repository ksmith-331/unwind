import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';
import { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';

import { AppText } from '@/components/app-text';
import { RatingStars } from '@/components/rating-stars';
import type { DifficultyLevel } from '@/types/pattern-preview';
import type { ContentMediaSource } from '@/types/content-media';
import type { PatternDetailStatus } from '@/types/pattern-detail';
import type { PublicationStatus } from '@/types/publication-status';
import type { Review } from '@/types/review';
import type { TutorialDetailStatus } from '@/types/tutorial-detail';
import { theme } from '@/theme';
import { getProgressColor } from '@/utils/progress-color';

type ContentDetailPresentationProps = {
  detail: {
    creator?: string;
    difficulty: DifficultyLevel;
    description: string;
    reviews: readonly Review[];
    aggregateRating: number;
    reviewCount: number;
    media: ContentMediaSource;
    isOwnedByCurrentUser: boolean;
    type?: string;
    status: PatternDetailStatus | TutorialDetailStatus;
    percentProgress?: number;
    publicationStatus?: PublicationStatus;
  };
  remixedFromPattern?: {
    patternId: string;
    title: string;
    creator?: string;
  };
  contentType: 'Pattern' | 'Tutorial';
  layoutVariant?: 'standard' | 'compact-pattern';
  onOpenRemixedPattern?: () => void;
  onOpenDescription: () => void;
  onOpenReviews: () => void;
};

const CHEVRON_ICON: ComponentProps<typeof SymbolView>['name'] = {
  ios: 'chevron.right',
  android: 'chevron_right',
  web: 'chevron_right',
};

const PUBLICATION_CHECK_ICON: ComponentProps<typeof SymbolView>['name'] = {
  ios: 'checkmark.circle',
  android: 'check_circle',
  web: 'check_circle',
};

export function ContentDetailPresentation({
  detail,
  remixedFromPattern,
  contentType,
  layoutVariant = 'standard',
  onOpenRemixedPattern,
  onOpenDescription,
  onOpenReviews,
}: ContentDetailPresentationProps) {
  const [bodyHeight, setBodyHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);

  const handleBodyLayout = (event: LayoutChangeEvent) => {
    setBodyHeight(event.nativeEvent.layout.height);
  };

  return (
    <ScrollView
      alwaysBounceVertical={false}
      bounces={false}
      contentContainerStyle={[
        styles.content,
        layoutVariant === 'compact-pattern' && styles.compactPatternContent,
      ]}
      onContentSizeChange={(_, height) => setContentHeight(height)}
      onLayout={handleBodyLayout}
      overScrollMode="never"
      scrollEnabled={contentHeight > bodyHeight + theme.spacing[2]}
      showsVerticalScrollIndicator={false}>
      <View
        accessibilityLabel={`${contentType} preview${
          detail.media === 'placeholder' ? ' placeholder' : ''
        }`}
        accessibilityRole="image"
        style={[
          styles.preview,
          contentType === 'Tutorial' && styles.tutorialPreview,
          layoutVariant === 'compact-pattern' && styles.compactPatternPreview,
        ]}>
        {detail.media === 'placeholder' ? (
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={styles.motif}>
            <View style={[styles.thread, styles.pinkThread]} />
            <View style={[styles.thread, styles.yellowThread]} />
            <View style={[styles.thread, styles.blueThread]} />
          </View>
        ) : (
          <Image
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            resizeMode="cover"
            source={detail.media}
            style={styles.previewImage}
          />
        )}
        {contentType === 'Pattern' &&
        detail.status === 'in-progress' &&
        detail.percentProgress !== undefined &&
        layoutVariant !== 'compact-pattern' ? (
          <View
            accessible
            accessibilityLabel={`Progress: ${detail.percentProgress}%`}
            style={[
              styles.progressBadge,
              {
                backgroundColor:
                  theme.colors[getProgressColor(detail.percentProgress)],
              },
            ]}>
            <AppText variant="bodySmallStrong">
              {detail.percentProgress}%
            </AppText>
          </View>
        ) : null}
      </View>

      <View
        style={[
          styles.metadataRow,
          layoutVariant === 'compact-pattern' && styles.compactPatternMetadataRow,
        ]}>
        <View style={styles.metadata}>
          {detail.creator && !detail.isOwnedByCurrentUser ? (
            <AppText variant="body">
              {contentType} By:{' '}
              <AppText color="primaryText">{detail.creator}</AppText>
            </AppText>
          ) : null}
          {detail.type ? (
            <AppText variant="body">
              Type: <AppText color="primaryText">{detail.type}</AppText>
            </AppText>
          ) : null}
          {remixedFromPattern && onOpenRemixedPattern ? (
            <RemixedFromPatternLink
              onPress={onOpenRemixedPattern}
              pattern={remixedFromPattern}
            />
          ) : null}
          <View
            accessible
            accessibilityLabel={`Difficulty: ${detail.difficulty} out of 3`}
            style={styles.difficultyRow}>
            <AppText variant="body">Difficulty:</AppText>
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={styles.difficultyDots}>
              {Array.from({ length: detail.difficulty }, (_, index) => (
                <View key={index} style={styles.difficultyDot} />
              ))}
            </View>
          </View>
          {detail.publicationStatus && detail.isOwnedByCurrentUser ? (
            <View
              accessible
              accessibilityLabel={`${contentType} Status: ${
                detail.publicationStatus === 'published' ? 'Published' : 'Draft'
              }`}
              style={styles.publicationStatusRow}>
              <AppText variant="body">
                {contentType} Status:{' '}
                <AppText color="primaryText">
                  {detail.publicationStatus === 'published'
                    ? 'Published'
                    : 'Draft'}
                </AppText>
              </AppText>
              {detail.publicationStatus === 'published' ? (
                <SymbolView
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  name={PUBLICATION_CHECK_ICON}
                  size={20}
                  tintColor={theme.colors.navigation}
                />
              ) : null}
            </View>
          ) : null}
        </View>
        {(contentType === 'Tutorial' || layoutVariant === 'compact-pattern') &&
        detail.status === 'in-progress' &&
        detail.percentProgress !== undefined ? (
          <View
            accessible
            accessibilityLabel={`Progress: ${detail.percentProgress}%`}
            style={[
              styles.progressBadge,
              contentType === 'Tutorial'
                ? styles.tutorialProgressBadge
                : styles.compactPatternProgressBadge,
              {
                backgroundColor:
                  theme.colors[getProgressColor(detail.percentProgress)],
              },
            ]}>
            <AppText variant="bodySmallStrong">
              {detail.percentProgress}%
            </AppText>
          </View>
        ) : null}
      </View>

      <Pressable
        accessibilityLabel="Description"
        accessibilityRole="button"
        onPress={onOpenDescription}
        style={({ pressed }) => [
          styles.previewRow,
          contentType === 'Tutorial' && styles.tutorialDescriptionRow,
          layoutVariant === 'compact-pattern' && styles.compactPatternDescriptionRow,
          pressed && styles.pressed,
        ]}>
        <View style={styles.rowCopy}>
          <AppText variant="bodySmallStrong">Description</AppText>
          <AppText numberOfLines={2} style={styles.descriptionPreview} variant="caption">
            {detail.description}
          </AppText>
        </View>
        <SymbolView
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          name={CHEVRON_ICON}
          size={18}
          tintColor={theme.colors.navigation}
        />
      </Pressable>

      <Pressable
        accessibilityLabel={`Rated ${detail.aggregateRating} out of 5 stars. Reviews, ${detail.reviewCount} reviews`}
        accessibilityRole="button"
        onPress={onOpenReviews}
        style={({ pressed }) => [
          styles.previewRow,
          contentType === 'Tutorial' && styles.tutorialReviewsRow,
          contentType === 'Tutorial' && styles.tutorialReviewsGap,
          layoutVariant === 'compact-pattern' && styles.compactPatternReviewsRow,
          pressed && styles.pressed,
        ]}>
        <View style={styles.rowCopy}>
          <AppText variant="bodySmallStrong">Reviews</AppText>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={styles.ratingSummary}>
            <RatingStars
              rating={detail.aggregateRating}
              size={
                contentType === 'Tutorial' || layoutVariant === 'compact-pattern'
                  ? 17.5
                  : 15
              }
            />
            <AppText style={styles.reviewCount} variant="caption">
              ({detail.reviewCount})
            </AppText>
          </View>
        </View>
        <SymbolView
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          name={CHEVRON_ICON}
          size={18}
          tintColor={theme.colors.navigation}
        />
      </Pressable>
    </ScrollView>
  );
}

export function RemixedFromPatternLink({
  pattern,
  onPress,
}: {
  pattern: { title: string; creator?: string };
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={`Remixed from ${pattern.title}${
        pattern.creator ? ` by ${pattern.creator}` : ''
      }`}
      accessibilityRole="button"
      onPress={onPress}>
      <AppText variant="body">
        Remixed From:{' '}
        <AppText color="primaryText">
          {pattern.title}
          {pattern.creator ? ` by ${pattern.creator}` : ''}
        </AppText>
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    gap: theme.spacing[5],
    paddingBottom: theme.spacing[5],
    paddingTop: theme.spacing[1],
  },
  compactPatternContent: {
    gap: 0,
  },
  preview: {
    alignItems: 'center',
    aspectRatio: 294 / 220,
    backgroundColor: theme.colors.mutedSurface,
    borderRadius: theme.radii.medium,
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
    width: '100%',
  },
  tutorialPreview: {
    aspectRatio: 294 / 230.588,
  },
  compactPatternPreview: {
    aspectRatio: 294 / 230.588,
    marginBottom: theme.spacing[4],
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
  metadataRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
  },
  progressBadge: {
    borderRadius: theme.radii.pill,
    left: theme.spacing[2],
    paddingHorizontal: theme.spacing[2],
    paddingVertical: theme.spacing[1],
    position: 'absolute',
    top: theme.spacing[2],
  },
  tutorialProgressBadge: {
    left: undefined,
    marginLeft: theme.spacing[2],
    position: 'relative',
    top: 0,
  },
  compactPatternMetadataRow: {
    marginBottom: theme.spacing[4],
  },
  compactPatternProgressBadge: {
    left: undefined,
    marginLeft: theme.spacing[2],
    marginTop: theme.spacing[2],
    position: 'relative',
    top: 0,
  },
  motif: {
    alignItems: 'center',
    gap: theme.spacing[3],
    justifyContent: 'center',
    transform: [{ rotate: '-32deg' }],
    width: '120%',
  },
  thread: {
    borderRadius: theme.radii.pill,
    height: 22,
    width: '100%',
  },
  pinkThread: {
    backgroundColor: theme.colors.primaryAction,
    width: '88%',
  },
  yellowThread: {
    backgroundColor: theme.colors.highlight,
  },
  blueThread: {
    backgroundColor: theme.colors.secondaryAction,
    width: '82%',
  },
  metadata: {
    flex: 1,
    gap: theme.spacing[1],
  },
  publicationStatusRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  difficultyRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing[1],
  },
  difficultyDots: {
    flexDirection: 'row',
    gap: theme.spacing[1],
  },
  difficultyDot: {
    backgroundColor: theme.colors.secondaryAction,
    borderRadius: theme.radii.pill,
    height: 12,
    width: 12,
  },
  previewRow: {
    ...theme.shadows.neutral,
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.medium,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 68,
    paddingHorizontal: theme.spacing[3],
    paddingVertical: theme.spacing[2],
  },
  tutorialDescriptionRow: {
    minHeight: 72,
  },
  compactPatternDescriptionRow: {
    marginBottom: theme.spacing[6],
    minHeight: 72,
  },
  tutorialReviewsRow: {
    minHeight: 49,
    paddingVertical: 5,
  },
  tutorialReviewsGap: {
    marginTop: theme.spacing[5],
  },
  compactPatternReviewsRow: {
    minHeight: 49,
    paddingVertical: 5,
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
  },
  descriptionPreview: {
    marginTop: theme.spacing[1],
  },
  ratingSummary: {
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: theme.spacing[1],
  },
  reviewCount: {
    marginLeft: theme.spacing[2],
  },
  pressed: {
    opacity: 0.75,
  },
});
