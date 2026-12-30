import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useRef, useState } from 'react';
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
import type { AccountDeletionProof } from '@/providers/auth-provider';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';

const DELETE_ACCOUNT_CONFIRMATION_DESCRIPTION = `Your patterns, tutorials, and reviews will be preserved and marked as anonymous for the reference of other users. All personal data, including your inventory items, history, stats, and profile data will be permanently deleted.

Are you sure you would like to delete your account?`;
const DELETE_ACCOUNT_ACKNOWLEDGEMENT_DESCRIPTION = 'Your account has been deleted.';

export default function DeleteAccountRoute() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmationVisible, setIsConfirmationVisible] = useState(false);
  const [isAcknowledgementVisible, setIsAcknowledgementVisible] = useState(false);
  const [proof, setProof] = useState<AccountDeletionProof | null>(null);
  const isSubmittingRef = useRef(false);
  const {
    clearLocalAuthSession,
    confirmAccountDeletion,
    isAuthenticated,
    isDevelopmentBypass,
    verifyCurrentPasswordForAccountDeletion,
  } = useAuth();

  if (!isAuthenticated || isDevelopmentBypass) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        <View style={styles.header}>
          <Pressable
            accessibilityLabel="Back to Settings"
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
            Delete Account
          </AppText>
        </View>
        <View style={styles.emptyState}>
          <AppText color="primaryText" style={styles.message} variant="body">
            Sign in with an UnWind account to delete it.
          </AppText>
        </View>
      </SafeAreaView>
    );
  }

  const handleRequestConfirmation = async () => {
    if (isSubmittingRef.current) {
      return;
    }

    if (!currentPassword.trim()) {
      setErrorMessage('Enter your current password.');
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const verificationResult =
        await verifyCurrentPasswordForAccountDeletion(currentPassword);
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

      setProof(verificationResult.proof);
      setIsConfirmationVisible(true);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleConfirmDeletion = async () => {
    if (isSubmittingRef.current || !proof) {
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const confirmationResult = await confirmAccountDeletion(proof.proof);
      if (confirmationResult.success) {
        setIsConfirmationVisible(false);
        setProof(null);
        setCurrentPassword('');
        setIsAcknowledgementVisible(true);
        return;
      }

      if (confirmationResult.category === 'retryable') {
        if (confirmationResult.retryProof) {
          setProof(confirmationResult.retryProof);
          setErrorMessage(
            'Account deletion could not be completed. Confirm deletion again to retry.',
          );
          return;
        }

        setProof(null);
        setIsConfirmationVisible(false);
        setErrorMessage('Account deletion could not be completed. Verify your password and retry.');
        return;
      }

      if (confirmationResult.category === 'proof-invalid') {
        setProof(null);
        setIsConfirmationVisible(false);
        setErrorMessage(
          'Your deletion confirmation expired or is no longer valid. Verify your password and try again.',
        );
        return;
      }

      setIsConfirmationVisible(false);
      setProof(null);
      setErrorMessage(
        confirmationResult.category === 'network'
          ? 'Unable to connect. Check your connection and try again.'
          : confirmationResult.category === 'not-authenticated'
            ? 'Your session is no longer valid. Please sign in again.'
            : 'Account deletion could not be completed. Please try again.',
      );
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleCancelConfirmation = () => {
    setIsConfirmationVisible(false);
    setProof(null);
  };

  const handleAcknowledgeDeletion = async () => {
    setIsAcknowledgementVisible(false);
    if (await clearLocalAuthSession()) {
      router.replace('/sign-in');
      return;
    }

    setErrorMessage('Your account was deleted, but this device could not sign out. Close and reopen the app.');
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Back to Settings"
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
          Delete Account
        </AppText>
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <AppText color="primaryText" style={styles.description} variant="body">
          Enter your password to continue.
        </AppText>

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
          label="Delete Account"
          loading={isSubmitting}
          onPress={() => {
            void handleRequestConfirmation();
          }}
          style={styles.deleteButton}
          textColor="textOnDark"
        />
      </ScrollView>

      <ConfirmationAlert
        actions={[
          {
            id: 'confirm-account-delete',
            label: 'Yes',
            onPress: async () => {
              await handleConfirmDeletion();
            },
            disabled: isSubmitting,
          },
          {
            id: 'cancel',
            label: 'No',
            onPress: handleCancelConfirmation,
          },
        ]}
        description={DELETE_ACCOUNT_CONFIRMATION_DESCRIPTION}
        onDismiss={handleCancelConfirmation}
        title="Delete Account"
        visible={isConfirmationVisible}
      />

      <NoticeAlert
        description={DELETE_ACCOUNT_ACKNOWLEDGEMENT_DESCRIPTION}
        onAcknowledge={() => {
          void handleAcknowledgeDeletion();
        }}
        title="Delete Account"
        visible={isAcknowledgementVisible}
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
  description: {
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
  deleteButton: {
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
