import { supabase } from '@/lib/supabase';
import { normalizeReviewText } from '@/lib/review-editor';
import {
  createReviewImageStoragePath,
  inferReviewImageExtension,
  removeReviewImage,
  resolveReviewImageMimeType,
  uploadReviewImageFile,
  type ReviewImageUploadInput,
} from '@/lib/review-image-storage';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

type ReviewKind = 'pattern' | 'tutorial';

type CreateReviewInput = {
  userId: string;
  kind: ReviewKind;
  contentId: string;
  rating: number;
  reviewText: string;
  image: ReviewImageUploadInput | null;
};

type UpdateReviewInput = {
  userId: string;
  reviewId: string;
  rating: number;
  reviewText: string;
  imageUpdate: ReviewImageUpdate;
  existingImagePath: string | null;
};

type DeleteReviewInput = {
  userId: string;
  reviewId: string;
};

type ReviewImageUpdate =
  | { kind: 'keep' }
  | { kind: 'remove' }
  | { kind: 'upload'; file: ReviewImageUploadInput };

type ReviewMutationResult =
  | { success: true }
  | {
      success: false;
      reason:
        | 'image-upload-failed'
        | 'image-link-failed'
        | 'image-cleanup-failed'
        | 'review-not-found';
      reviewId?: string;
      message: string;
    };

type ReviewWriteRow = {
  id: string;
  image_path: string | null;
};

export async function createReview(input: CreateReviewInput): Promise<ReviewMutationResult> {
  const user = await requireAuthenticatedUser(input.userId);
  const reviewText = normalizeReviewText(input.reviewText);

  const { data: createdReview, error } = await supabase
    .from('reviews')
    .insert(
      input.kind === 'pattern'
        ? {
            user_id: user.id,
            pattern_id: input.contentId,
            tutorial_id: null,
            rating: input.rating,
            review_text: reviewText,
            image_path: null,
          }
        : {
            user_id: user.id,
            pattern_id: null,
            tutorial_id: input.contentId,
            rating: input.rating,
            review_text: reviewText,
            image_path: null,
          },
    )
    .select('id, image_path')
    .single();

  if (error) {
    throw new Error(`Failed to create review: ${error.message}`);
  }

  const review = createdReview as ReviewWriteRow;

  if (!input.image) {
    return { success: true };
  }

  const imageMutationResult = await attachUploadedReviewImage({
    userId: input.userId,
    reviewId: review.id,
    image: input.image,
    previousImagePath: null,
  });

  if (!imageMutationResult.success) {
    return {
      ...imageMutationResult,
      reviewId: review.id,
      message:
        imageMutationResult.reason === 'image-upload-failed'
          ? 'Review saved, but the image could not be uploaded. You can try adding the image again by editing this review.'
          : 'Review saved, but the image could not be linked. You can try adding the image again by editing this review.',
    };
  }

  return { success: true };
}

