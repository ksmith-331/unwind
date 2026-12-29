import { resolveReviewImageForDisplay } from '@/lib/review-image-url';

const { createSignedUrlMock, storageFromMock } = vi.hoisted(() => ({
  createSignedUrlMock: vi.fn(),
  storageFromMock: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    storage: {
      from: storageFromMock,
    },
  },
}));

describe('review image signed URL resolver', () => {
  beforeEach(() => {
    createSignedUrlMock.mockReset();
    storageFromMock.mockReset();
    storageFromMock.mockReturnValue({
      createSignedUrl: createSignedUrlMock,
    });
  });

  it('returns undefined when review has no image path', async () => {
    expect(await resolveReviewImageForDisplay(null)).toBeUndefined();
    expect(storageFromMock).not.toHaveBeenCalled();
  });

  it('returns a URI image when signed URL resolution succeeds', async () => {
    createSignedUrlMock.mockResolvedValue({
      data: { signedUrl: 'https://signed-url.example/review.jpg' },
      error: null,
    });

    await expect(
      resolveReviewImageForDisplay('user-a/review-1/photo.jpg'),
    ).resolves.toEqual({
      kind: 'uri',
      accessibilityLabel: 'Review image',
      uri: 'https://signed-url.example/review.jpg',
    });
  });

  it('returns a fallback image when signed URL resolution fails', async () => {
    createSignedUrlMock.mockResolvedValue({
      data: null,
      error: { message: 'failed' },
    });

    await expect(
      resolveReviewImageForDisplay('user-a/review-1/photo.jpg'),
    ).resolves.toEqual({
      kind: 'fallback',
      accessibilityLabel: 'Review image unavailable',
    });
  });
});
