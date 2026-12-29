export type ReviewDraftImage = {
  uri: string;
  mimeType: string | null;
  fileSize: number | null;
};

export type ReviewDraft = {
  rating: number | null;
  reviewText: string;
  image: ReviewDraftImage | null;
};

export type ReviewImageValidationResult = {
  code: 'invalid-type' | 'file-too-large';
  message: string;
};

export type ReviewImageMutationIntent =
  | { kind: 'keep' }
  | { kind: 'remove' }
  | { kind: 'upload'; file: ReviewDraftImage };

export const REVIEW_IMAGE_CROP_ASPECT = [5, 4] as const;
export const REVIEW_IMAGE_ASPECT_RATIO =
  REVIEW_IMAGE_CROP_ASPECT[0] / REVIEW_IMAGE_CROP_ASPECT[1];

export function createEmptyReviewDraft(): ReviewDraft {
  return {
    rating: null,
    reviewText: '',
    image: null,
  };
}

export function hasUnsavedReviewChanges(
  initialDraft: ReviewDraft,
  currentDraft: ReviewDraft,
): boolean {
  return (
    initialDraft.rating !== currentDraft.rating ||
    initialDraft.reviewText !== currentDraft.reviewText ||
    initialDraft.image?.uri !== currentDraft.image?.uri
  );
}

export function normalizeReviewText(reviewText: string): string | null {
  const trimmed = reviewText.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function validateReviewDraftForSubmit(draft: ReviewDraft): string | null {
  if (draft.rating === null) {
    return 'Please select a rating before submitting your review.';
  }

  if (draft.rating < 1 || draft.rating > 5) {
    return 'Please choose a rating between 1 and 5.';
  }

  return null;
}

export function getReviewImageValidationResult(
  image: ReviewDraftImage,
): ReviewImageValidationResult | null {
  const normalizedMimeType = image.mimeType?.trim().toLowerCase() ?? null;
  const mimeTypeLooksSupported =
    normalizedMimeType === null ||
    normalizedMimeType === 'image/jpeg' ||
    normalizedMimeType === 'image/png' ||
    normalizedMimeType === 'image/webp';

  if (!mimeTypeLooksSupported) {
    return {
      code: 'invalid-type',
      message: 'Please choose a JPEG, PNG, or WebP image for your review.',
    };
  }

  if (image.fileSize !== null && image.fileSize > 5 * 1024 * 1024) {
    return {
      code: 'file-too-large',
      message: 'Please choose an image smaller than 5 MB.',
    };
  }

  return null;
}

export function resolveReviewImageMutationIntent(params: {
  existingImagePath: string | null;
  initialDraftImage: ReviewDraftImage | null;
  currentDraftImage: ReviewDraftImage | null;
}): ReviewImageMutationIntent {
  if (params.existingImagePath) {
    if (!params.currentDraftImage) {
      return { kind: 'remove' };
    }

    if (params.initialDraftImage?.uri === params.currentDraftImage.uri) {
      return { kind: 'keep' };
    }

    return { kind: 'upload', file: params.currentDraftImage };
  }

  if (!params.currentDraftImage) {
    return { kind: 'keep' };
  }

  return { kind: 'upload', file: params.currentDraftImage };
}
