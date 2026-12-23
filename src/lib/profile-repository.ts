import { supabase } from '@/lib/supabase';
import type { Tables } from '@/types/database.types';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

type ProfileRow = Pick<Tables<'profiles'>, 'id' | 'username' | 'avatar_path' | 'is_anonymized'>;

export type CurrentUserIdentity = {
  username: string;
  email: string;
  avatarUrl: string | null;
  avatarPath: string | null;
  isAnonymized: boolean;
};

export type AvatarUploadInput = {
  uri: string;
  mimeType: string | null;
  fileSize: number | null;
};

type ProfileAvatarUpdate =
  | { kind: 'keep' }
  | { kind: 'remove' }
  | { kind: 'upload'; file: AvatarUploadInput };

export type UpdateCurrentUserProfileInput = {
  userId: string;
  username: string;
  currentAvatarPath: string | null;
  avatar: ProfileAvatarUpdate;
};

export type UpdateCurrentUserProfileResult =
  | { success: true; username: string; avatarPath: string | null }
  | {
      success: false;
      reason:
        | 'username-invalid'
        | 'username-taken'
        | 'avatar-config-missing'
        | 'avatar-file-invalid'
        | 'avatar-file-too-large'
        | 'avatar-upload-failed'
        | 'profile-update-failed'
        | 'session-invalid'
        | 'unexpected';
    };

const ANONYMOUS_USERNAME = 'Anonymous User';
const PROFILE_AVATAR_STORAGE_BUCKET =
  process.env.EXPO_PUBLIC_SUPABASE_PROFILE_AVATAR_BUCKET?.trim() ?? '';
const PROFILE_USERNAME_PATTERN = /^[A-Za-z0-9_-]+$/;
const PROFILE_USERNAME_MIN_LENGTH = 3;
const PROFILE_USERNAME_MAX_LENGTH = 30;
const AVATAR_MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

const SUPPORTED_AVATAR_MIME_TYPES = {
  'image/jpeg': 'image/jpeg',
  'image/png': 'image/png',
  'image/webp': 'image/webp',
} as const;

type SupportedAvatarMimeType = keyof typeof SUPPORTED_AVATAR_MIME_TYPES;

export function normalizeProfileUsername(value: string): string {
  return value.trim();
}

export function validateProfileUsername(value: string): string | null {
  const normalized = normalizeProfileUsername(value);
  if (!normalized) {
    return 'Choose a username.';
  }

  if (
    normalized.length < PROFILE_USERNAME_MIN_LENGTH ||
    normalized.length > PROFILE_USERNAME_MAX_LENGTH
  ) {
    return 'Username must be 3 to 30 characters long.';
  }

  if (!PROFILE_USERNAME_PATTERN.test(normalized)) {
    return 'Use only ASCII letters, numbers, underscores, and hyphens.';
  }

  return null;
}

export async function fetchCurrentUserIdentity(
  userId: string,
): Promise<CurrentUserIdentity | null> {
  const user = await requireAuthenticatedUser(userId);

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, username, avatar_path, is_anonymized')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load profile identity: ${error.message}`);
  }

  if (!profile) {
    return null;
  }

  const profileRow = profile as ProfileRow;
  const isAnonymized = profileRow.is_anonymized;
  const username = isAnonymized ? ANONYMOUS_USERNAME : profileRow.username;
  const avatarPath = isAnonymized ? null : profileRow.avatar_path;
  const avatarUrl = await resolveAvatarUrl(avatarPath);

  return {
    username,
    email: user.email ?? '',
    avatarUrl,
    avatarPath,
    isAnonymized,
  };
}

