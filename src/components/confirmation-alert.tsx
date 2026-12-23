import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { theme } from '@/theme';

type ConfirmationActionTone = 'default' | 'destructive';

export type ConfirmationAlertAction = {
  id: string;
  label: string;
  onPress?: () => void | Promise<void>;
  tone?: ConfirmationActionTone;
  disabled?: boolean;
  loading?: boolean;
  accessibilityLabel?: string;
};

type ConfirmationAlertProps = {
  visible: boolean;
  title: string;
  description: string;
  actions: readonly ConfirmationAlertAction[];
  dismissible?: boolean;
  onDismiss?: () => void;
};

function isThenable(value: unknown): value is Promise<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'then' in value &&
    typeof value.then === 'function'
  );
}

export function ConfirmationAlert({
  visible,
  title,
  description,
  actions,
  dismissible = true,
  onDismiss,
}: ConfirmationAlertProps) {
  const [pendingActionId, setPendingActionId] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  useEffect(() => {
    if (!visible) {
      setPendingActionId(null);
    }
  }, [visible]);

  const cardMaxHeight = useMemo(() => {
    return Math.max(
      240,
      windowHeight - insets.top - insets.bottom - theme.spacing[7],
    );
  }, [insets.bottom, insets.top, windowHeight]);

  const requestDismiss = useCallback(() => {
    if (!dismissible || pendingActionId) {
      return;
    }
    onDismiss?.();
  }, [dismissible, onDismiss, pendingActionId]);

  const handleActionPress = useCallback(
    async (action: ConfirmationAlertAction) => {
      if (pendingActionId || action.disabled || action.loading) {
        return;
      }

      const result = action.onPress?.();
      if (!isThenable(result)) {
        return;
      }

      setPendingActionId(action.id);
      try {
        await result;
      } finally {
        setPendingActionId(null);
      }
    },
    [pendingActionId],
  );

  return (
    <Modal
      animationType="fade"
      hardwareAccelerated
      onRequestClose={requestDismiss}
      presentationStyle="overFullScreen"
      statusBarTranslucent
      transparent
      visible={visible}>
      <View style={styles.overlay}>
        <Pressable
          accessibilityElementsHidden
          accessibilityLabel="Dismiss alert"
          accessibilityRole="button"
          importantForAccessibility="no-hide-descendants"
          onPress={requestDismiss}
          style={StyleSheet.absoluteFill}
        />
        <View accessibilityViewIsModal style={[styles.card, { maxHeight: cardMaxHeight }]}>
          <View style={styles.textContent}>
            <AppText color="primaryText" style={styles.title} variant="heading3">
              {title}
            </AppText>
            <ScrollView
              alwaysBounceVertical={false}
              bounces={false}
              contentContainerStyle={styles.messageContent}
              style={styles.messageScroll}>
              <AppText color="primaryText" style={styles.description} variant="bodySmall">
                {description}
              </AppText>
            </ScrollView>
          </View>
          <View style={styles.actions}>
            {actions.map((action) => {
              const isPending = pendingActionId === action.id;
              return (
                <AppButton
                  accessibilityLabel={action.accessibilityLabel}
                  disabled={
                    pendingActionId !== null ||
                    action.disabled === true ||
                    action.loading === true
                  }
                  key={action.id}
                  label={action.label}
                  loading={isPending || action.loading === true}
                  onPress={() => {
                    void handleActionPress(action);
                  }}
                  style={styles.actionButton}
                  textColor="textOnDark"
                  variant={action.tone === 'destructive' ? 'destructive' : 'outline'}
                />
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[6],
  },
  card: {
    ...theme.shadows.neutral,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.medium,
    maxWidth: 294,
    paddingHorizontal: theme.spacing[4],
    paddingTop: theme.spacing[5],
    width: '100%',
  },
  textContent: {
    alignItems: 'center',
    gap: theme.spacing[2],
  },
  title: {
    lineHeight: 32,
    textAlign: 'center',
  },
  messageScroll: {
    maxHeight: 260,
    minHeight: 0,
    width: '100%',
  },
  messageContent: {
    flexGrow: 1,
  },
  description: {
    lineHeight: 20,
    textAlign: 'center',
  },
  actions: {
    alignItems: 'center',
    columnGap: theme.spacing[4],
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    paddingBottom: theme.spacing[5],
    paddingTop: theme.spacing[5],
    rowGap: theme.spacing[3],
  },
  actionButton: {
    backgroundColor: theme.colors.navigation,
    borderColor: theme.colors.navigation,
    minWidth: 97,
  },
});
