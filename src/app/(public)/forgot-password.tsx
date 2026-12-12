import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { AuthFormLayout, authFormStyles } from '@/components/auth-form-layout';
import { AuthTextField } from '@/components/auth-text-field';
import { AuthTextLink } from '@/components/auth-text-link';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';

const emailFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordRoute() {
  const [email, setEmail] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const { requestPasswordReset } = useAuth();

  const handleRequest = async () => {
    if (isSubmittingRef.current) {
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setErrorMessage('Enter your email address.');
      setStatusMessage(null);
      return;
    }
    if (!emailFormat.test(normalizedEmail)) {
      setErrorMessage('Enter a valid email address.');
      setStatusMessage(null);
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const result = await requestPasswordReset(normalizedEmail);
      if (result.success) {
        setStatusMessage(
          'If an account exists for that email, a recovery message has been sent.',
        );
      } else if (result.category === 'rate-limited') {
        setErrorMessage(
          'Too many recovery emails were requested. Please wait before trying again.',
        );
      } else if (result.category === 'network') {
        setErrorMessage('Unable to connect. Check your connection and try again.');
      } else {
        setErrorMessage(
          'A recovery request could not be completed. Please try again later.',
        );
      }
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <AuthFormLayout
      backAccessibilityLabel="Back to Sign In"
      onBack={() => router.replace('/sign-in')}
      title="forgot password">
      <View style={styles.messageGroup}>
        <AppText color="primaryText" style={styles.message} variant="body">
          Enter your email address to request a password recovery link.
        </AppText>
      </View>

      <AuthTextField
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        editable={!isSubmitting}
        error={errorMessage ?? undefined}
        keyboardType="email-address"
        label="Email"
        onChangeText={(value) => {
          setEmail(value);
          setErrorMessage(null);
          setStatusMessage(null);
        }}
        textContentType="emailAddress"
        value={email}
      />

      <View style={styles.feedback}>
        {statusMessage ? (
          <AppText
            accessibilityLiveRegion="polite"
            color="primaryText"
            style={styles.message}
            variant="bodySmall">
            {statusMessage}
          </AppText>
        ) : null}
      </View>

      <AppButton
        label="Send Recovery Email"
        loading={isSubmitting}
        onPress={() => {
          void handleRequest();
        }}
        style={authFormStyles.submit}
        textColor="textOnDark"
      />
      <AuthTextLink
        label="Return to Sign In"
        onPress={() => router.replace('/sign-in')}
        style={authFormStyles.link}
      />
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
  feedback: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: theme.spacing[8],
  },
});
