import { router, type Href } from 'expo-router';
import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppBackHeader } from '@/components/app-back-header';
import { AppText } from '@/components/app-text';
import { ConfirmationAlert } from '@/components/confirmation-alert';
import { NoticeAlert } from '@/components/notice-alert';
import { SettingsRow } from '@/components/settings-row';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';

function SettingsSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <AppText color="navigation" style={styles.sectionTitle} variant="bodySmallStrong">
        {title}
      </AppText>
      <View style={styles.rows}>{children}</View>
    </View>
  );
}

export default function SecurityRoute() {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmittingPasswordReset, setIsSubmittingPasswordReset] = useState(false);
  const [isPasswordConfirmationVisible, setIsPasswordConfirmationVisible] =
    useState(false);
  const [isResetNoticeVisible, setIsResetNoticeVisible] = useState(false);
  const isSubmittingPasswordResetRef = useRef(false);
  const { isAuthenticated, isDevelopmentBypass, requestPasswordReset, user } =
    useAuth();
  const pendingEmail = user?.new_email?.trim().toLowerCase() ?? '';

  if (!isAuthenticated || isDevelopmentBypass) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        <AppBackHeader title="Security" onBack={() => router.back()} />
        <View style={styles.emptyState}>
          <AppText color="primaryText" style={styles.message} variant="body">
            Sign in with an UnWind account to manage security settings.
          </AppText>
        </View>
      </SafeAreaView>
    );
  }

  const handleSendPasswordReset = async () => {
    if (isSubmittingPasswordResetRef.current) {
      return;
    }

    const email = user?.email?.trim().toLowerCase();
    if (!email) {
      setErrorMessage(
        'We could not find an email address for this account. Please try again later.',
      );
      return;
    }

    isSubmittingPasswordResetRef.current = true;
    setIsSubmittingPasswordReset(true);
    setErrorMessage(null);

    try {
      const result = await requestPasswordReset(email);
      if (!result.success) {
        setErrorMessage(
          result.category === 'rate-limited'
            ? 'Too many reset emails were requested. Please wait before trying again.'
            : result.category === 'network'
              ? 'Unable to connect. Check your connection and try again.'
              : 'The password reset email could not be sent. Please try again.',
        );
        return;
      }

      setIsPasswordConfirmationVisible(false);
      setIsResetNoticeVisible(true);
    } finally {
      isSubmittingPasswordResetRef.current = false;
      setIsSubmittingPasswordReset(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
      <AppBackHeader title="Security" onBack={() => router.back()} />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <SettingsSection title="Account Security">
          <SettingsRow
            detail={pendingEmail ? `Pending: ${pendingEmail}` : user?.email?.trim().toLowerCase()}
            label="Change Email"
            onPress={() => router.push('/profile/change-email' as Href)}
            showSeparator
            trailing={{ type: 'chevron' }}
          />
          <SettingsRow
            detail="Send a secure password change email"
            disabled={isSubmittingPasswordReset}
            label={isSubmittingPasswordReset ? 'Change Password (Sending...)' : 'Change Password'}
            onPress={() => {
              if (!isPasswordConfirmationVisible) {
                setIsPasswordConfirmationVisible(true);
                setErrorMessage(null);
              }
            }}
            trailing={{ type: 'chevron' }}
          />
        </SettingsSection>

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
      </ScrollView>

      <ConfirmationAlert
        actions={[
          {
            id: 'confirm-send-password-email',
            label: 'Yes',
            onPress: async () => {
              await handleSendPasswordReset();
            },
            disabled: isSubmittingPasswordReset,
          },
          {
            id: 'cancel',
            label: 'No',
            onPress: () => {
              setIsPasswordConfirmationVisible(false);
            },
          },
        ]}
        description="To update your password, a link will be sent to the email associated with your account. Continue and send the email?"
        onDismiss={() => {
          setIsPasswordConfirmationVisible(false);
        }}
        title="Password Change"
        visible={isPasswordConfirmationVisible}
      />
      <NoticeAlert
        description="A link to change your password has been sent to the email associated with your account."
        onAcknowledge={() => {
          setIsResetNoticeVisible(false);
        }}
        title="Password Change"
        visible={isResetNoticeVisible}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: theme.colors.appBackground,
    flex: 1,
  },
  content: {
    gap: theme.spacing[5],
    paddingBottom: theme.spacing[7],
    paddingHorizontal: theme.spacing[5],
    paddingTop: theme.spacing[3],
  },
  section: {
    gap: theme.spacing[2],
  },
  sectionTitle: {
    paddingHorizontal: theme.spacing[1],
  },
  rows: {
    backgroundColor: theme.colors.surface,
  },
  emptyState: {
    paddingHorizontal: theme.spacing[5],
    paddingTop: theme.spacing[5],
  },
  message: {
    textAlign: 'center',
  },
});