export async function updateReview(input: UpdateReviewInput): Promise<ReviewMutationResult> {
  await requireAuthenticatedUser(input.userId);

  if (input.imageUpdate.kind === 'upload') {
    const uploadResult = await attachUploadedReviewImage({
      userId: input.userId,
      reviewId: input.reviewId,
      image: input.imageUpdate.file,
      previousImagePath: input.existingImagePath,
      nextRating: input.rating,
      nextReviewText: input.reviewText,
    });

    if (uploadResult.success) {
      return { success: true };
    }

    if (uploadResult.reason === 'image-cleanup-failed') {
      return uploadResult;
    }

    return {
      ...uploadResult,
      message:
        uploadResult.reason === 'image-upload-failed'
          ? 'Unable to upload the selected image. Your existing review image and text were not changed.'
          : 'Unable to save the uploaded image. Your existing review image and text were not changed.',
    };
  }

  const { data, error } = await supabase
    .from('reviews')
    .update({
      rating: input.rating,
      review_text: normalizeReviewText(input.reviewText),
      image_path: input.imageUpdate.kind === 'remove' ? null : input.existingImagePath,
    })
    .eq('id', input.reviewId)
    .eq('user_id', input.userId)
    .select('id, image_path')
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to update review: ${error.message}`);
  }
  if (!data) {
    return {
      success: false,
      reason: 'review-not-found',
      message: 'Review update was not permitted for this account.',
    };
  }

  if (input.imageUpdate.kind === 'remove' && input.existingImagePath) {
    const cleanupResult = await removeReviewImage(input.existingImagePath);
    if (!cleanupResult.success) {
      return {
        success: false,
        reason: 'image-cleanup-failed',
        message: `Review updated, but we could not clean up the previous image file. ${cleanupResult.message}`,
      };
    }
  }

  return { success: true };
}

export async function deleteReview(input: DeleteReviewInput): Promise<ReviewMutationResult> {
  await requireAuthenticatedUser(input.userId);

  const { data: existingReview, error: existingReviewError } = await supabase
    .from('reviews')
    .select('id, image_path')
    .eq('id', input.reviewId)
    .eq('user_id', input.userId)
    .maybeSingle();

  if (existingReviewError) {
    throw new Error(`Failed to load review before deletion: ${existingReviewError.message}`);
  }
  if (!existingReview) {
    return {
      success: false,
      reason: 'review-not-found',
      message: 'Review deletion was not permitted for this account.',
    };
  }

  const { data, error } = await supabase
    .from('reviews')
    .delete()
    .eq('id', input.reviewId)
    .eq('user_id', input.userId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to delete review: ${error.message}`);
  }
  if (!data) {
    return {
      success: false,
      reason: 'review-not-found',
      message: 'Review deletion was not permitted for this account.',
    };
  }

  const imagePath = (existingReview as ReviewWriteRow).image_path;
  if (imagePath) {
    const cleanupResult = await removeReviewImage(imagePath);
    if (!cleanupResult.success) {
      return {
        success: false,
        reason: 'image-cleanup-failed',
        message: `Review deleted, but we could not clean up the associated image file. ${cleanupResult.message}`,
      };
    }
  }

  return { success: true };
}

async function attachUploadedReviewImage({
  userId,
  reviewId,
  image,
  previousImagePath,
  nextRating,
  nextReviewText,
}: {
  userId: string;
  reviewId: string;
  image: ReviewImageUploadInput;
  previousImagePath: string | null;
  nextRating?: number;
  nextReviewText?: string;
}): Promise<ReviewMutationResult> {
  const resolvedMimeType = resolveReviewImageMimeType(image);
  if (!resolvedMimeType) {
    return {
      success: false,
      reason: 'image-upload-failed',
      message: 'Please choose a JPEG, PNG, or WebP image for your review.',
    };
  }

  const extension = inferReviewImageExtension(resolvedMimeType, image.uri);
  const nextImagePath = createReviewImageStoragePath(userId, reviewId, extension);
  const uploadResult = await uploadReviewImageFile(nextImagePath, image);

  if (!uploadResult.success) {
    return {
      success: false,
      reason: 'image-upload-failed',
      message: 'Unable to upload the selected review image.',
    };
  }

  const updatePayload: {
    image_path: string;
    rating?: number;
    review_text?: string | null;
  } = {
    image_path: nextImagePath,
  };

  if (typeof nextRating === 'number') {
    updatePayload.rating = nextRating;
    updatePayload.review_text = normalizeReviewText(nextReviewText ?? '');
  }

  const { data, error } = await supabase
    .from('reviews')
    .update(updatePayload)
    .eq('id', reviewId)
    .eq('user_id', userId)
    .select('id, image_path')
    .maybeSingle();

  if (error || !data) {
    await removeReviewImage(nextImagePath);
    return {
      success: false,
      reason: 'image-link-failed',
      message: 'Unable to link the uploaded review image to this review.',
    };
  }

  if (previousImagePath && previousImagePath !== nextImagePath) {
    const cleanupResult = await removeReviewImage(previousImagePath);
    if (!cleanupResult.success) {
      return {
        success: false,
        reason: 'image-cleanup-failed',
        message: `Review updated, but we could not clean up the previous image file. ${cleanupResult.message}`,
      };
    }
  }

  return { success: true };
}

async function requireAuthenticatedUser(expectedUserId: string) {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw new Error(
      getUserFacingErrorMessage(
        error,
        'Unable to verify your session. Please try again.',
      ),
    );
  }

  if (!user || user.id !== expectedUserId) {
    throw new Error('Authenticated user does not match the requested user scope.');
  }

  return user;
}
