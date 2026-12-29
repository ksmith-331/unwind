import {
  createEmptyReviewDraft,
  getReviewImageValidationResult,
  hasUnsavedReviewChanges,
  normalizeReviewText,
  REVIEW_IMAGE_ASPECT_RATIO,
  REVIEW_IMAGE_CROP_ASPECT,
  resolveReviewImageMutationIntent,
  validateReviewDraftForSubmit,
} from '@/lib/review-editor';

describe('review editor helpers', () => {
  it('creates an empty draft state', () => {
    expect(createEmptyReviewDraft()).toEqual({
      rating: null,
      reviewText: '',
      image: null,
    });
  });

  it('detects unsaved changes for rating, text, and image updates', () => {
    const initial = createEmptyReviewDraft();
    expect(
      hasUnsavedReviewChanges(initial, {
        rating: 4,
        reviewText: '',
        image: null,
      }),
    ).toBe(true);
    expect(
      hasUnsavedReviewChanges(initial, {
        rating: null,
        reviewText: 'Nice tutorial',
        image: null,
      }),
    ).toBe(true);
    expect(
      hasUnsavedReviewChanges(initial, {
        rating: null,
        reviewText: '',
        image: { uri: 'file:///review.jpg', mimeType: 'image/jpeg', fileSize: 1024 },
      }),
    ).toBe(true);
  });

  it('normalizes optional review text', () => {
    expect(normalizeReviewText('')).toBeNull();
    expect(normalizeReviewText('   ')).toBeNull();
    expect(normalizeReviewText('  Great  ')).toBe('Great');
  });

  it('validates required rating while allowing optional text and image', () => {
    const emptyDraft = createEmptyReviewDraft();
    expect(validateReviewDraftForSubmit(emptyDraft)).toBe(
      'Please select a rating before submitting your review.',
    );

    expect(
      validateReviewDraftForSubmit({
        rating: 4,
        reviewText: '',
        image: null,
      }),
    ).toBeNull();
  });

  it('validates review image file type and size', () => {
    expect(
      getReviewImageValidationResult({
        uri: 'file:///photo.jpg',
        mimeType: 'image/jpeg',
        fileSize: 5 * 1024 * 1024 + 1,
      }),
    ).toEqual({
      code: 'file-too-large',
      message: 'Please choose an image smaller than 5 MB.',
    });

    expect(
      getReviewImageValidationResult({
        uri: 'file:///photo.gif',
        mimeType: 'image/gif',
        fileSize: 1024,
      }),
    ).toEqual({
      code: 'invalid-type',
      message: 'Please choose a JPEG, PNG, or WebP image for your review.',
    });
  });

  it('resolves edit image mutation intent for keep/remove/replace', () => {
    const initialImage = {
      uri: 'https://signed/image.jpg',
      mimeType: null,
      fileSize: null,
    } as const;

    expect(
      resolveReviewImageMutationIntent({
        existingImagePath: 'user/review/image.jpg',
        initialDraftImage: initialImage,
        currentDraftImage: initialImage,
      }),
    ).toEqual({ kind: 'keep' });

    expect(
      resolveReviewImageMutationIntent({
        existingImagePath: 'user/review/image.jpg',
        initialDraftImage: initialImage,
        currentDraftImage: null,
      }),
    ).toEqual({ kind: 'remove' });

    expect(
      resolveReviewImageMutationIntent({
        existingImagePath: 'user/review/image.jpg',
        initialDraftImage: initialImage,
        currentDraftImage: {
          uri: 'file:///new.jpg',
          mimeType: 'image/jpeg',
          fileSize: 1000,
        },
      }),
    ).toEqual({
      kind: 'upload',
      file: {
        uri: 'file:///new.jpg',
        mimeType: 'image/jpeg',
        fileSize: 1000,
      },
    });
  });

  it('uses the same aspect ratio for crop and display', () => {
    expect(REVIEW_IMAGE_CROP_ASPECT).toEqual([5, 4]);
    expect(REVIEW_IMAGE_ASPECT_RATIO).toBe(5 / 4);
  });
});
