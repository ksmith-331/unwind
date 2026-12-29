import { createReview, deleteReview, updateReview } from '@/lib/review-repository';

const { getUserMock, fromMock, storageFromMock, uploadMock, removeMock } = vi.hoisted(() => ({
  getUserMock: vi.fn(),
  fromMock: vi.fn(),
  storageFromMock: vi.fn(),
  uploadMock: vi.fn(),
  removeMock: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: getUserMock,
    },
    from: fromMock,
    storage: {
      from: storageFromMock,
    },
  },
}));

function createMutationBuilder(result: { data?: unknown; error: unknown }) {
  const builder = {
    insert: vi.fn(() => builder),
    update: vi.fn(() => builder),
    delete: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    select: vi.fn(() => builder),
    maybeSingle: vi.fn(async () => ({ data: result.data ?? null, error: result.error })),
    single: vi.fn(async () => ({ data: result.data ?? null, error: result.error })),
  };
  return builder;
}

function createStorageBuilder() {
  return {
    upload: uploadMock,
    remove: removeMock,
  };
}

describe('review repository', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    getUserMock.mockReset();
    fromMock.mockReset();
    storageFromMock.mockReset();
    uploadMock.mockReset();
    removeMock.mockReset();
    storageFromMock.mockReturnValue(createStorageBuilder());
    uploadMock.mockResolvedValue({ error: null });
    removeMock.mockResolvedValue({ error: null });
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(8),
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('creates pattern reviews without image uploads when no image is selected', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const builder = createMutationBuilder({
      data: { id: 'review-1', image_path: null },
      error: null,
    });
    fromMock.mockReturnValue(builder);

    const result = await createReview({
      userId: 'user-a',
      kind: 'pattern',
      contentId: 'pattern-1',
      rating: 5,
      reviewText: 'Great pattern',
      image: null,
    });

    expect(result).toEqual({ success: true });
    expect(fromMock).toHaveBeenCalledWith('reviews');
    expect(builder.insert).toHaveBeenCalledWith({
      user_id: 'user-a',
      pattern_id: 'pattern-1',
      tutorial_id: null,
      rating: 5,
      review_text: 'Great pattern',
      image_path: null,
    });
    expect(uploadMock).not.toHaveBeenCalled();
  });

  it('creates tutorial reviews and uploads a selected image', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const createBuilder = createMutationBuilder({
      data: { id: 'review-1', image_path: null },
      error: null,
    });
    const linkImageBuilder = createMutationBuilder({
      data: { id: 'review-1', image_path: 'user-a/review-1/image.webp' },
      error: null,
    });
    fromMock.mockReturnValueOnce(createBuilder).mockReturnValueOnce(linkImageBuilder);

    const result = await createReview({
      userId: 'user-a',
      kind: 'tutorial',
      contentId: 'tutorial-1',
      rating: 4,
      reviewText: '   ',
      image: {
        uri: 'file:///photo.webp',
        mimeType: 'image/webp',
        fileSize: 1024,
      },
    });

    expect(result).toEqual({ success: true });
    expect(createBuilder.insert).toHaveBeenCalledWith({
      user_id: 'user-a',
      pattern_id: null,
      tutorial_id: 'tutorial-1',
      rating: 4,
      review_text: null,
      image_path: null,
    });
    expect(uploadMock).toHaveBeenCalledTimes(1);
    expect(linkImageBuilder.update).toHaveBeenCalled();
  });

  it('returns a partial result when image upload fails after review creation', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const createBuilder = createMutationBuilder({
      data: { id: 'review-1', image_path: null },
      error: null,
    });
    fromMock.mockReturnValueOnce(createBuilder);
    uploadMock.mockResolvedValueOnce({ error: { message: 'storage failed' } });

    const result = await createReview({
      userId: 'user-a',
      kind: 'pattern',
      contentId: 'pattern-1',
      rating: 5,
      reviewText: '',
      image: {
        uri: 'file:///photo.jpg',
        mimeType: 'image/jpeg',
        fileSize: 1024,
      },
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.reason).toBe('image-upload-failed');
      expect(result.reviewId).toBe('review-1');
    }
  });

  it('cleans up uploaded file when linking image path fails', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const createBuilder = createMutationBuilder({
      data: { id: 'review-1', image_path: null },
      error: null,
    });
    const linkImageBuilder = createMutationBuilder({
      data: null,
      error: { message: 'link failed' },
    });
    fromMock.mockReturnValueOnce(createBuilder).mockReturnValueOnce(linkImageBuilder);

    const result = await createReview({
      userId: 'user-a',
      kind: 'pattern',
      contentId: 'pattern-1',
      rating: 5,
      reviewText: '',
      image: {
        uri: 'file:///photo.jpg',
        mimeType: 'image/jpeg',
        fileSize: 1024,
      },
    });

    expect(result.success).toBe(false);
    expect(removeMock).toHaveBeenCalledTimes(1);
  });

  it('replaces an existing image by uploading new and preserving old until update succeeds', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const updateBuilder = createMutationBuilder({
      data: { id: 'review-1', image_path: 'user-a/review-1/new.webp' },
      error: null,
    });
    fromMock.mockReturnValue(updateBuilder);

    const result = await updateReview({
      userId: 'user-a',
      reviewId: 'review-1',
      rating: 4,
      reviewText: 'Updated',
      existingImagePath: 'user-a/review-1/old.jpg',
      imageUpdate: {
        kind: 'upload',
        file: {
          uri: 'file:///new.webp',
          mimeType: 'image/webp',
          fileSize: 1200,
        },
      },
    });

    expect(result).toEqual({ success: true });
    expect(uploadMock).toHaveBeenCalledTimes(1);
    expect(removeMock).toHaveBeenCalledTimes(1);
    expect(fromMock).toHaveBeenCalledTimes(1);
    expect(updateBuilder.update).toHaveBeenCalled();
    expect(updateBuilder.insert).not.toHaveBeenCalled();
  });

  it('surfaces cleanup failure after replacement while preserving the new image path update', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const updateBuilder = createMutationBuilder({
      data: { id: 'review-1', image_path: 'user-a/review-1/new.webp' },
      error: null,
    });
    fromMock.mockReturnValue(updateBuilder);
    removeMock.mockResolvedValueOnce({ error: { message: 'cleanup failed' } });

    const result = await updateReview({
      userId: 'user-a',
      reviewId: 'review-1',
      rating: 4,
      reviewText: 'Updated',
      existingImagePath: 'user-a/review-1/old.jpg',
      imageUpdate: {
        kind: 'upload',
        file: {
          uri: 'file:///new.webp',
          mimeType: 'image/webp',
          fileSize: 1200,
        },
      },
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.reason).toBe('image-cleanup-failed');
      expect(result.message).toContain('cleanup failed');
    }
    expect(updateBuilder.update).toHaveBeenCalled();
  });

  it('adds an image to an existing review with no prior image', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const updateBuilder = createMutationBuilder({
      data: { id: 'review-1', image_path: 'user-a/review-1/new.webp' },
      error: null,
    });
    fromMock.mockReturnValue(updateBuilder);

    const result = await updateReview({
      userId: 'user-a',
      reviewId: 'review-1',
      rating: 4,
      reviewText: 'Updated',
      existingImagePath: null,
      imageUpdate: {
        kind: 'upload',
        file: {
          uri: 'file:///new.webp',
          mimeType: 'image/webp',
          fileSize: 1200,
        },
      },
    });

    expect(result).toEqual({ success: true });
    expect(uploadMock).toHaveBeenCalledTimes(1);
    expect(removeMock).not.toHaveBeenCalled();
  });

  it('preserves existing image when replacement upload fails', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });
    uploadMock.mockResolvedValueOnce({ error: { message: 'upload failed' } });

    const result = await updateReview({
      userId: 'user-a',
      reviewId: 'review-1',
      rating: 4,
      reviewText: 'Updated',
      existingImagePath: 'user-a/review-1/old.jpg',
      imageUpdate: {
        kind: 'upload',
        file: {
          uri: 'file:///new.webp',
          mimeType: 'image/webp',
          fileSize: 1200,
        },
      },
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.reason).toBe('image-upload-failed');
    }
    expect(fromMock).not.toHaveBeenCalledWith('reviews');
    expect(removeMock).not.toHaveBeenCalled();
  });

  it('removes review image and attempts cleanup after update', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const updateBuilder = createMutationBuilder({
      data: { id: 'review-1', image_path: null },
      error: null,
    });
    fromMock.mockReturnValue(updateBuilder);

    const result = await updateReview({
      userId: 'user-a',
      reviewId: 'review-1',
      rating: 3,
      reviewText: 'Updated',
      existingImagePath: 'user-a/review-1/old.jpg',
      imageUpdate: { kind: 'remove' },
    });

    expect(result).toEqual({ success: true });
    expect(updateBuilder.update).toHaveBeenCalledWith({
      rating: 3,
      review_text: 'Updated',
      image_path: null,
    });
    expect(removeMock).toHaveBeenCalledTimes(1);
  });

  it('deletes review and returns cleanup warning when image removal fails', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const selectBuilder = createMutationBuilder({
      data: { id: 'review-1', image_path: 'user-a/review-1/old.jpg' },
      error: null,
    });
    const deleteBuilder = createMutationBuilder({
      data: { id: 'review-1' },
      error: null,
    });
    fromMock.mockReturnValueOnce(selectBuilder).mockReturnValueOnce(deleteBuilder);
    removeMock.mockResolvedValueOnce({ error: { message: 'cleanup failed' } });

    const result = await deleteReview({
      userId: 'user-a',
      reviewId: 'review-1',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.reason).toBe('image-cleanup-failed');
    }
    expect(deleteBuilder.delete).toHaveBeenCalled();
  });

  it('deletes review and image when cleanup succeeds', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const selectBuilder = createMutationBuilder({
      data: { id: 'review-1', image_path: 'user-a/review-1/old.jpg' },
      error: null,
    });
    const deleteBuilder = createMutationBuilder({
      data: { id: 'review-1' },
      error: null,
    });
    fromMock.mockReturnValueOnce(selectBuilder).mockReturnValueOnce(deleteBuilder);

    const result = await deleteReview({
      userId: 'user-a',
      reviewId: 'review-1',
    });

    expect(result).toEqual({ success: true });
    expect(removeMock).toHaveBeenCalledTimes(1);
  });

  it('surfaces ownership restriction errors when no review row is returned', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const updateBuilder = createMutationBuilder({
      data: null,
      error: null,
    });
    const selectBuilder = createMutationBuilder({
      data: null,
      error: null,
    });
    fromMock.mockReturnValueOnce(updateBuilder).mockReturnValueOnce(selectBuilder);

    const updateResult = await updateReview({
      userId: 'user-a',
      reviewId: 'review-1',
      rating: 3,
      reviewText: '',
      existingImagePath: null,
      imageUpdate: { kind: 'keep' },
    });
    expect(updateResult.success).toBe(false);

    const deleteResult = await deleteReview({
      userId: 'user-a',
      reviewId: 'review-1',
    });
    expect(deleteResult.success).toBe(false);
    if (!deleteResult.success) {
      expect(deleteResult.reason).toBe('review-not-found');
    }
  });
});
