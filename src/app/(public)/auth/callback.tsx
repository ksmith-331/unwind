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
  const { accountStatus, completeAuthCallback, isPasswordRecovery } = useAuth();
  const [callbackState, setCallbackState] = useState<
    'processing' | 'complete' | 'error'
  >('processing');
  const [isRecoveryCallback, setIsRecoveryCallback] = useState(false);
  const processedUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!url || processedUrlRef.current === url) {
      return;
    }

    processedUrlRef.current = url;
    setCallbackState('processing');
    setIsRecoveryCallback(false);
    void completeAuthCallback(url).then((result) => {
      setCallbackState(result.success ? 'complete' : 'error');
      setIsRecoveryCallback(
        result.success && result.isPasswordRecovery,
      );
    });
  }, [completeAuthCallback, url]);

  if (
    callbackState === 'complete' &&
    (isRecoveryCallback || isPasswordRecovery)
  ) {
    return <Redirect href="../new-password" />;
  }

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
        title="account link unavailable">
        <View style={styles.content}>
          <AppText color="primaryText" style={styles.message} variant="body">
            This account link could not be completed. It may have expired.
            Return to Sign In and request a new link.
          </AppText>
          <AuthTextLink
            label="Return to Sign In"
            onPress={() => {
              router.replace('/sign-in');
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
