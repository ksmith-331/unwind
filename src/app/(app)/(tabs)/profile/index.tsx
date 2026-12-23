import { router } from 'expo-router';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { ProfileMenuCard } from '@/components/profile-menu-card';
import { Screen } from '@/components/screen';
import { currentUserIdentityQueryOptions } from '@/lib/profile-queries';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

const PROFILE_DESTINATIONS = [
  {
    title: 'Inventory + Patterns',
    accentColor: 'secondaryAction',
    onPress: () => router.push('/profile/library'),
  },
  {
    title: 'Stats + History',
    accentColor: 'primaryAction',
    onPress: () => router.push('/profile/stats-history'),
  },
  {
    title: 'Settings',
    accentColor: 'highlight',
    onPress: () => router.push('/profile/settings'),
  },
] as const;

const PROFILE_ICON = {
  ios: 'person.fill',
  android: 'person',
  web: 'person',
} as const;

const PROFILE_EDIT_ICON = {
  ios: 'square.and.pencil',
  android: 'edit',
  web: 'edit',
} as const;

export default function ProfileHomeRoute() {
  const insets = useSafeAreaInsets();
  const { isAuthenticated, isDevelopmentBypass, isInitializing, user } = useAuth();
  const userId = user?.id ?? '';
  const isQueryEnabled =
    !isInitializing &&
    isAuthenticated &&
    !isDevelopmentBypass &&
    userId.length > 0;
  const {
    data: identity,
    error,
    isError,
    isPending,
    refetch,
  } = useQuery({
    ...currentUserIdentityQueryOptions(userId),
    enabled: isQueryEnabled,
  });
  const displayEmail = identity?.email ?? user?.email ?? '';
  const isLoadingIdentity = isQueryEnabled && isPending;
  const isMissingProfile = isQueryEnabled && !isLoadingIdentity && !isError && identity === null;
  const showAvatarImage = Boolean(identity?.avatarUrl);
  const profileErrorMessage =
    getUserFacingErrorMessage(error, 'Unable to load your profile identity.');

  return (
    <Screen
      edges={['top']}
      contentContainerStyle={styles.screenContent}
      style={styles.transparentScreen}>
      <View style={styles.page}>
        <View
          accessibilityElementsHidden
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={[styles.decorations, { top: -insets.top }]}>
          <View style={styles.orangeEllipse} />
          <View style={styles.yellowEllipse} />
          <View style={styles.lightBlueEllipse} />
        </View>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}>
          <View style={styles.editActionRow}>
            <Pressable
              accessibilityLabel="Edit profile"
              accessibilityRole="button"
              onPress={() => router.push('/profile/edit')}
              style={({ pressed }) => [styles.editAction, pressed && styles.editActionPressed]}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                name={PROFILE_EDIT_ICON}
                size={20}
                tintColor={theme.colors.navigation}
              />
            </Pressable>
          </View>
          <View style={styles.identity}>
            <View
              accessible
              accessibilityLabel="Profile picture"
              style={styles.avatar}>
              {showAvatarImage ? (
                <Image
                  accessibilityLabel="Profile picture"
                  contentFit="cover"
                  source={{ uri: identity?.avatarUrl ?? '' }}
                  style={styles.avatarImage}
                />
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
            <AppText style={styles.username} variant="heading3">
              {isLoadingIdentity
                ? 'Loading profile…'
                : identity?.username ?? 'Profile unavailable'}
            </AppText>
            {displayEmail ? (
              <AppText color="primaryText" style={styles.email} variant="body">
                {displayEmail}
              </AppText>
            ) : null}
            {isError ? (
              <View style={styles.identityMessage}>
                <AppText accessibilityLiveRegion="polite" style={styles.errorText} variant="body">
                  {profileErrorMessage}
                </AppText>
                <AppButton label="Retry" onPress={() => void refetch()} style={styles.retryButton} />
              </View>
            ) : isMissingProfile ? (
              <AppText accessibilityLiveRegion="polite" style={styles.missingProfileText} variant="body">
                Your profile record is unavailable.
              </AppText>
            ) : null}
          </View>
          <View style={styles.destinations}>
            {PROFILE_DESTINATIONS.map((destination) => (
              <ProfileMenuCard
                accessibilityLabel={destination.title}
                accentColor={destination.accentColor}
                key={destination.title}
                onPress={destination.onPress}
                title={destination.title}
              />
            ))}
          </View>
        </ScrollView>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  transparentScreen: {
    backgroundColor: 'transparent',
  },
  screenContent: {
    flex: 1,
    paddingHorizontal: 0,
  },
  page: {
    flex: 1,
    position: 'relative',
  },
  decorations: {
    ...StyleSheet.absoluteFill,
  },
  orangeEllipse: {
    backgroundColor: theme.brandColors.orange,
    borderRadius: 180,
    height: 360,
    left: -198,
    opacity: 0.42,
    position: 'absolute',
    top: 170,
    width: 360,
  },
  yellowEllipse: {
    backgroundColor: theme.brandColors.yellow,
    borderRadius: 190,
    height: 380,
    opacity: 0.48,
    position: 'absolute',
    right: -210,
    top: -18,
    width: 380,
  },
  lightBlueEllipse: {
    backgroundColor: theme.brandColors.lightBlue,
    borderRadius: 180,
    bottom: -108,
    height: 360,
    opacity: 0.38,
    position: 'absolute',
    right: -135,
    width: 360,
  },
  content: {
    flexGrow: 1,
    paddingBottom: theme.spacing[6],
    paddingHorizontal: theme.spacing[7],
    paddingTop: 40,
  },
  editActionRow: {
    alignItems: 'flex-end',
    marginBottom: theme.spacing[4],
  },
  editAction: {
    borderRadius: theme.radii.small,
    minHeight: 32,
    minWidth: 32,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing[3],
    paddingVertical: theme.spacing[1],
  },
  editActionPressed: {
    opacity: 0.7,
  },
  identity: {
    alignItems: 'center',
  },
  avatar: {
    ...theme.shadows.neutral,
    alignItems: 'center',
    backgroundColor: theme.colors.secondaryAction,
    borderRadius: theme.radii.pill,
    height: 104,
    justifyContent: 'center',
    marginBottom: 10,
    width: 104,
  },
  avatarImage: {
    borderRadius: theme.radii.pill,
    height: '100%',
    width: '100%',
  },
  username: {
    textAlign: 'center',
  },
  email: {
    marginTop: theme.spacing[1],
    textAlign: 'center',
  },
  identityMessage: {
    alignItems: 'center',
    gap: theme.spacing[3],
    marginTop: theme.spacing[3],
  },
  missingProfileText: {
    marginTop: theme.spacing[3],
    textAlign: 'center',
  },
  errorText: {
    textAlign: 'center',
  },
  retryButton: {
    minWidth: 140,
  },
  destinations: {
    gap: 28,
    marginTop: 42,
  },
});