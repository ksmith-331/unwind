import { Redirect, router } from 'expo-router';
import * as Linking from 'expo-linking';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { AuthFormLayout } from '@/components/auth-form-layout';
import { AuthTextLink } from '@/components/auth-text-link';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';

export default function AuthCallbackRoute() {
  const url = Linking.useURL();
  const { accountStatus, completeAuthCallback } = useAuth();
  const [callbackState, setCallbackState] = useState<
    'processing' | 'complete' | 'error'
  >('processing');
  const processedUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!url || processedUrlRef.current === url) {
      return;
    }

    processedUrlRef.current = url;
    setCallbackState('processing');
    void completeAuthCallback(url).then((result) => {
      setCallbackState(result.success ? 'complete' : 'error');
    });
  }, [completeAuthCallback, url]);

  if (
    callbackState === 'complete' &&
    accountStatus !== 'checking' &&
    accountStatus !== 'signed-out'
  ) {
    return <Redirect href="/" />;
  }

  if (callbackState === 'error') {
    return (
      <AuthFormLayout
        showBackButton={false}
        title="verification link unavailable">
        <View style={styles.content}>
          <AppText color="primaryText" style={styles.message} variant="body">
            This verification link could not be completed. It may have expired.
          </AppText>
          <AuthTextLink
            label="Return to Verify Email"
            onPress={() => {
              router.replace('/verify-email');
            }}
          />
        </View>
      </AuthFormLayout>
    );
  }

  return (
    <AuthFormLayout
      showBackButton={false}
      title="verifying your email">
      <View style={styles.content}>
        <ActivityIndicator color={theme.colors.navigation} />
        <AppText color="primaryText" style={styles.message} variant="body">
          Finishing email verification…
        </AppText>
      </View>
    </AuthFormLayout>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: theme.spacing[4],
  },
  message: {
    textAlign: 'center',
  },
});
