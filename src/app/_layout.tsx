import { Manrope_400Regular, Manrope_600SemiBold, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { useFonts } from 'expo-font';
import {
  DefaultTheme,
  router,
  Stack,
  ThemeProvider,
  usePathname,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';

import { manropeFontFamilies } from '@/components/app-text';
import { WovenBackground } from '@/components/woven-background';
import { AuthProvider, useAuth } from '@/providers/auth-provider';
import { isAuthCallbackRoute } from '@/utils/auth-route-access';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [manropeFontFamilies.regular]: Manrope_400Regular,
    [manropeFontFamilies.semiBold]: Manrope_600SemiBold,
    [manropeFontFamilies.bold]: Manrope_700Bold,
  });
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RootLayoutContent fontError={fontError} fontsLoaded={fontsLoaded} />
      </AuthProvider>
    </QueryClientProvider>
  );
}

type RootLayoutContentProps = {
  fontError: Error | null;
  fontsLoaded: boolean;
};

function RootLayoutContent({
  fontError,
  fontsLoaded,
}: RootLayoutContentProps) {
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const previousScreenStatusStyle = useRef<'dark' | 'light'>('dark');
  const previousUserIdRef = useRef<string | null>(null);
  const [hasHiddenSplash, setHasHiddenSplash] = useState(false);
  const {
    accountStatus,
    isAuthenticated,
    isDevelopmentBypass,
    isInitializing,
    isPasswordRecovery,
    isCallbackProcessing,
    isSigningOut,
    signOutRevision,
    user,
  } = useAuth();
  const userId = isDevelopmentBypass ? null : (user?.id ?? null);
  const handledSignOutRevisionRef = useRef(signOutRevision);

  // Single owner of post-logout navigation, run after signed-out state commits.
  useEffect(() => {
    if (handledSignOutRevisionRef.current === signOutRevision) {
      return;
    }
    handledSignOutRevisionRef.current = signOutRevision;
    if (!isAuthenticated && !isDevelopmentBypass && !isSigningOut) {
      router.replace('/welcome');
    }
  }, [isAuthenticated, isDevelopmentBypass, isSigningOut, signOutRevision]);

  useEffect(() => {
    if (
      (fontsLoaded || fontError) &&
      !isInitializing &&
      !hasHiddenSplash
    ) {
      void SplashScreen.hideAsync();
      setHasHiddenSplash(true);
    }
  }, [
    fontError,
    fontsLoaded,
    hasHiddenSplash,
    isInitializing,
  ]);

  useEffect(() => {
    const previousUserId = previousUserIdRef.current;
    if (previousUserId === userId) {
      return;
    }

    previousUserIdRef.current = userId;
    void queryClient.cancelQueries({ queryKey: ['projects'] });
    queryClient.removeQueries({ queryKey: ['projects'] });
    void queryClient.cancelQueries({ queryKey: ['discover'] });
    queryClient.removeQueries({ queryKey: ['discover'] });
    void queryClient.cancelQueries({ queryKey: ['content-detail'] });
    queryClient.removeQueries({ queryKey: ['content-detail'] });
    void queryClient.cancelQueries({ queryKey: ['profile'] });
    queryClient.removeQueries({ queryKey: ['profile'] });
    void queryClient.cancelQueries({ queryKey: ['inventory'] });
    queryClient.removeQueries({ queryKey: ['inventory'] });
    void queryClient.cancelQueries({ queryKey: ['history'] });
    queryClient.removeQueries({ queryKey: ['history'] });
    void queryClient.cancelQueries({ queryKey: ['statistics'] });
    queryClient.removeQueries({ queryKey: ['statistics'] });
  }, [queryClient, userId]);

  if ((!fontsLoaded && !fontError) || isInitializing) {
    return null;
  }

  if (fontError) {
    return (
      <View style={styles.fontError}>
        <Text>Unable to load the required fonts.</Text>
      </View>
    );
  }

  const isDetailOverlay =
    pathname.startsWith('/pattern/') ||
    pathname.startsWith('/tutorial/') ||
    pathname.startsWith('/inventory/');
  const statusBarStyle = isDetailOverlay
    ? previousScreenStatusStyle.current
    : isNavySubTabsPath(pathname)
      ? 'light'
      : 'dark';
  if (!isDetailOverlay) {
    previousScreenStatusStyle.current = statusBarStyle;
  }

  const canAccessAuthenticatedRoutes =
    isSigningOut ||
    isDevelopmentBypass ||
    (isAuthenticated && accountStatus === 'ready' && !isPasswordRecovery);
  const canAccessPublicRoutes =
    !isSigningOut &&
    !isDevelopmentBypass &&
    (!isAuthenticated ||
      accountStatus === 'email-unverified' ||
      accountStatus === 'setup-required' ||
      isPasswordRecovery ||
      isCallbackProcessing ||
      isAuthCallbackRoute(pathname));

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        <WovenBackground />
        <StatusBar animated style={statusBarStyle} />
        <ThemeProvider value={DefaultTheme}>
          <Stack
            screenOptions={{
              contentStyle: { backgroundColor: 'transparent' },
              headerShown: false,
            }}>
            <Stack.Screen name="index" />
            <Stack.Protected
              guard={canAccessPublicRoutes}
              redirectTo="index">
              <Stack.Screen name="(public)" />
            </Stack.Protected>
            <Stack.Protected
              guard={canAccessAuthenticatedRoutes}
              redirectTo="index">
              <Stack.Screen name="(app)" />
              <Stack.Screen
                name="pattern/[patternId]"
                options={{
                  animation: 'none',
                  contentStyle: { backgroundColor: 'transparent' },
                  gestureEnabled: false,
                  presentation: 'transparentModal',
                }}
              />
              <Stack.Screen
                name="tutorial/[tutorialId]"
                options={{
                  animation: 'none',
                  contentStyle: { backgroundColor: 'transparent' },
                  gestureEnabled: false,
                  presentation: 'transparentModal',
                }}
              />
              <Stack.Screen
                name="inventory/[inventoryItemId]"
                options={{
                  animation: 'none',
                  contentStyle: { backgroundColor: 'transparent' },
                  gestureEnabled: false,
                  presentation: 'transparentModal',
                }}
              />
              <Stack.Screen name="creator/[userId]" />
              <Stack.Screen
                name="workspace"
                options={{ presentation: 'fullScreenModal' }}
              />
            </Stack.Protected>
          </Stack>
        </ThemeProvider>
      </View>
    </SafeAreaProvider>
  );
}

function isNavySubTabsPath(pathname: string) {
  return (
    pathname.startsWith('/projects') ||
    pathname.startsWith('/discover') ||
    pathname.startsWith('/profile/library') ||
    pathname.startsWith('/profile/stats-history')
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  fontError: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
