import {
  applyAvatarPickerSelection,
  buildAvatarUpdateIntent,
  hasUnsavedProfileChanges,
  removeAvatarFromDraft,
} from '@/lib/profile-edit';

describe('profile edit helpers', () => {
  it('keeps avatar draft state unchanged when image picking is canceled', () => {
    const current = {
      selectedAvatar: null,
      removedAvatar: false,
    };

    const next = applyAvatarPickerSelection(current, null);
    expect(next).toEqual(current);
  });

  it('applies selected avatars to draft state', () => {
    const next = applyAvatarPickerSelection(
      { selectedAvatar: null, removedAvatar: true },
      {
        uri: 'file:///avatar.jpg',
        mimeType: 'image/jpeg',
        fileSize: 1200,
      },
    );

    expect(next.removedAvatar).toBe(false);
    expect(next.selectedAvatar?.uri).toBe('file:///avatar.jpg');
  });

  it('marks avatar removal in draft state', () => {
    const next = removeAvatarFromDraft({
      selectedAvatar: {
        uri: 'file:///avatar.jpg',
        mimeType: 'image/jpeg',
        fileSize: 1200,
      },
      removedAvatar: false,
    });

    expect(next).toEqual({
      selectedAvatar: null,
      removedAvatar: true,
    });
  });

  it('detects unsaved changes for username updates and avatar removal', () => {
    expect(
      hasUnsavedProfileChanges({
        initialUsername: 'Carly123',
        currentUsername: 'Carly123',
        initialAvatarPath: 'user-a/avatar.jpg',
        selectedAvatar: null,
        removedAvatar: true,
      }),
    ).toBe(true);

    expect(
      hasUnsavedProfileChanges({
        initialUsername: 'Carly123',
        currentUsername: 'UpdatedName',
        initialAvatarPath: null,
        selectedAvatar: null,
        removedAvatar: false,
      }),
    ).toBe(true);
  });

  it('builds keep, remove, and upload avatar update intents', () => {
    expect(
      buildAvatarUpdateIntent({
        initialAvatarPath: null,
        selectedAvatar: null,
        removedAvatar: false,
      }),
    ).toEqual({ kind: 'keep' });

    expect(
      buildAvatarUpdateIntent({
        initialAvatarPath: 'user-a/avatar.jpg',
        selectedAvatar: null,
        removedAvatar: true,
      }),
    ).toEqual({ kind: 'remove' });

    expect(
      buildAvatarUpdateIntent({
        initialAvatarPath: 'user-a/avatar.jpg',
        selectedAvatar: {
          uri: 'file:///avatar.jpg',
          mimeType: 'image/jpeg',
          fileSize: 1200,
        },
        removedAvatar: false,
      }),
    ).toEqual({
      kind: 'upload',
      file: {
        uri: 'file:///avatar.jpg',
        mimeType: 'image/jpeg',
        fileSize: 1200,
      },
    });
  });
});
