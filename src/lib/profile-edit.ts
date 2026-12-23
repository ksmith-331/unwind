import type { AvatarUploadInput } from '@/lib/profile-repository';

export type AvatarDraftState = {
  selectedAvatar: AvatarUploadInput | null;
  removedAvatar: boolean;
};

export type AvatarUpdateIntent =
  | { kind: 'keep' }
  | { kind: 'remove' }
  | { kind: 'upload'; file: AvatarUploadInput };

export function applyAvatarPickerSelection(
  current: AvatarDraftState,
  pickedAvatar: AvatarUploadInput | null,
): AvatarDraftState {
  if (!pickedAvatar) {
    return current;
  }

  return {
    selectedAvatar: pickedAvatar,
    removedAvatar: false,
  };
}

export function removeAvatarFromDraft(current: AvatarDraftState): AvatarDraftState {
  return {
    selectedAvatar: null,
    removedAvatar: true,
  };
}

export function hasUnsavedProfileChanges(params: {
  initialUsername: string;
  currentUsername: string;
  initialAvatarPath: string | null;
  selectedAvatar: AvatarUploadInput | null;
  removedAvatar: boolean;
}): boolean {
  const usernameChanged = params.initialUsername.trim() !== params.currentUsername.trim();
  const avatarChanged =
    params.selectedAvatar !== null ||
    (params.initialAvatarPath !== null && params.removedAvatar);

  return usernameChanged || avatarChanged;
}

export function buildAvatarUpdateIntent(params: {
  initialAvatarPath: string | null;
  selectedAvatar: AvatarUploadInput | null;
  removedAvatar: boolean;
}): AvatarUpdateIntent {
  if (params.selectedAvatar) {
    return { kind: 'upload', file: params.selectedAvatar };
  }

  if (params.initialAvatarPath !== null && params.removedAvatar) {
    return { kind: 'remove' };
  }

  return { kind: 'keep' };
}