export async function updateCurrentUserProfile(
  input: UpdateCurrentUserProfileInput,
): Promise<UpdateCurrentUserProfileResult> {
  const usernameError = validateProfileUsername(input.username);
  if (usernameError) {
    return { success: false, reason: 'username-invalid' };
  }

  try {
    const user = await requireAuthenticatedUser(input.userId);
    const normalizedUsername = normalizeProfileUsername(input.username);

    if (
      (input.avatar.kind === 'upload' || input.avatar.kind === 'remove') &&
      PROFILE_AVATAR_STORAGE_BUCKET.length === 0
    ) {
      return { success: false, reason: 'avatar-config-missing' };
    }

    if (input.avatar.kind === 'upload') {
      const avatarMimeType = resolveAvatarMimeType(input.avatar.file);
      if (!isValidAvatarUpload(input.avatar.file, avatarMimeType)) {
        return { success: false, reason: 'avatar-file-invalid' };
      }
      if (
        input.avatar.file.fileSize !== null &&
        input.avatar.file.fileSize > AVATAR_MAX_FILE_SIZE_BYTES
      ) {
        return { success: false, reason: 'avatar-file-too-large' };
      }
    }

    let uploadedAvatarPath: string | null = null;
    let nextAvatarPath = input.currentAvatarPath;

    if (input.avatar.kind === 'remove') {
      nextAvatarPath = null;
    } else if (input.avatar.kind === 'upload') {
      const avatarMimeType = resolveAvatarMimeType(input.avatar.file);
      if (!avatarMimeType) {
        return { success: false, reason: 'avatar-file-invalid' };
      }
      const avatarExtension = inferAvatarExtension(
        avatarMimeType,
        input.avatar.file.uri,
      );
      const avatarStoragePath = createAvatarStoragePath(user.id, avatarExtension);
      const uploadResult = await uploadAvatarFile(
        PROFILE_AVATAR_STORAGE_BUCKET,
        avatarStoragePath,
        input.avatar.file.uri,
        avatarMimeType,
      );
      if (!uploadResult.success) {
        return { success: false, reason: 'avatar-upload-failed' };
      }

      uploadedAvatarPath = avatarStoragePath;
      nextAvatarPath = avatarStoragePath;
    }

    const { data: updatedProfile, error } = await supabase
      .from('profiles')
      .update({
        username: normalizedUsername,
        avatar_path: nextAvatarPath,
      })
      .eq('id', user.id)
      .select('username, avatar_path')
      .single();

    if (error) {
      if (uploadedAvatarPath) {
        await removeAvatarFiles(PROFILE_AVATAR_STORAGE_BUCKET, [uploadedAvatarPath]);
      }
      if (error.code === '23505') {
        return { success: false, reason: 'username-taken' };
      }
      if (isSessionInvalidErrorCode(error.code)) {
        return { success: false, reason: 'session-invalid' };
      }

      return { success: false, reason: 'profile-update-failed' };
    }

    const previousAvatarPath = input.currentAvatarPath;
    const shouldDeletePreviousAvatar =
      typeof previousAvatarPath === 'string' &&
      previousAvatarPath.length > 0 &&
      previousAvatarPath !== updatedProfile.avatar_path;
    if (shouldDeletePreviousAvatar) {
      await removeAvatarFiles(PROFILE_AVATAR_STORAGE_BUCKET, [previousAvatarPath]);
    }

    return {
      success: true,
      username: updatedProfile.username,
      avatarPath: updatedProfile.avatar_path,
    };
  } catch (error) {
    if (isSessionScopeError(error)) {
      return { success: false, reason: 'session-invalid' };
    }

    return { success: false, reason: 'unexpected' };
  }
}

