import { Manrope_400Regular, Manrope_600SemiBold, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { manropeFontFamilies } from '@/components/app-text';
import { WovenBackground } from '@/components/woven-background';
import { AuthProvider, useAuth } from '@/providers/auth-provider';
import { isTransitionalPublicRoute } from '@/utils/auth-route-access';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [manropeFontFamilies.regular]: Manrope_400Regular,
    [manropeFontFamilies.semiBold]: Manrope_600SemiBold,
    [manropeFontFamilies.bold]: Manrope_700Bold,
  });

  return (
    <AuthProvider>
      <RootLayoutContent fontError={fontError} fontsLoaded={fontsLoaded} />
    </AuthProvider>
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
  const pathname = usePathname();
  const previousScreenStatusStyle = useRef<'dark' | 'light'>('dark');
  const { isAuthenticated, isDevelopmentBypass, isInitializing } = useAuth();

  useEffect(() => {
    if ((fontsLoaded || fontError) && !isInitializing) {
      void SplashScreen.hideAsync();
    }
  }, [fontError, fontsLoaded, isInitializing]);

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
    isAuthenticated || isDevelopmentBypass;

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
              guard={
                !canAccessAuthenticatedRoutes ||
                isTransitionalPublicRoute(pathname)
              }>
              <Stack.Screen name="(public)" />
            </Stack.Protected>
            <Stack.Protected guard={canAccessAuthenticatedRoutes}>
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
