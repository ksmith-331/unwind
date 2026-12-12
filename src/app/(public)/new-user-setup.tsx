import { Redirect, router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { AuthFormLayout, authFormStyles } from '@/components/auth-form-layout';
import { AuthTextField } from '@/components/auth-text-field';
import { AuthTextLink } from '@/components/auth-text-link';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';

const usernameFormat = /^[A-Za-z0-9_-]+$/;

export default function NewUserSetupRoute() {
  const [username, setUsername] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [escapeErrorMessage, setEscapeErrorMessage] = useState<string | null>(
    null,
  );
  const isSubmittingRef = useRef(false);
  const isLeavingRef = useRef(false);
  const {
    accountStatus,
    accountStatusError,
    clearLocalAuthSession,
    completeProfileSetup,
    isAuthenticated,
    refreshAccountStatus,
  } = useAuth();

  const handleReturnToSignIn = async () => {
    if (isLeavingRef.current) {
      return;
    }

    isLeavingRef.current = true;
    setIsLeaving(true);
    setEscapeErrorMessage(null);
    try {
      if (await clearLocalAuthSession()) {
        router.replace('/sign-in');
      } else {
        setEscapeErrorMessage(
          'Unable to clear your session. Please try again.',
        );
      }
    } finally {
      isLeavingRef.current = false;
      setIsLeaving(false);
    }
  };

  if (!isAuthenticated) {
    return <Redirect href="/welcome" />;
  }
  if (accountStatus === 'ready') {
    return <Redirect href="/" />;
  }
  if (accountStatus === 'email-unverified') {
    return <Redirect href="/verify-email" />;
  }
  if (accountStatus === 'signed-out') {
    return <Redirect href="/welcome" />;
  }

  if (accountStatus === 'checking') {
    return (
      <AuthFormLayout
        showBackButton={false}
        title="setting up your account">
        <View style={styles.status}>
          <ActivityIndicator color={theme.colors.navigation} />
          <AppText color="primaryText" variant="body">
            Checking your account…
          </AppText>
          <AuthTextLink
            label={isLeaving ? 'Returning…' : 'Return to Sign In'}
            onPress={() => {
              void handleReturnToSignIn();
            }}
            style={authFormStyles.link}
          />
          {escapeErrorMessage ? (
            <AppText
              accessibilityLiveRegion="polite"
              accessibilityRole="alert"
              color="primaryAction"
              style={styles.message}
              variant="bodySmall">
              {escapeErrorMessage}
            </AppText>
          ) : null}
        </View>
      </AuthFormLayout>
    );
  }

  if (accountStatus === 'error') {
    return (
      <AuthFormLayout
        showBackButton={false}
        title="setting up your account">
        <View style={styles.status}>
          <AppText color="primaryText" style={styles.message} variant="body">
            {accountStatusError}
          </AppText>
          <AppButton
            label="Try Again"
            onPress={() => {
              void refreshAccountStatus();
            }}
            style={authFormStyles.submit}
          />
          <AuthTextLink
            label={isLeaving ? 'Returning…' : 'Return to Sign In'}
            onPress={() => {
              void handleReturnToSignIn();
            }}
            style={authFormStyles.link}
          />
          {escapeErrorMessage ? (
            <AppText
              accessibilityLiveRegion="polite"
              accessibilityRole="alert"
              color="primaryAction"
              style={styles.message}
              variant="bodySmall">
              {escapeErrorMessage}
            </AppText>
          ) : null}
        </View>
      </AuthFormLayout>
    );
  }

  const handleCompleteSetup = async () => {
    if (isSubmittingRef.current || isLeavingRef.current) {
      return;
    }

    const trimmedUsername = username.trim();
    if (!trimmedUsername) {
      setErrorMessage('Choose a username.');
      return;
    }
    if (trimmedUsername.length < 3 || trimmedUsername.length > 30) {
      setErrorMessage('Username must be 3 to 30 characters long.');
      return;
    }
    if (!usernameFormat.test(trimmedUsername)) {
      setErrorMessage(
        'Use only ASCII letters, numbers, underscores, and hyphens.',
      );
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await completeProfileSetup(trimmedUsername);
      if (isLeavingRef.current) {
        return;
      }
      if (!result.success) {
        switch (result.reason) {
          case 'username-taken':
            setErrorMessage('That username is already taken.');
            return;
          case 'email-unverified':
            router.replace('/verify-email');
            return;
          case 'session-invalid':
            router.replace({
              pathname: '/sign-in',
              params: { notice: 'session-invalid' },
            });
            return;
          case 'not-authenticated':
            router.replace('/welcome');
            return;
          default:
            setErrorMessage(
              'Account setup could not be completed. Please try again.',
            );
            return;
        }
      }

      router.replace('/');
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <AuthFormLayout
      showBackButton={false}
      title="choose your username">
      <View style={styles.messageGroup}>
        <AppText color="primaryText" style={styles.message} variant="body">
          Choose a unique username for your UnWind profile.
        </AppText>
      </View>

      <AuthTextField
        autoCapitalize="none"
        autoCorrect={false}
        editable={!isSubmitting && !isLeaving}
        error={errorMessage ?? undefined}
        label="Username"
        onChangeText={(value) => {
          setUsername(value);
          setErrorMessage(null);
        }}
        value={username}
      />

      <AppButton
        disabled={isLeaving}
        label="Complete Setup"
        loading={isSubmitting}
        onPress={() => {
          void handleCompleteSetup();
        }}
        style={authFormStyles.submit}
        textColor="textOnDark"
      />
      <AuthTextLink
        label={isLeaving ? 'Returning…' : 'Return to Sign In'}
        onPress={() => {
          void handleReturnToSignIn();
        }}
        style={authFormStyles.link}
      />
      {escapeErrorMessage ? (
        <AppText
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
          color="primaryAction"
          style={styles.message}
          variant="bodySmall">
          {escapeErrorMessage}
        </AppText>
      ) : null}
    </AuthFormLayout>
  );
}

const styles = StyleSheet.create({
  messageGroup: {
    alignSelf: 'stretch',
  },
  message: {
    textAlign: 'center',
  },
  status: {
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: theme.spacing[4],
  },
});