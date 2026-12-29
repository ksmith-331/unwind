import { SymbolView } from 'expo-symbols';
import { useState, type ComponentProps } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { REVIEW_IMAGE_ASPECT_RATIO } from '@/lib/review-editor';
import { RatingStars } from '@/components/rating-stars';
import type { Review } from '@/types/review';
import { theme } from '@/theme';

type DetailReviewListProps = {
  reviews: readonly Review[];
  onEditReview?: (review: Review) => void;
  onDeleteReview?: (review: Review) => void;
};

const REVIEW_IMAGE_FALLBACK: ComponentProps<typeof SymbolView>['name'] = {
  ios: 'photo',
  android: 'image',
  web: 'image',
};
const EDIT_ICON: ComponentProps<typeof SymbolView>['name'] = {
  ios: 'pencil',
  android: 'edit',
  web: 'edit',
};
const DELETE_ICON: ComponentProps<typeof SymbolView>['name'] = {
  ios: 'trash',
  android: 'delete',
  web: 'delete',
};

export function DetailReviewList({
  reviews,
  onEditReview,
  onDeleteReview,
}: DetailReviewListProps) {
  return (
    <ScrollView
      contentContainerStyle={styles.reviewList}
      showsVerticalScrollIndicator={false}>
      {reviews.map((review) => (
        <View key={review.reviewId} style={styles.reviewCard}>
          <View style={styles.reviewHeader}>
            <AppText style={styles.username} variant="bodySmallStrong">
              {review.username}
            </AppText>
            <AppText color="primaryText" variant="caption">
              {review.date}
            </AppText>
          </View>
          <RatingStars
            accessibilityLabel={`Rated ${review.rating} out of 5 stars`}
            rating={review.rating}
          />
          {review.text ? (
            <AppText style={styles.reviewText} variant="bodySmall">
              {review.text}
            </AppText>
          ) : null}
          {review.image ? <ReviewImagePreview image={review.image} /> : null}
          {review.isOwnedByCurrentUser ? (
            <View style={styles.ownerActions}>
              <Pressable
                accessibilityLabel="Edit review"
                accessibilityRole="button"
                onPress={() => onEditReview?.(review)}
                style={({ pressed }) => [styles.ownerAction, pressed && styles.pressed]}>
                <SymbolView
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  name={EDIT_ICON}
                  size={18}
                  tintColor={theme.colors.navigation}
                />
              </Pressable>
              <Pressable
                accessibilityLabel="Delete review"
                accessibilityRole="button"
                onPress={() => onDeleteReview?.(review)}
                style={({ pressed }) => [styles.ownerAction, pressed && styles.pressed]}>
                <SymbolView
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  name={DELETE_ICON}
                  size={18}
                  tintColor={theme.colors.primaryAction}
                />
              </Pressable>
            </View>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

function ReviewImagePreview({ image }: { image: NonNullable<Review['image']> }) {
  const [failedToLoad, setFailedToLoad] = useState(false);

  if (image.kind === 'fallback' || failedToLoad) {
    return (
      <View
        accessibilityLabel={image.accessibilityLabel}
        accessibilityRole="image"
        style={styles.reviewImageFallback}>
        <SymbolView
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          name={REVIEW_IMAGE_FALLBACK}
          size={24}
          tintColor={theme.colors.navigation}
        />
        <AppText color="primaryText" variant="caption">
          Photo preview unavailable
        </AppText>
      </View>
    );
  }

  return (
    <Image
      accessibilityLabel={image.accessibilityLabel}
      accessibilityRole="image"
      onError={() => setFailedToLoad(true)}
      source={{ uri: image.uri }}
      style={styles.reviewImage}
    />
  );
}

const styles = StyleSheet.create({
  reviewList: {
    gap: theme.spacing[4],
    paddingBottom: theme.spacing[5],
    paddingTop: theme.spacing[3],
  },
  reviewCard: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.medium,
    borderWidth: 1,
    gap: theme.spacing[2],
    padding: theme.spacing[4],
  },
  reviewHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  username: {
    flexShrink: 1,
    marginRight: theme.spacing[2],
  },
  reviewText: {
    lineHeight: 21,
  },
  reviewImageFallback: {
    alignItems: 'center',
    backgroundColor: theme.colors.mutedSurface,
    borderRadius: theme.radii.small,
    flexDirection: 'row',
    gap: theme.spacing[2],
    minHeight: 64,
    paddingHorizontal: theme.spacing[3],
  },
  reviewImage: {
    aspectRatio: REVIEW_IMAGE_ASPECT_RATIO,
    borderRadius: theme.radii.small,
    width: '100%',
  },
  ownerActions: {
    flexDirection: 'row',
    gap: theme.spacing[3],
  },
  ownerAction: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
    padding: theme.spacing[1],
  },
  pressed: {
    opacity: 0.65,
  },
});
