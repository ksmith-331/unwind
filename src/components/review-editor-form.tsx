import { Image, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { AppText, manropeFontFamilies } from '@/components/app-text';
import { REVIEW_IMAGE_ASPECT_RATIO } from '@/lib/review-editor';
import type { ReviewDraft } from '@/lib/review-editor';
import { theme } from '@/theme';

type ReviewEditorFormProps = {
  draft: ReviewDraft;
  submitLabel: string;
  isSubmitting: boolean;
  onSelectRating: (rating: number) => void;
  onChangeReviewText: (reviewText: string) => void;
  onPickImage: () => void;
  onRemoveImage: () => void;
  onSubmit: () => void;
};

export function ReviewEditorForm({
  draft,
  submitLabel,
  isSubmitting,
  onSelectRating,
  onChangeReviewText,
  onPickImage,
  onRemoveImage,
  onSubmit,
}: ReviewEditorFormProps) {
  return (
    <View style={styles.formCard}>
      <View style={styles.fieldGroup}>
        <AppText color="primaryText" variant="body">
          Rating <AppText variant="caption">(required)</AppText>
        </AppText>
        <View style={styles.ratingInput}>
          {Array.from({ length: 5 }, (_, index) => {
            const value = index + 1;
            const filled = (draft.rating ?? 0) >= value;
            return (
              <Pressable
                accessibilityLabel={`Set rating to ${value} stars`}
                accessibilityRole="button"
                key={value}
                onPress={() => onSelectRating(value)}
                style={({ pressed }) => [styles.ratingButton, pressed && styles.pressed]}>
                <AppText
                  color={filled ? 'highlight' : 'border'}
                  style={styles.ratingGlyph}
                  variant="heading2">
                  ★
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.fieldGroup}>
        <AppText color="primaryText" variant="body">
          Review
        </AppText>
        <View style={styles.textInputContainer}>
          <TextInput
            accessibilityLabel="Review"
            editable={!isSubmitting}
            multiline
            onChangeText={onChangeReviewText}
            placeholder="Review..."
            placeholderTextColor="#9BA5B7"
            style={styles.reviewInput}
            textAlignVertical="top"
            value={draft.reviewText}
          />
        </View>
      </View>

      <View style={styles.fieldGroup}>
        <AppText color="primaryText" variant="body">
          Image
        </AppText>
        <Pressable
          accessibilityLabel={draft.image ? 'Remove selected image' : 'Upload image'}
          accessibilityRole="button"
          disabled={isSubmitting}
          onPress={draft.image ? onRemoveImage : onPickImage}
          style={({ pressed }) => [
            styles.imageInput,
            pressed && styles.pressed,
          ]}>
          {draft.image ? (
            <Image
              accessibilityLabel="Selected review image preview"
              accessibilityRole="image"
              source={{ uri: draft.image.uri }}
              style={styles.imagePreview}
            />
          ) : null}
          <AppText color="primaryText" style={styles.imageActionText} variant="body">
            {draft.image ? 'Remove Image' : 'Upload Image'}
          </AppText>
        </Pressable>
      </View>

      <AppButton
        label={submitLabel}
        loading={isSubmitting}
        onPress={onSubmit}
        style={styles.submitButton}
        textColor="textOnDark"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  formCard: {
    ...theme.shadows.neutral,
    backgroundColor: theme.colors.surface,
    borderColor: '#D9D9D9',
    borderRadius: theme.radii.small,
    borderWidth: 1,
    gap: theme.spacing[5],
    paddingHorizontal: 21,
    paddingVertical: 23,
  },
  fieldGroup: {
    gap: theme.spacing[2],
  },
  ratingInput: {
    ...theme.shadows.neutral,
    backgroundColor: theme.colors.surface,
    borderColor: '#D9D9D9',
    borderRadius: theme.radii.small,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 85,
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[3],
  },
  ratingButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 40,
  },
  ratingGlyph: {
    lineHeight: 36,
    textAlign: 'center',
  },
  textInputContainer: {
    ...theme.shadows.neutral,
    backgroundColor: theme.colors.surface,
    borderColor: '#D9D9D9',
    borderRadius: theme.radii.small,
    borderWidth: 1,
    minHeight: 106,
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[3],
  },
  reviewInput: {
    color: theme.colors.primaryText,
    fontFamily: manropeFontFamilies.regular,
    fontSize: theme.typography.body.fontSize,
    minHeight: 82,
    padding: 0,
  },
  imageInput: {
    ...theme.shadows.neutral,
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderColor: '#D9D9D9',
    borderRadius: theme.radii.small,
    borderWidth: 1,
    gap: theme.spacing[2],
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: theme.spacing[2],
    paddingVertical: theme.spacing[2],
    minHeight: 136,
  },
  imagePreview: {
    aspectRatio: REVIEW_IMAGE_ASPECT_RATIO,
    borderRadius: theme.radii.small,
    width: '100%',
  },
  imageActionText: {
    textAlign: 'center',
  },
  submitButton: {
    backgroundColor: theme.colors.navigation,
    borderColor: theme.colors.navigation,
    minHeight: 40,
  },
  pressed: {
    opacity: 0.7,
  },
});
