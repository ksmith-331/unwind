import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { AuthFormLayout, authFormStyles } from '@/components/auth-form-layout';
import { AuthTextField } from '@/components/auth-text-field';
import { AuthTextLink } from '@/components/auth-text-link';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';

const emailFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const resendCooldownSeconds = 30;

export default function VerifyEmailRoute() {
  const { email: emailParam, source } = useLocalSearchParams<{
    email?: string;
    source?: string;
  }>();
  const initialEmail = typeof emailParam === 'string' ? emailParam : '';
  const [resendEmail, setResendEmail] = useState(initialEmail);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [escapeErrorMessage, setEscapeErrorMessage] = useState<string | null>(
    null,
  );
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const isResendingRef = useRef(false);
  const isLeavingRef = useRef(false);
  const {
    accountStatus,
    accountStatusError,
    clearLocalAuthSession,
    isAuthenticated,
    refreshAccountStatus,
    resendVerification,
  } = useAuth();

  useEffect(() => {
    setResendEmail(initialEmail);
  }, [initialEmail]);

  useEffect(() => {
    if (cooldownSeconds <= 0) {
      return;
    }

    const timeout = setTimeout(() => {
      setCooldownSeconds((seconds) => Math.max(0, seconds - 1));
    }, 1000);

    return () => clearTimeout(timeout);
  }, [cooldownSeconds]);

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

  if (
    isAuthenticated &&
    (accountStatus === 'ready' || accountStatus === 'setup-required')
  ) {
    return <Redirect href="/" />;
  }
  if (!isAuthenticated && source === 'session') {
    return <Redirect href="/welcome" />;
  }
  if (isAuthenticated && accountStatus === 'error') {
    return (
      <AuthFormLayout
        showBackButton={false}
        title="verify your email">
        <View style={styles.messageGroup}>
          <AppText
            accessibilityLiveRegion="polite"
            color="primaryText"
            style={styles.message}
            variant="body">
            {accountStatusError}
          </AppText>
        </View>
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
      </AuthFormLayout>
    );
  }

  const displayEmail = maskEmail(initialEmail);
  const hasEmail = Boolean(resendEmail.trim());

  const handleResend = async () => {
    if (isResendingRef.current || cooldownSeconds > 0) {
      return;
    }

    const normalizedEmail = resendEmail.trim().toLowerCase();
    if (!normalizedEmail || !emailFormat.test(normalizedEmail)) {
      setErrorMessage('Enter a valid email address.');
      setStatusMessage(null);
      return;
    }

    isResendingRef.current = true;
    setIsResending(true);
    setErrorMessage(null);
    setStatusMessage(null);
    setCooldownSeconds(resendCooldownSeconds);

    try {
      const result = await resendVerification(normalizedEmail);
      if (result.success) {
        setStatusMessage(
          'If there is a pending account for that address, a new verification email has been sent.',
        );
      } else if (result.category === 'rate-limited') {
        setCooldownSeconds(result.retryAfterSeconds);
        setErrorMessage('Please wait before requesting another verification email.');
      } else {
        setErrorMessage(
          result.category === 'network'
            ? 'Unable to connect. Check your connection and try again.'
            : 'A verification email could not be requested. Please try again later.',
        );
      }
    } finally {
      isResendingRef.current = false;
      setIsResending(false);
    }
  };

  return (
    <AuthFormLayout
      backAccessibilityLabel="Back to Sign In"
      onBack={() => {
        void handleReturnToSignIn();
      }}
      title="verify your email">
      <View style={styles.messageGroup}>
        <AppText color="primaryText" style={styles.message} variant="body">
          {displayEmail
            ? `Check your email at ${displayEmail} to continue. If you already have an account, return to Sign In or use Forgot Password.`
            : 'Check your email to continue. If you already have an account, return to Sign In or use Forgot Password.'}
        </AppText>
      </View>

      {!initialEmail ? (
        <AuthTextField
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
          label="Email"
          editable={!isResending}
          onChangeText={(value) => {
            setResendEmail(value);
            setErrorMessage(null);
            setStatusMessage(null);
          }}
          textContentType="emailAddress"
          value={resendEmail}
        />
      ) : null}

      <View style={styles.feedback}>
        {errorMessage ? (
          <AppText
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
            color="primaryAction"
            style={styles.message}
            variant="bodySmall">
            {errorMessage}
          </AppText>
        ) : statusMessage ? (
          <AppText
            accessibilityLiveRegion="polite"
            color="primaryText"
            style={styles.message}
            variant="bodySmall">
            {statusMessage}
          </AppText>
        ) : null}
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
        {cooldownSeconds > 0 ? (
          <AppText color="primaryText" style={styles.message} variant="caption">
            You can request another email in {cooldownSeconds} seconds.
          </AppText>
        ) : null}
      </View>

      <AppButton
        disabled={!hasEmail || cooldownSeconds > 0 || isLeaving}
        label="Resend Verification"
        loading={isResending}
        onPress={() => {
          void handleResend();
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
    </AuthFormLayout>
  );
}

function maskEmail(email: string) {
  const [localPart, domain, extra] = email.split('@');
  if (!localPart || !domain || extra !== undefined) {
    return null;
  }

  return `${localPart.slice(0, 1)}***@${domain}`;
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