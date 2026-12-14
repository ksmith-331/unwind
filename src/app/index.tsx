import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';

export default function IndexRoute() {
  const {
    accountStatus,
    accountStatusError,
    isAuthenticated,
    isDevelopmentBypass,
    isInitializing,
    isCallbackProcessing,
    isPasswordRecovery,
    refreshAccountStatus,
    user,
  } = useAuth();

  if (isInitializing) {
    return null;
  }

  if (isCallbackProcessing) {
    return <Redirect href="/auth/callback" />;
  }

  if (isPasswordRecovery) {
    return <Redirect href="./new-password" />;
  }

  if (isDevelopmentBypass) {
    return <Redirect href="/landing" />;
  }

  if (!isAuthenticated) {
    return <Redirect href="/welcome" />;
  }

  switch (accountStatus) {
    case 'checking':
      return (
        <View style={styles.status}>
          <ActivityIndicator color={theme.colors.navigation} />
          <AppText color="primaryText" variant="body">
            Checking your account…
          </AppText>
        </View>
      );
    case 'email-unverified':
      return (
        <Redirect
          href={{
            pathname: '/verify-email',
            params: {
              ...(user?.email ? { email: user.email } : {}),
              source: 'session',
            },
          }}
        />
      );
    case 'setup-required':
      return <Redirect href="/new-user-setup" />;
    case 'ready':
      return <Redirect href="/landing" />;
    case 'error':
      return (
        <View style={styles.status}>
          <AppText color="primaryText" variant="body">
            {accountStatusError}
          </AppText>
          <AppButton
            label="Try Again"
            onPress={() => {
              void refreshAccountStatus();
            }}
            style={styles.retry}
          />
        </View>
      );
    case 'signed-out':
      return <Redirect href="/welcome" />;
  }
}

const styles = StyleSheet.create({
  status: {
    alignItems: 'center',
    flex: 1,
    gap: theme.spacing[4],
    justifyContent: 'center',
    padding: theme.spacing[6],
  },
  retry: {
    minWidth: 150,
  },
});
