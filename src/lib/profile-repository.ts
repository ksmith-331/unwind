import { supabase } from '@/lib/supabase';
import type { Tables } from '@/types/database.types';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

type ProfileRow = Pick<Tables<'profiles'>, 'id' | 'username' | 'avatar_path' | 'is_anonymized'>;

export type CurrentUserIdentity = {
  username: string;
  email: string;
  avatarUrl: string | null;
  isAnonymized: boolean;
};

const ANONYMOUS_USERNAME = 'Anonymous User';
const PROFILE_AVATAR_STORAGE_BUCKET =
  process.env.EXPO_PUBLIC_SUPABASE_PROFILE_AVATAR_BUCKET?.trim() ?? '';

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
    isAnonymized,
  };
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
