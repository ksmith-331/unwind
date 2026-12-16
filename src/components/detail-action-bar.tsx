import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import type { DetailAction, DetailActionId } from '@/types/detail-action';
import { theme } from '@/theme';

type DetailActionBarProps = {
  actions: readonly DetailAction[];
  disabledActionIds?: readonly DetailActionId[];
  loadingActionId?: DetailActionId | null;
  onAction: (action: DetailAction) => void;
};

const ACTION_ICONS: Record<
  DetailActionId,
  ComponentProps<typeof SymbolView>['name']
> = {
  start: { ios: 'play.circle', android: 'play_circle', web: 'play_circle' },
  continue: { ios: 'arrow.right.circle', android: 'arrow_circle_right', web: 'arrow_circle_right' },
  edit: { ios: 'square.and.pencil', android: 'edit', web: 'edit' },
  remix: { ios: 'square.and.pencil', android: 'edit', web: 'edit' },
  complete: { ios: 'checkmark.circle', android: 'check_circle', web: 'check_circle' },
  save: { ios: 'bookmark', android: 'bookmark_border', web: 'bookmark_border' },
  'remove-saved': { ios: 'bookmark.fill', android: 'bookmark', web: 'bookmark' },
  restart: { ios: 'arrow.counterclockwise', android: 'restart_alt', web: 'restart_alt' },
  delete: { ios: 'trash', android: 'delete', web: 'delete' },
  duplicate: { ios: 'doc.on.doc', android: 'content_copy', web: 'content_copy' },
};

export function DetailActionBar({
  actions,
  disabledActionIds = [],
  loadingActionId = null,
  onAction,
}: DetailActionBarProps) {
  const disabledActions = new Set(disabledActionIds);

  return (
    <View style={styles.bar}>
      {actions.map((action) => {
        const isDisabled = disabledActions.has(action.id);
        const isLoading = loadingActionId === action.id;

        return (
          <Pressable
            accessibilityLabel={isLoading ? `${action.label} in progress` : action.label}
            accessibilityRole="button"
            accessibilityState={{ disabled: isDisabled, busy: isLoading }}
            disabled={isDisabled}
            key={action.id}
            onPress={() => onAction(action)}
            style={({ pressed }) => [
              styles.action,
              isDisabled && styles.disabled,
              pressed && !isDisabled && styles.pressed,
            ]}>
            {isLoading ? (
              <ActivityIndicator
                color={theme.colors.textOnDark}
                size="small"
              />
            ) : (
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                name={ACTION_ICONS[action.id]}
                size={24}
                tintColor={theme.colors.textOnDark}
              />
            )}
            <AppText color="textOnDark" style={styles.label} variant="caption">
              {action.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    ...theme.shadows.neutral,
    alignItems: 'stretch',
    alignSelf: 'center',
    backgroundColor: theme.colors.navigation,
    borderRadius: theme.radii.medium,
    flexDirection: 'row',
    gap: theme.spacing[1],
    justifyContent: 'center',
    maxWidth: '100%',
    paddingHorizontal: theme.spacing[2],
    paddingVertical: theme.spacing[2],
  },
  action: {
    alignItems: 'center',
    flexBasis: 64,
    flexGrow: 0,
    flexShrink: 1,
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 48,
  },
  label: {
    marginTop: theme.spacing[1],
    maxWidth: '100%',
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.4,
  },
});
