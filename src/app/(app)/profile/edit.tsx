import { router } from 'expo-router';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppBackHeader } from '@/components/app-back-header';
import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { AuthTextField } from '@/components/auth-text-field';
import { ConfirmationAlert } from '@/components/confirmation-alert';
import { NoticeAlert } from '@/components/notice-alert';
import {
  currentUserIdentityQueryOptions,
  profileQueryKeys,
} from '@/lib/profile-queries';
import {
  applyAvatarPickerSelection,
  buildAvatarUpdateIntent,
  hasUnsavedProfileChanges,
  removeAvatarFromDraft,
} from '@/lib/profile-edit';
import {
  normalizeProfileUsername,
  updateCurrentUserProfile,
  validateProfileUsername,
  type AvatarUploadInput,
} from '@/lib/profile-repository';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

const PROFILE_ICON = {
  ios: 'person.fill',
  android: 'person',
  web: 'person',
} as const;

const MAX_AVATAR_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const AVATAR_SIZE = 103;

type ExpoImagePickerModule = typeof import('expo-image-picker');

export default function EditProfileRoute() {
  const queryClient = useQueryClient();
  const { isAuthenticated, isDevelopmentBypass, isInitializing, user } = useAuth();
  const userId = user?.id ?? '';
  const isQueryEnabled =
    !isInitializing &&
    isAuthenticated &&
    !isDevelopmentBypass &&
    userId.length > 0;
  const {
    data: identity,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({
    ...currentUserIdentityQueryOptions(userId),
    enabled: isQueryEnabled,
  });

  const [username, setUsername] = useState('');
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);
  const [selectedAvatar, setSelectedAvatar] = useState<AvatarUploadInput | null>(null);
  const [removedAvatar, setRemovedAvatar] = useState(false);
  const [discardAlertVisible, setDiscardAlertVisible] = useState(false);

  const initialUsername = identity?.username ?? '';
  const initialAvatarPath = identity?.avatarPath ?? null;
  const initialAvatarUrl = identity?.avatarUrl ?? null;
  const normalizedUsername = useMemo(() => normalizeProfileUsername(username), [username]);

  useEffect(() => {
    if (!identity) {
      return;
    }

    setUsername(identity.username);
    setSelectedAvatar(null);
    setRemovedAvatar(false);
  }, [identity]);

  const showAvatarPreview = selectedAvatar?.uri ?? (removedAvatar ? null : initialAvatarUrl);
  const hasUnsavedChanges = hasUnsavedProfileChanges({
    initialUsername,
    currentUsername: normalizedUsername,
    initialAvatarPath,
    selectedAvatar,
    removedAvatar,
  });

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!hasUnsavedChanges) {
        return false;
      }

      setDiscardAlertVisible(true);
      return true;
    });

    return () => {
      subscription.remove();
    };
  }, [hasUnsavedChanges]);

  const handleBack = () => {
    if (!hasUnsavedChanges) {
      router.back();
      return;
    }

    setDiscardAlertVisible(true);
  };

  const selectAvatar = async () => {
    let imagePicker: ExpoImagePickerModule;
    try {
      imagePicker = await import('expo-image-picker');
    } catch {
      setNoticeMessage(
        'Avatar image selection is unavailable in this Android build. Rebuild and reinstall the development build, then try again.',
      );
      return;
    }

    const pickerResult = await imagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.72,
    });

    if (pickerResult.canceled) {
      return;
    }

    const asset = pickerResult.assets[0];
    if (!asset || asset.type !== 'image') {
      setNoticeMessage('Please choose an image file for your avatar.');
      return;
    }

    if (asset.fileSize && asset.fileSize > MAX_AVATAR_FILE_SIZE_BYTES) {
      setNoticeMessage('Please choose an image smaller than 5 MB.');
      return;
    }

    const mimeType = asset.mimeType?.toLowerCase() ?? null;
    if (mimeType && !mimeType.startsWith('image/')) {
      setNoticeMessage('Please choose an image file for your avatar.');
      return;
    }

    const nextDraft = applyAvatarPickerSelection(
      { selectedAvatar, removedAvatar },
      {
        uri: asset.uri,
        mimeType,
        fileSize: asset.fileSize ?? null,
      },
    );
    setSelectedAvatar(nextDraft.selectedAvatar);
    setRemovedAvatar(nextDraft.removedAvatar);
  };

  const removeAvatar = () => {
    const nextDraft = removeAvatarFromDraft({ selectedAvatar, removedAvatar });
    setSelectedAvatar(nextDraft.selectedAvatar);
    setRemovedAvatar(nextDraft.removedAvatar);
  };

  const handleSave = async () => {
    if (isSavingRef.current) {
      return;
    }

    const validationError = validateProfileUsername(username);
    if (validationError) {
      setUsernameError(validationError);
      return;
    }

    if (!hasUnsavedChanges) {
      setNoticeMessage('There are no profile changes to save.');
      return;
    }

    if (initialAvatarPath !== null && removedAvatar && selectedAvatar !== null) {
      setNoticeMessage('Please try selecting your avatar again.');
      return;
    }

    const avatarUpdate = buildAvatarUpdateIntent({
      initialAvatarPath,
      selectedAvatar,
      removedAvatar,
    });

    isSavingRef.current = true;
    setIsSaving(true);
    setUsernameError(null);
    setNoticeMessage(null);

    try {
      const result = await updateCurrentUserProfile({
        userId,
        username,
        currentAvatarPath: initialAvatarPath,
        avatar: avatarUpdate,
      });

      if (!result.success) {
        switch (result.reason) {
          case 'username-invalid':
            setUsernameError('Choose a valid username.');
            return;
          case 'username-taken':
            setUsernameError('That username is already taken.');
            return;
          case 'avatar-config-missing':
            setNoticeMessage('Avatar uploads are not configured yet. You can still update your username.');
            return;
          case 'avatar-file-invalid':
            setNoticeMessage('Please choose a valid image file for your avatar.');
            return;
          case 'avatar-file-too-large':
            setNoticeMessage('Please choose an image smaller than 5 MB.');
            return;
          case 'avatar-upload-failed':
            setNoticeMessage('We could not upload your avatar. Please try again.');
            return;
          case 'profile-update-failed':
            setNoticeMessage('We could not update your profile. Please try again.');
            return;
          case 'session-invalid':
            setNoticeMessage('Your session is no longer valid. Please sign in again.');
            return;
          default:
            setNoticeMessage('Profile updates are unavailable right now. Please try again.');
            return;
        }
      }

      await queryClient.invalidateQueries({
        queryKey: profileQueryKeys.all,
      });

      router.dismissTo('/profile');
    } catch (updateError) {
      setNoticeMessage(
        getUserFacingErrorMessage(
          updateError,
          'Profile updates are unavailable right now. Please try again.',
        ),
      );
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  const confirmDiscardChanges = () => {
    setDiscardAlertVisible(false);
    setSelectedAvatar(null);
    setRemovedAvatar(false);
    setUsernameError(null);
    setNoticeMessage(null);
    router.back();
  };

  if (!isAuthenticated || isDevelopmentBypass) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        <AppBackHeader title="Edit Profile" onBack={() => router.dismissTo('/profile')} />
        <View style={styles.fallback}>
          <AppText color="primaryText" style={styles.centeredText} variant="body">
            Sign in with a real account to edit your profile.
          </AppText>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
      <AppBackHeader title="Edit Profile" onBack={handleBack} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {isPending ? (
          <View style={styles.fallback}>
            <AppText color="primaryText" style={styles.centeredText} variant="body">
              Loading profile…
            </AppText>
          </View>
        ) : isError || !identity ? (
          <View style={styles.fallback}>
            <AppText color="primaryText" style={styles.centeredText} variant="body">
              {getUserFacingErrorMessage(
                error,
                'Unable to load your profile. Please try again.',
              )}
            </AppText>
            <AppButton label="Retry" onPress={() => void refetch()} style={styles.retryButton} />
          </View>
        ) : (
          <>
            <View style={styles.fieldGroup}>
              <AppText color="primaryText" variant="body">
                Avatar
              </AppText>
              <View style={styles.avatarContainer}>
                <View accessibilityLabel="Profile avatar preview" style={styles.avatar}>
                  {showAvatarPreview ? (
                    <Image contentFit="cover" source={{ uri: showAvatarPreview }} style={styles.avatarImage} />
                  ) : (
                    <SymbolView
                      accessibilityElementsHidden
                      importantForAccessibility="no-hide-descendants"
                      name={PROFILE_ICON}
                      size={48}
                      tintColor={theme.colors.navigation}
                    />
                  )}
                </View>
                {showAvatarPreview ? (
                  <Pressable
                    accessibilityLabel="Remove avatar"
                    accessibilityRole="button"
                    disabled={isSaving}
                    hitSlop={6}
                    onPress={removeAvatar}
                    style={({ pressed }) => [styles.avatarControl, pressed && styles.pressed]}>
                    <AppText color="textOnDark" style={styles.avatarControlText} variant="bodySmallStrong">
                      ×
                    </AppText>
                  </Pressable>
                ) : (
                  <Pressable
                    accessibilityLabel="Choose avatar image"
                    accessibilityRole="button"
                    disabled={isSaving}
                    hitSlop={6}
                    onPress={() => {
                      void selectAvatar();
                    }}
                    style={({ pressed }) => [styles.avatarControl, pressed && styles.pressed]}>
                    <AppText color="textOnDark" style={styles.avatarControlText} variant="bodySmallStrong">
                      +
                    </AppText>
                  </Pressable>
                )}
              </View>
            </View>

            <AuthTextField
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isSaving}
              error={usernameError ?? undefined}
              label="Username"
              onChangeText={(value) => {
                setUsername(value);
                setUsernameError(null);
              }}
              value={username}
            />

            <AppButton
              label="Update Profile"
              loading={isSaving}
              onPress={() => {
                void handleSave();
              }}
              style={styles.updateButton}
              textColor="textOnDark"
            />
          </>
        )}
      </ScrollView>

      <ConfirmationAlert
        actions={[
          {
            id: 'keep-editing',
            label: 'Keep Editing',
            onPress: () => {
              setDiscardAlertVisible(false);
            },
          },
          {
            id: 'discard',
            label: 'Discard Changes',
            onPress: confirmDiscardChanges,
            tone: 'destructive',
          },
        ]}
        description="Your profile changes haven't been saved."
        onDismiss={() => {
          setDiscardAlertVisible(false);
        }}
        title="Discard Changes?"
        visible={discardAlertVisible}
      />
      <NoticeAlert
        description={noticeMessage ?? ''}
        onAcknowledge={() => {
          setNoticeMessage(null);
        }}
        title="Profile Update"
        visible={Boolean(noticeMessage)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: theme.colors.appBackground,
    flex: 1,
  },
  content: {
    gap: theme.spacing[5],
    paddingBottom: theme.spacing[7],
    paddingHorizontal: theme.spacing[5],
    paddingTop: theme.spacing[3],
  },
  fieldGroup: {
    alignSelf: 'stretch',
    gap: theme.spacing[2],
  },
  avatarContainer: {
    alignSelf: 'center',
    marginBottom: theme.spacing[1],
    marginTop: theme.spacing[1],
    position: 'relative',
  },
  avatar: {
    ...theme.shadows.neutral,
    alignItems: 'center',
    backgroundColor: theme.colors.secondaryAction,
    borderRadius: theme.radii.pill,
    height: AVATAR_SIZE,
    justifyContent: 'center',
    width: AVATAR_SIZE,
  },
  avatarImage: {
    borderRadius: theme.radii.pill,
    height: '100%',
    width: '100%',
  },
  avatarControl: {
    alignItems: 'center',
    backgroundColor: theme.colors.navigation,
    borderRadius: theme.radii.medium,
    height: 19,
    justifyContent: 'center',
    position: 'absolute',
    right: 6,
    top: 7,
    width: 19,
  },
  avatarControlText: {
    lineHeight: 16,
    textAlign: 'center',
  },
  updateButton: {
    alignSelf: 'center',
    backgroundColor: theme.colors.navigation,
    minWidth: 272,
  },
  retryButton: {
    minWidth: 140,
  },
  fallback: {
    alignItems: 'center',
    gap: theme.spacing[4],
    paddingTop: theme.spacing[4],
  },
  centeredText: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
});
