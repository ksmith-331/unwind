import { Stack, usePathname } from 'expo-router';
import * as Linking from 'expo-linking';
import { StyleSheet, View } from 'react-native';

import { AuthDecorations } from '@/components/auth-background';
import { useAuth } from '@/providers/auth-provider';
import {
  hasPendingAuthCallbackLink,
  isAuthCallbackRoute,
} from '@/utils/auth-route-access';

export default function PublicLayout() {
  const pathname = usePathname();
  const linkingUrl = Linking.useLinkingURL();
  const {
    accountStatus,
    isAuthenticated,
    isCallbackProcessing,
    isDevelopmentBypass,
    isPasswordRecovery,
  } = useAuth();
  const isSignedOut = !isAuthenticated && !isDevelopmentBypass;
  const isEmailUnverified =
    isAuthenticated && accountStatus === 'email-unverified';
  const isProfileSetupRequired =
    isAuthenticated &&
    accountStatus === 'setup-required' &&
    !isPasswordRecovery;
  const isRecoveryFlow = isAuthenticated && isPasswordRecovery;
  const isCallbackActive = isAuthCallbackRoute(pathname);
  const isPendingAuthCallback = hasPendingAuthCallbackLink(linkingUrl);
  const isCompleteAccount =
    isAuthenticated && accountStatus === 'ready' && !isPasswordRecovery;
  const fallbackRoute = isCallbackProcessing || isCallbackActive || isPendingAuthCallback
    ? 'auth/callback'
    : isRecoveryFlow
      ? 'new-password'
      : isProfileSetupRequired
        ? 'new-user-setup'
        : isEmailUnverified
          ? 'verify-email'
          : isCompleteAccount
            ? 'index'
            : 'welcome';

  const decorationVariant =
    pathname === '/welcome'
      ? 'welcome'
      : ['/sign-in', '/register', '/forgot-password'].includes(pathname)
        ? 'form'
        : null;

  return (
    <View style={styles.container}>
      {decorationVariant ? <AuthDecorations variant={decorationVariant} /> : null}
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: 'transparent' },
          headerShown: false,
        }}>
        <Stack.Protected guard={isSignedOut} redirectTo={fallbackRoute}>
          <Stack.Screen name="welcome" />
          <Stack.Screen name="sign-in" />
          <Stack.Screen name="register" />
          <Stack.Screen name="forgot-password" />
        </Stack.Protected>
        <Stack.Protected
          guard={isSignedOut || isEmailUnverified}
          redirectTo={fallbackRoute}>
          <Stack.Screen name="verify-email" />
        </Stack.Protected>
        <Stack.Protected
          guard={isProfileSetupRequired}
          redirectTo={fallbackRoute}>
          <Stack.Screen name="new-user-setup" />
        </Stack.Protected>
        <Stack.Protected
          guard={isRecoveryFlow}
          redirectTo={fallbackRoute}>
          <Stack.Screen name="new-password" />
        </Stack.Protected>
        <Stack.Protected
          guard={
            isSignedOut ||
            isEmailUnverified ||
            isProfileSetupRequired ||
            isRecoveryFlow ||
            isPendingAuthCallback ||
            isCallbackActive ||
            isCallbackProcessing
          }
          redirectTo={fallbackRoute}>
          <Stack.Screen name="auth/callback" />
        </Stack.Protected>
      </Stack>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});