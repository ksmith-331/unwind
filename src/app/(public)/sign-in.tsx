import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { AuthTextLink } from '@/components/auth-text-link';
import { AuthFormLayout, authFormStyles } from '@/components/auth-form-layout';
import { AuthTextField } from '@/components/auth-text-field';
import {
  useAuth,
  type SignInFailureCategory,
} from '@/providers/auth-provider';
import { theme } from '@/theme';

const emailFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignInRoute() {
  const { notice: noticeParam } = useLocalSearchParams<{ notice?: string }>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isNoticeDismissed, setIsNoticeDismissed] =
    useState(false);
  const isSubmittingRef = useRef(false);
  const { signIn } = useAuth();
  const noticeMessage = isNoticeDismissed
    ? null
    : getSignInNotice(noticeParam);

  const handleSignIn = useCallback(async () => {
    if (isSubmittingRef.current) {
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setErrorMessage('Enter your email address.');
      return;
    }
    if (!emailFormat.test(normalizedEmail)) {
      setErrorMessage('Enter a valid email address.');
      return;
    }
    if (!password) {
      setErrorMessage('Enter your password.');
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await signIn(normalizedEmail, password);
      if (!result.success) {
        if (result.failure.category === 'email-not-confirmed') {
          router.replace({
            pathname: '/verify-email',
            params: { email: normalizedEmail },
          });
          return;
        }
        setErrorMessage(getSignInErrorMessage(result.failure.category));
      }
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [email, password, signIn]);

  return (
    <AuthFormLayout
      backAccessibilityLabel="Back to Welcome"
      developmentAction={<DevelopmentNavigationAction />}
      onBack={() => router.replace('/welcome')}
      title="welcome back">
      <View style={authFormStyles.fields}>
        <AuthTextField
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
          label="Email"
          editable={!isSubmitting}
          onChangeText={(value) => {
            setEmail(value);
            setErrorMessage(null);
            setIsNoticeDismissed(true);
          }}
          textContentType="emailAddress"
          value={email}
        />
        <AuthTextField
          autoComplete="current-password"
          editable={!isSubmitting}
          label="Password"
          onChangeText={(value) => {
            setPassword(value);
            setErrorMessage(null);
            setIsNoticeDismissed(true);
          }}
          onSubmitEditing={() => {
            void handleSignIn();
          }}
          returnKeyType="done"
          secureTextEntry
          textContentType="password"
          value={password}
        />
      </View>

      <View style={styles.errorSlot}>
        {errorMessage || noticeMessage ? (
          <AppText
            accessibilityLiveRegion="polite"
            accessibilityRole={errorMessage ? 'alert' : undefined}
            color={errorMessage ? 'primaryAction' : 'primaryText'}
            style={styles.errorText}
            variant="bodySmall">
            {errorMessage ?? noticeMessage}
          </AppText>
        ) : null}
      </View>

      <AppButton
        label="Sign In"
        loading={isSubmitting}
        onPress={() => {
          void handleSignIn();
        }}
        style={authFormStyles.submit}
        textColor="textOnDark"
      />
      <View style={authFormStyles.links}>
        <AuthTextLink
          label="Forgot Password?"
          onPress={() => router.push('/forgot-password')}
          style={authFormStyles.link}
        />
        <AuthTextLink
          label="New to UnWind? Register"
          onPress={() => router.push('/register')}
          style={authFormStyles.link}
        />
      </View>
    </AuthFormLayout>
  );
}

function getSignInErrorMessage(category: SignInFailureCategory) {
  switch (category) {
    case 'invalid-credentials':
      return 'Email or password is incorrect.';
    case 'email-not-confirmed':
      return 'Verify your email address before signing in.';
    case 'network':
      return 'Unable to connect. Check your connection and try again.';
    default:
      return 'Sign In could not be completed. Please try again.';
  }
}

function getSignInNotice(notice: string | undefined) {
  switch (notice) {
    case 'session-invalid':
      return 'Your session is no longer valid. Please sign in again.';
    case 'password-updated':
      return 'Your password has been updated. Sign in with your new password.';
    default:
      return null;
  }
}

function DevelopmentNavigationAction() {
  const { enterDevelopmentBypass } = useAuth();

  if (!__DEV__) {
    return null;
  }

  return (
    <View style={authFormStyles.devSection}>
      <AppButton
        label="DEV: Continue to authenticated app"
        onPress={() => {
          enterDevelopmentBypass();
          router.replace('/landing');
        }}
        style={authFormStyles.devButton}
        textColor="textOnDark"
        textVariant="caption"
        variant="secondary"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  errorSlot: {
    justifyContent: 'center',
    minHeight: theme.spacing[8],
  },
  errorText: {
    textAlign: 'center',
  },
});
