import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { AuthFormLayout, authFormStyles } from '@/components/auth-form-layout';
import { AuthTextField } from '@/components/auth-text-field';
import { AuthTextLink } from '@/components/auth-text-link';
import {
  useAuth,
  type SignUpFailureCategory,
} from '@/providers/auth-provider';
import { theme } from '@/theme';

const emailFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterRoute() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const { signUp } = useAuth();

  const handleRegister = async () => {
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
      setErrorMessage('Enter a password.');
      return;
    }
    if (!confirmPassword) {
      setErrorMessage('Confirm your password.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await signUp(normalizedEmail, password);
      if (!result.success) {
        setErrorMessage(getSignUpErrorMessage(result.category));
        return;
      }

      router.replace({
        pathname: '/verify-email',
        params: { email: normalizedEmail },
      });
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <AuthFormLayout
      backAccessibilityLabel="Back to Welcome"
      onBack={() => router.replace('/welcome')}
      title="create your account">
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
          }}
          textContentType="emailAddress"
          value={email}
        />
        <AuthTextField
          autoComplete="new-password"
          editable={!isSubmitting}
          label="Password"
          onChangeText={(value) => {
            setPassword(value);
            setErrorMessage(null);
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
          }}
          secureTextEntry
          textContentType="newPassword"
          value={confirmPassword}
        />
      </View>

      <View style={styles.errorSlot}>
        {errorMessage ? (
          <AppText
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
            color="primaryAction"
            style={styles.errorText}
            variant="bodySmall">
            {errorMessage}
          </AppText>
        ) : null}
      </View>

      <AppButton
        label="Register"
        loading={isSubmitting}
        onPress={() => {
          void handleRegister();
        }}
        style={authFormStyles.submit}
        textColor="textOnDark"
      />
      <AuthTextLink
        label="Already have an account? Sign In"
        onPress={() => router.replace('/sign-in')}
        style={authFormStyles.link}
      />
    </AuthFormLayout>
  );
}

function getSignUpErrorMessage(category: SignUpFailureCategory) {
  switch (category) {
    case 'password-policy':
      return 'Your password does not meet the current security requirements.';
    case 'rate-limited':
      return 'Too many verification emails were requested. Please wait before trying again.';
    case 'network':
      return 'Unable to connect. Check your connection and try again.';
    default:
      return 'Registration could not be completed. Please try again.';
  }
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