async function resolveAvatarUrl(avatarPath: string | null): Promise<string | null> {
  if (!avatarPath || PROFILE_AVATAR_STORAGE_BUCKET.length === 0) {
    return null;
  }

  const { data, error } = await supabase.storage
    .from(PROFILE_AVATAR_STORAGE_BUCKET)
    .createSignedUrl(avatarPath, 60 * 60);

  if (error) {
    throw new Error(`Failed to resolve profile avatar: ${error.message}`);
  }

  return data.signedUrl;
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

function normalizeAvatarMimeType(mimeType: string | null): string | null {
  const normalized = mimeType?.trim().toLowerCase();
  if (!normalized) {
    return null;
  }

  return normalized;
}

function resolveAvatarMimeType(file: AvatarUploadInput): SupportedAvatarMimeType | null {
  const normalizedMimeType = normalizeAvatarMimeType(file.mimeType);
  if (normalizedMimeType) {
    if (normalizedMimeType in SUPPORTED_AVATAR_MIME_TYPES) {
      return normalizedMimeType as SupportedAvatarMimeType;
    }
    return null;
  }

  const fileExtensionMatch = file.uri.match(/\.([a-z0-9]+)(?:$|\?)/i);
  const extension = fileExtensionMatch?.[1]?.toLowerCase();
  if (extension === 'jpg' || extension === 'jpeg') {
    return 'image/jpeg';
  }
  if (extension === 'png') {
    return 'image/png';
  }
  if (extension === 'webp') {
    return 'image/webp';
  }

  return null;
}

function isValidAvatarUpload(
  file: AvatarUploadInput,
  mimeType: SupportedAvatarMimeType | null,
): boolean {
  if (!mimeType) {
    return false;
  }

  return file.uri.trim().length > 0;
}

function inferAvatarExtension(mimeType: SupportedAvatarMimeType, uri: string): string {
  if (mimeType === 'image/png') {
    return 'png';
  }
  if (mimeType === 'image/webp') {
    return 'webp';
  }

  const fileExtensionMatch = uri.match(/\.([a-z0-9]+)(?:$|\?)/i);
  if (fileExtensionMatch?.[1]) {
    return fileExtensionMatch[1].toLowerCase();
  }

  return 'jpg';
}

function createAvatarStoragePath(userId: string, extension: string): string {
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${extension}`;
  return `${userId}/${fileName}`;
}

async function uploadAvatarFile(
  bucket: string,
  path: string,
  uri: string,
  mimeType: SupportedAvatarMimeType,
) {
  try {
    const response = await fetch(uri);
    if (!response.ok) {
      logAvatarUploadDiagnostic({
        stage: 'read-local-file',
        bucket,
        path,
        message: `Local file fetch failed with status ${response.status}.`,
      });
      return { success: false as const };
    }

    const fileBuffer = await response.arrayBuffer();
    if (fileBuffer.byteLength === 0) {
      logAvatarUploadDiagnostic({
        stage: 'read-local-file',
        bucket,
        path,
        message: 'Local file read returned an empty payload.',
      });
      return { success: false as const };
    }

    const binaryPayload = new Uint8Array(fileBuffer);
    const { error } = await supabase.storage.from(bucket).upload(path, binaryPayload, {
      contentType: mimeType,
      upsert: false,
    });

    if (error) {
      logAvatarUploadDiagnostic({
        stage: 'storage-upload',
        bucket,
        path,
        message: error.message,
      });
      return { success: false as const };
    }

    return { success: true as const };
  } catch (error) {
    logAvatarUploadDiagnostic({
      stage: 'upload-exception',
      bucket,
      path,
      message: error instanceof Error ? error.message : 'Unknown upload exception.',
    });
    return { success: false as const };
  }
}

async function removeAvatarFiles(bucket: string, paths: readonly string[]) {
  const validPaths = paths.filter((path) => path.trim().length > 0);
  if (validPaths.length === 0) {
    return;
  }

  try {
    await supabase.storage.from(bucket).remove([...validPaths]);
  } catch {
    // Best-effort cleanup should not block profile updates.
  }
}

function isSessionScopeError(error: unknown): boolean {
  return error instanceof Error && error.message.includes('does not match the requested user scope');
}

function isSessionInvalidErrorCode(code: string | null): boolean {
  return code === '42501' || code === 'PGRST301' || code === 'PGRST303';
}

function logAvatarUploadDiagnostic({
  stage,
  bucket,
  path,
  message,
}: {
  stage: 'read-local-file' | 'storage-upload' | 'upload-exception';
  bucket: string;
  path: string;
  message: string;
}) {
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.warn('Avatar upload failed.', {
      stage,
      bucket,
      path,
      message,
    });
  }
}
