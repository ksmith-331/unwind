import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { AuthFormLayout, authFormStyles } from '@/components/auth-form-layout';
import { NoticeAlert } from '@/components/notice-alert';
import { useAuth } from '@/providers/auth-provider';

export default function SecurityRoute() {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetNoticeVisible, setIsResetNoticeVisible] = useState(false);
  const isSubmittingRef = useRef(false);
  const { isAuthenticated, isDevelopmentBypass, requestPasswordReset, signOut, user } =
    useAuth();

  if (!isAuthenticated || isDevelopmentBypass) {
    return (
      <AuthFormLayout
        backAccessibilityLabel="Back to Settings"
        onBack={() => router.back()}
        title="security">
        <AppText color="primaryText" style={styles.message} variant="body">
          Sign in with an UnWind account to change its password.
        </AppText>
      </AuthFormLayout>
    );
  }

  const handleSignOutAfterReset = async () => {
    const result = await signOut();
    if (!result.success) {
      setErrorMessage(
        'The reset email was sent, but we could not sign you out. Please log out from Settings.',
      );
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleSend = async () => {
    if (isSubmittingRef.current) {
      return;
    }

    const email = user?.email?.trim().toLowerCase();
    if (!email) {
      setErrorMessage(
        'We could not find an email address for this account. Please try again later.',
      );
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    const result = await requestPasswordReset(email);
    if (!result.success) {
      setErrorMessage(
        result.category === 'rate-limited'
          ? 'Too many reset emails were requested. Please wait before trying again.'
          : result.category === 'network'
            ? 'Unable to connect. Check your connection and try again.'
            : 'The reset email could not be sent. Please try again.',
      );
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    setIsResetNoticeVisible(true);
  };

  return (
    <AuthFormLayout
      backAccessibilityLabel="Back to Settings"
      onBack={() => router.back()}
      title="security">
      <View style={styles.section}>
        <AppText color="primaryText" variant="bodyStrong">
          Password
        </AppText>
        <AppText color="primaryText" variant="body">
          To change your password, we&apos;ll send a secure reset link to your
          email address. You&apos;ll be signed out and asked to sign in again
          after changing it.
        </AppText>
      </View>

      {errorMessage ? (
        <AppText
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
          color="primaryAction"
          style={styles.message}
          variant="bodySmall">
          {errorMessage}
        </AppText>
      ) : null}

      <AppButton
        label="Send Password Reset Email"
        loading={isSubmitting}
        onPress={() => {
          void handleSend();
        }}
        style={authFormStyles.submit}
        textColor="textOnDark"
      />
      <NoticeAlert
        description="Check your email for a secure reset link. You will now be signed out."
        onAcknowledge={async () => {
          setIsResetNoticeVisible(false);
          await handleSignOutAfterReset();
        }}
        title="Reset Email Sent"
        visible={isResetNoticeVisible}
      />
    </AuthFormLayout>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 8,
  },
  message: {
    textAlign: 'center',
  },
});
