import {
  updateCurrentUserProfile,
  validateProfileUsername,
} from '@/lib/profile-repository';

const { getUserMock, fromMock, storageFromMock } = vi.hoisted(() => {
  process.env.EXPO_PUBLIC_SUPABASE_PROFILE_AVATAR_BUCKET = 'profile-avatars';
  return {
    getUserMock: vi.fn(),
    fromMock: vi.fn(),
    storageFromMock: vi.fn(),
  };
});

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

type ProfileUpdateResult = {
  data: { username: string; avatar_path: string | null } | null;
  error: { code: string; message: string } | null;
};

function mockProfileUpdate(result: ProfileUpdateResult) {
  const single = vi.fn(async () => result);
  const select = vi.fn(() => ({ single }));
  const eq = vi.fn(() => ({ select }));
  const update = vi.fn(() => ({ eq }));

  fromMock.mockReturnValue({
    update,
  });

  return { update, eq, select, single };
}

describe('profile repository', () => {
  beforeEach(() => {
    getUserMock.mockReset();
    fromMock.mockReset();
    storageFromMock.mockReset();
    vi.unstubAllGlobals();
  });

  it('validates username format and length', () => {
    expect(validateProfileUsername('')).toBe('Choose a username.');
    expect(validateProfileUsername('ab')).toBe('Username must be 3 to 30 characters long.');
    expect(validateProfileUsername('name with spaces')).toBe(
      'Use only ASCII letters, numbers, underscores, and hyphens.',
    );
    expect(validateProfileUsername('Valid_Name-123')).toBeNull();
  });

  it('maps profile unique index collisions to username-taken', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    mockProfileUpdate({
      data: null,
      error: { code: '23505', message: 'duplicate key value violates unique constraint' },
    });

    const result = await updateCurrentUserProfile({
      userId: 'user-a',
      username: 'TakenName',
      currentAvatarPath: null,
      avatar: { kind: 'keep' },
    });

    expect(result).toEqual({ success: false, reason: 'username-taken' });
  });

  it('uploads replacement avatars and removes previous avatar paths after successful profile updates', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const upload = vi.fn(async () => ({ error: null }));
    const remove = vi.fn(async () => ({ data: [], error: null }));
    storageFromMock.mockReturnValue({
      upload,
      remove,
    });

    mockProfileUpdate({
      data: { username: 'UpdatedName', avatar_path: 'user-a/new-avatar.jpg' },
      error: null,
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer,
      })),
    );

    const result = await updateCurrentUserProfile({
      userId: 'user-a',
      username: 'UpdatedName',
      currentAvatarPath: 'user-a/old-avatar.jpg',
      avatar: {
        kind: 'upload',
        file: {
          uri: 'file:///avatar.jpg',
          mimeType: 'image/jpeg',
          fileSize: 1200,
        },
      },
    });

    expect(result.success).toBe(true);
    expect(upload).toHaveBeenCalledTimes(1);
    const firstUploadCall = upload.mock.calls.at(0) as unknown[] | undefined;
    const uploadPath = firstUploadCall?.[0];
    const uploadPayload = firstUploadCall?.[1];
    const uploadOptions = firstUploadCall?.[2] as { contentType?: string } | undefined;
    expect(typeof uploadPath).toBe('string');
    if (typeof uploadPath === 'string') {
      expect(uploadPath).toMatch(/^user-a\//);
    }
    expect(uploadPayload).toBeInstanceOf(Uint8Array);
    expect((uploadPayload as Uint8Array).byteLength).toBeGreaterThan(0);
    expect(uploadOptions?.contentType).toBe('image/jpeg');
    expect(remove).toHaveBeenCalledWith(['user-a/old-avatar.jpg']);
  });

  it('returns avatar-upload-failed when upload fails and keeps existing avatar unchanged', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const upload = vi.fn(async () => ({ error: { message: 'upload failed' } }));
    storageFromMock.mockReturnValue({
      upload,
      remove: vi.fn(async () => ({ data: [], error: null })),
    });
    const profileUpdate = mockProfileUpdate({
      data: { username: 'UpdatedName', avatar_path: null },
      error: null,
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer,
      })),
    );

    const result = await updateCurrentUserProfile({
      userId: 'user-a',
      username: 'UpdatedName',
      currentAvatarPath: 'user-a/existing-avatar.jpg',
      avatar: {
        kind: 'upload',
        file: {
          uri: 'file:///avatar.jpg',
          mimeType: 'image/jpeg',
          fileSize: 1200,
        },
      },
    });

    expect(result).toEqual({ success: false, reason: 'avatar-upload-failed' });
    expect(profileUpdate.update).not.toHaveBeenCalled();
    const remove = storageFromMock.mock.results[0]?.value?.remove as ReturnType<typeof vi.fn>;
    expect(remove).not.toHaveBeenCalled();
  });

  it('cleans up newly uploaded files when profile row updates fail', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const upload = vi.fn(async () => ({ error: null }));
    const remove = vi.fn(async () => ({ data: [], error: null }));
    storageFromMock.mockReturnValue({
      upload,
      remove,
    });

    mockProfileUpdate({
      data: null,
      error: { code: 'PGRST116', message: 'update failed' },
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer,
      })),
    );

    const result = await updateCurrentUserProfile({
      userId: 'user-a',
      username: 'UpdatedName',
      currentAvatarPath: null,
      avatar: {
        kind: 'upload',
        file: {
          uri: 'file:///avatar.jpg',
          mimeType: 'image/jpeg',
          fileSize: 1200,
        },
      },
    });

    expect(result).toEqual({ success: false, reason: 'profile-update-failed' });
    expect(remove).toHaveBeenCalledTimes(1);
    const firstRemoveCall = remove.mock.calls.at(0) as unknown[] | undefined;
    const cleanupPaths = firstRemoveCall?.[0];
    expect(Array.isArray(cleanupPaths)).toBe(true);
    if (Array.isArray(cleanupPaths)) {
      expect(cleanupPaths[0]).toMatch(/^user-a\//);
    }
  });

  it('uploads PNG and WebP files with their exact MIME contentType', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-a' } },
      error: null,
    });

    const upload = vi.fn(async () => ({ error: null }));
    const remove = vi.fn(async () => ({ data: [], error: null }));
    storageFromMock.mockReturnValue({
      upload,
      remove,
    });

    mockProfileUpdate({
      data: { username: 'UpdatedName', avatar_path: 'user-a/new-avatar.png' },
      error: null,
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        arrayBuffer: async () => new Uint8Array([10, 11, 12]).buffer,
      })),
    );

    const pngResult = await updateCurrentUserProfile({
      userId: 'user-a',
      username: 'UpdatedName',
      currentAvatarPath: null,
      avatar: {
        kind: 'upload',
        file: {
          uri: 'file:///avatar.png',
          mimeType: 'image/png',
          fileSize: 1400,
        },
      },
    });

    expect(pngResult.success).toBe(true);
    const firstPngUploadCall = upload.mock.calls.at(0) as unknown[] | undefined;
    const pngOptions = firstPngUploadCall?.[2] as { contentType?: string } | undefined;
    expect(pngOptions?.contentType).toBe('image/png');

    mockProfileUpdate({
      data: { username: 'UpdatedName', avatar_path: 'user-a/new-avatar.webp' },
      error: null,
    });

    const webpResult = await updateCurrentUserProfile({
      userId: 'user-a',
      username: 'UpdatedName',
      currentAvatarPath: null,
      avatar: {
        kind: 'upload',
        file: {
          uri: 'file:///avatar.webp',
          mimeType: 'image/webp',
          fileSize: 1400,
        },
      },
    });

    expect(webpResult.success).toBe(true);
    const firstWebpUploadCall = upload.mock.calls.at(1) as unknown[] | undefined;
    const webpOptions = firstWebpUploadCall?.[2] as { contentType?: string } | undefined;
    expect(webpOptions?.contentType).toBe('image/webp');
  });

  it('prevents cross-account updates when session user does not match requested scope', async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: 'user-b' } },
      error: null,
    });

    const result = await updateCurrentUserProfile({
      userId: 'user-a',
      username: 'UpdatedName',
      currentAvatarPath: null,
      avatar: { kind: 'keep' },
    });

    expect(result).toEqual({ success: false, reason: 'session-invalid' });
  });
});
