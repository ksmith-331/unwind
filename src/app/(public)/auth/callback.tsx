import { Redirect, router } from 'expo-router';
import * as Linking from 'expo-linking';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { AuthFormLayout, authFormStyles } from '@/components/auth-form-layout';
import { AuthTextLink } from '@/components/auth-text-link';
import {
  getAuthCallbackIntent,
  type AuthCallbackResult,
  useAuth,
} from '@/providers/auth-provider';
import { theme } from '@/theme';
import { markAuthCallbackLinkConsumed } from '@/utils/auth-route-access';

const callbackTimeoutMs = 20_000;

type CallbackState =
  | 'processing'
  | 'verified'
  | 'recovery-ready'
  | 'email-change-verified'
  | 'error';

export default function AuthCallbackRoute() {
  const url = Linking.useLinkingURL();
  const { clearLocalAuthSession, completeAuthCallback } = useAuth();
  const intent = getAuthCallbackIntent(url);
  const isRecovery = intent === 'recovery';
  const [callbackState, setCallbackState] =
    useState<CallbackState>('processing');
  const [escapeErrorMessage, setEscapeErrorMessage] = useState<string | null>(
    null,
  );
  const [isLeaving, setIsLeaving] = useState(false);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const isLeavingRef = useRef(false);
  const runIdRef = useRef(0);
  const inflightRef = useRef<{
    key: string;
    promise: Promise<AuthCallbackResult>;
  } | null>(null);

  useEffect(() => {
    const runId = ++runIdRef.current;
    const isCurrent = () => runIdRef.current === runId;
    const timeoutId = setTimeout(() => {
      if (isCurrent()) {
        runIdRef.current += 1;
        setCallbackState('error');
      }
    }, callbackTimeoutMs);

    if (url) {
      const key = `${retryAttempt}:${url}`;
      if (inflightRef.current?.key !== key) {
        inflightRef.current = {
          key,
          promise: completeAuthCallback(url).catch(
            (): AuthCallbackResult => ({ status: 'failure' }),
          ),
        };
      }
      void inflightRef.current.promise.then((result) => {
        if (!isCurrent()) {
          return;
        }
        clearTimeout(timeoutId);
        markAuthCallbackLinkConsumed(url);
        if (result.status !== 'failure') {
          Linking.clearInitialURL();
        }
        setCallbackState(
          result.status === 'failure'
            ? 'error'
            : result.status === 'signup-verified'
              ? 'verified'
              : result.status === 'password-recovery-ready'
                ? 'recovery-ready'
                : 'email-change-verified',
        );
      });
    }

    return () => {
      clearTimeout(timeoutId);
    };
  }, [completeAuthCallback, retryAttempt, url]);

  const handleRetry = () => {
    if (isLeavingRef.current) {
      return;
    }
    setEscapeErrorMessage(null);
    setCallbackState('processing');
    setRetryAttempt((attempt) => attempt + 1);
  };

  const handleReturnToSignIn = async () => {
    if (isLeavingRef.current) {
      return;
    }
    isLeavingRef.current = true;
    setIsLeaving(true);
    setEscapeErrorMessage(null);
    try {
      Linking.clearInitialURL();
      if (await clearLocalAuthSession()) {
        router.replace('/sign-in');
      } else {
        setEscapeErrorMessage(
          'Unable to clear the session. Please try again.',
        );
      }
    } finally {
      isLeavingRef.current = false;
      setIsLeaving(false);
    }
  };

  if (callbackState === 'recovery-ready') {
    return <Redirect href="/new-password" />;
  }

  if (callbackState === 'verified') {
    return (
      <AuthFormLayout showBackButton={false} title="account verified">
        <View style={styles.content}>
          <AppText
            accessibilityLiveRegion="polite"
            color="primaryText"
            style={styles.message}
            variant="body">
            Your email address has been verified. You can now sign in.
          </AppText>
          <AppButton
            label="Continue to Sign In"
            onPress={() => router.replace('/sign-in')}
            style={authFormStyles.submit}
            textColor="textOnDark"
          />
        </View>
      </AuthFormLayout>
    );
  }

  if (callbackState === 'email-change-verified') {
    return (
      <AuthFormLayout showBackButton={false} title="email updated">
        <View style={styles.content}>
          <AppText
            accessibilityLiveRegion="polite"
            color="primaryText"
            style={styles.message}
            variant="body">
            Your new email address has been verified.
          </AppText>
          <AppButton
            label={isLeaving ? 'Returning…' : 'Continue to Sign In'}
            onPress={() => void handleReturnToSignIn()}
            style={authFormStyles.submit}
            textColor="textOnDark"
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

  if (callbackState === 'error') {
    return (
      <AuthFormLayout
        showBackButton={false}
        title={isRecovery ? 'reset link unavailable' : 'account link unavailable'}>
        <View style={styles.content}>
          <AppText
            accessibilityLiveRegion="polite"
            color="primaryText"
            style={styles.message}
            variant="body">
            {isRecovery
              ? 'This password reset link could not be used. It may have expired. Return to Sign In and request a new one.'
              : 'This account link could not be completed. It may have expired.'}
          </AppText>
          {isRecovery ? null : (
            <AppButton
              disabled={isLeaving}
              label="Retry"
              onPress={handleRetry}
              style={styles.retry}
            />
          )}
          <AuthTextLink
            label={isLeaving ? 'Returning…' : 'Return to Sign In'}
            onPress={() => void handleReturnToSignIn()}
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

  return (
    <AuthFormLayout
      showBackButton={false}
      title={
        isRecovery
          ? 'preparing password reset'
          : intent === 'signup'
            ? 'verifying your email'
            : 'preparing account link'
      }>
      <View style={styles.content}>
        <ActivityIndicator color={theme.colors.navigation} />
        <AppText color="primaryText" style={styles.message} variant="body">
          {isRecovery
            ? 'Preparing password reset…'
            : intent === 'signup'
              ? 'Finishing email verification…'
              : 'Preparing your account link…'}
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
  retry: {
    minWidth: 150,
  },
});
