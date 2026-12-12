import { Redirect, router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { AuthFormLayout, authFormStyles } from '@/components/auth-form-layout';
import { AuthTextField } from '@/components/auth-text-field';
import { AuthTextLink } from '@/components/auth-text-link';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';

export default function NewPasswordRoute() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isCompletingRecovery, setIsCompletingRecovery] = useState(false);
  const isSubmittingRef = useRef(false);
  const isLeavingRef = useRef(false);
  const {
    clearLocalAuthSession,
    isAuthenticated,
    isPasswordRecovery,
    updatePassword,
  } = useAuth();

  const handleReturnToSignIn = async () => {
    if (isLeavingRef.current || isSubmittingRef.current) {
      return;
    }

    isLeavingRef.current = true;
    setIsLeaving(true);
    setErrorMessage(null);
    try {
      if (await clearLocalAuthSession()) {
        router.replace('/sign-in');
      } else {
        setErrorMessage('Unable to end the recovery session. Please try again.');
      }
    } finally {
      isLeavingRef.current = false;
      setIsLeaving(false);
    }
  };

  if (!isPasswordRecovery && !isCompletingRecovery) {
    return <Redirect href={isAuthenticated ? '/' : '/sign-in'} />;
  }

  const handleSubmit = async () => {
    if (isSubmittingRef.current || isLeavingRef.current) {
      return;
    }
    if (!password) {
      setErrorMessage('Enter a new password.');
      setStatusMessage(null);
      return;
    }
    if (!confirmPassword) {
      setErrorMessage('Confirm your new password.');
      setStatusMessage(null);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      setStatusMessage(null);
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const result = await updatePassword(password);
      if (!result.success) {
        setErrorMessage(getPasswordUpdateErrorMessage(result.category));
        return;
      }

      setPassword('');
      setConfirmPassword('');
      setIsCompletingRecovery(true);
      setStatusMessage('Password updated. Returning to Sign In…');
      if (await clearLocalAuthSession()) {
        router.replace({
          pathname: '/sign-in',
          params: { notice: 'password-updated' },
        });
      } else {
        setIsCompletingRecovery(false);
        setStatusMessage(null);
        setErrorMessage(
          'Your password was updated, but the recovery session could not be ended. Please try again.',
        );
      }
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <AuthFormLayout showBackButton={false} title="set a new password">
      <View style={authFormStyles.fields}>
        <AuthTextField
          autoComplete="new-password"
          editable={!isSubmitting && !isLeaving}
          label="New Password"
          onChangeText={(value) => {
            setPassword(value);
            setErrorMessage(null);
            setStatusMessage(null);
          }}
          secureTextEntry
          textContentType="newPassword"
          value={password}
        />
        <AuthTextField
          autoComplete="new-password"
          editable={!isSubmitting && !isLeaving}
          label="Confirm Password"
          onChangeText={(value) => {
            setConfirmPassword(value);
            setErrorMessage(null);
            setStatusMessage(null);
          }}
          secureTextEntry
          textContentType="newPassword"
          value={confirmPassword}
        />
      </View>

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
      </View>

      <AppButton
        disabled={isLeaving}
        label="Update Password"
        loading={isSubmitting}
        onPress={() => {
          void handleSubmit();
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

function getPasswordUpdateErrorMessage(
  category:
    | 'password-policy'
    | 'reauthentication-needed'
    | 'not-authenticated'
    | 'network'
    | 'unexpected',
) {
  switch (category) {
    case 'password-policy':
      return 'Your password does not meet the current security requirements.';
    case 'reauthentication-needed':
      return 'This recovery session needs to be refreshed. Request a new recovery link and try again.';
    case 'not-authenticated':
      return 'Your recovery session is no longer available. Request a new recovery link.';
    case 'network':
      return 'Unable to connect. Check your connection and try again.';
    default:
      return 'Your password could not be updated. Please try again.';
  }
}

const styles = StyleSheet.create({
  feedback: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: theme.spacing[8],
  },
  message: {
    textAlign: 'center',
  },
});
