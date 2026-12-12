import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { AuthFormLayout, authFormStyles } from '@/components/auth-form-layout';
import { AuthTextField } from '@/components/auth-text-field';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';

export default function SecurityRoute() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const { isAuthenticated, isDevelopmentBypass, updatePassword } = useAuth();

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

  const handleSubmit = async () => {
    if (isSubmittingRef.current) {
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
      setStatusMessage('Your password has been updated.');
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <AuthFormLayout
      backAccessibilityLabel="Back to Settings"
      onBack={() => router.back()}
      title="change password">
      <View style={authFormStyles.fields}>
        <AuthTextField
          autoComplete="new-password"
          editable={!isSubmitting}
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
          editable={!isSubmitting}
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
        label="Change Password"
        loading={isSubmitting}
        onPress={() => {
          void handleSubmit();
        }}
        style={authFormStyles.submit}
        textColor="textOnDark"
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
      return 'Please sign in again before changing your password.';
    case 'not-authenticated':
      return 'Please sign in again before changing your password.';
    case 'network':
      return 'Unable to connect. Check your connection and try again.';
    default:
      return 'Your password could not be changed. Please try again.';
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
