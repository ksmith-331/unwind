import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/app-button';
import { AppText, manropeFontFamilies } from '@/components/app-text';
import { ConfirmationAlert } from '@/components/confirmation-alert';
import { NoticeAlert } from '@/components/notice-alert';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';

const emailFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ChangeEmailRoute() {
  const [newEmail, setNewEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmationVisible, setIsConfirmationVisible] = useState(false);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);
  const {
    isAuthenticated,
    isDevelopmentBypass,
    requestEmailChange,
    user,
    verifyCurrentPasswordForEmailChange,
  } = useAuth();

  const currentEmail = user?.email?.trim().toLowerCase() ?? '';
  const normalizedNewEmail = useMemo(() => newEmail.trim().toLowerCase(), [newEmail]);

  if (!isAuthenticated || isDevelopmentBypass) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        <View style={styles.header}>
          <Pressable
            accessibilityLabel="Back to Security"
            accessibilityRole="button"
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
            <SymbolView
              name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
              size={22}
              tintColor={theme.colors.navigation}
            />
          </Pressable>
          <AppText color="primaryText" style={styles.headerTitle} variant="heading2">
            Change Email
          </AppText>
        </View>
        <View style={styles.emptyState}>
          <AppText color="primaryText" style={styles.message} variant="body">
            Sign in with an UnWind account to change its email address.
          </AppText>
        </View>
      </SafeAreaView>
    );
  }

  const validateInputs = () => {
    if (!currentEmail) {
      return 'Your account email is unavailable. Please sign in again.';
    }

    if (!normalizedNewEmail) {
      return 'Enter your new email address.';
    }
    if (!emailFormat.test(normalizedNewEmail)) {
      return 'Enter a valid email address.';
    }
    if (normalizedNewEmail === currentEmail) {
      return 'Enter a new email address different from your current email.';
    }
    if (!currentPassword) {
      return 'Enter your current password.';
    }

    return null;
  };

  const handleRequestConfirmation = async () => {
    if (isSubmittingRef.current) {
      return;
    }

    const validationError = validateInputs();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const verificationResult =
        await verifyCurrentPasswordForEmailChange(currentPassword);
      if (!verificationResult.success) {
        setErrorMessage(
          verificationResult.category === 'invalid-credentials'
            ? 'Your current password is incorrect.'
            : verificationResult.category === 'network'
              ? 'Unable to connect. Check your connection and try again.'
              : verificationResult.category === 'not-authenticated'
                ? 'Your session is no longer valid. Please sign in again.'
                : 'We could not verify your password. Please try again.',
        );
        return;
      }

      setIsConfirmationVisible(true);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleConfirmEmailChange = async () => {
    if (isSubmittingRef.current) {
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const requestResult = await requestEmailChange(normalizedNewEmail);
      if (!requestResult.success) {
        setErrorMessage(
          requestResult.category === 'email-taken'
            ? 'That email address is already in use.'
            : requestResult.category === 'rate-limited'
              ? 'Too many email change requests were sent. Please wait and try again.'
              : requestResult.category === 'network'
                ? 'Unable to connect. Check your connection and try again.'
                : requestResult.category === 'not-authenticated'
                  ? 'Your session is no longer valid. Please sign in again.'
                  : 'Your email could not be updated. Please try again.',
        );
        return;
      }

      setIsConfirmationVisible(false);
      setCurrentPassword('');
      setNoticeMessage(
        "We've sent a verification link to your new email address. Follow the link to complete your email change.",
      );
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Back to Security"
          accessibilityRole="button"
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={22}
            tintColor={theme.colors.navigation}
          />
        </Pressable>
        <AppText color="primaryText" style={styles.headerTitle} variant="heading2">
          Change Email
        </AppText>
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <AppText color="primaryText" style={styles.currentEmailText} variant="body">
          Current Email: {currentEmail || 'Unavailable'}
        </AppText>

        <View style={styles.fieldGroup}>
          <AppText color="primaryText" variant="body">
            New Email
          </AppText>
          <View style={styles.inputContainer}>
            <TextInput
              accessibilityLabel="New Email"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              editable={!isSubmitting}
              keyboardType="email-address"
              onChangeText={(value) => {
                setNewEmail(value);
                setErrorMessage(null);
              }}
              style={styles.input}
              textContentType="emailAddress"
              value={newEmail}
            />
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <AppText color="primaryText" variant="body">
            Password
          </AppText>
          <View style={styles.inputContainer}>
            <TextInput
              accessibilityLabel="Password"
              autoComplete="current-password"
              editable={!isSubmitting}
              onChangeText={(value) => {
                setCurrentPassword(value);
                setErrorMessage(null);
              }}
              secureTextEntry
              style={styles.input}
              textContentType="password"
              value={currentPassword}
            />
          </View>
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
          label="Update Email"
          loading={isSubmitting}
          onPress={() => {
            void handleRequestConfirmation();
          }}
          style={styles.updateButton}
          textColor="textOnDark"
        />
      </ScrollView>

      <ConfirmationAlert
        actions={[
          {
            id: 'confirm-email-change',
            label: 'Yes',
            onPress: async () => {
              await handleConfirmEmailChange();
            },
            disabled: isSubmitting,
          },
          {
            id: 'cancel',
            label: 'No',
            onPress: () => {
              setIsConfirmationVisible(false);
            },
          },
        ]}
        description={`To change your email, we'll send a verification link to your new address. You can continue using UnWind while the change is pending.
Continue and send the email?`}
        onDismiss={() => {
          setIsConfirmationVisible(false);
        }}
        title="Email Change"
        visible={isConfirmationVisible}
      />

      <NoticeAlert
        description={noticeMessage ?? ''}
        onAcknowledge={() => {
          setNoticeMessage(null);
        }}
        title="Email Change"
        visible={Boolean(noticeMessage)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: theme.colors.appBackground,
    flex: 1,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 56,
    paddingHorizontal: 17,
  },
  backButton: {
    alignItems: 'center',
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  headerTitle: {
    marginLeft: theme.spacing[3],
  },
  emptyState: {
    paddingHorizontal: 25,
    paddingTop: theme.spacing[5],
  },
  content: {
    gap: theme.spacing[3],
    paddingBottom: theme.spacing[7],
    paddingHorizontal: 25,
    paddingTop: theme.spacing[3],
  },
  currentEmailText: {
    marginBottom: 7,
  },
  fieldGroup: {
    gap: theme.spacing[2],
  },
  inputContainer: {
    ...theme.shadows.neutral,
    backgroundColor: theme.colors.surface,
    borderColor: '#D9D9D9',
    borderRadius: theme.radii.small,
    borderWidth: 1,
    height: 40,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing[4],
  },
  input: {
    color: theme.colors.primaryText,
    fontFamily: manropeFontFamilies.regular,
    fontSize: theme.typography.body.fontSize,
    height: 40,
    paddingVertical: 0,
    width: '100%',
  },
  updateButton: {
    alignSelf: 'center',
    backgroundColor: theme.colors.navigation,
    height: 45,
    marginTop: 12,
    minHeight: 45,
    width: 272,
  },
  message: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.65,
  },
});
