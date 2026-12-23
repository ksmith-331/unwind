import { useMemo } from 'react';

import {
  ConfirmationAlert,
  type ConfirmationAlertAction,
} from '@/components/confirmation-alert';

type NoticeAlertProps = {
  visible: boolean;
  title: string;
  description: string;
  acknowledgeLabel?: string;
  dismissible?: boolean;
  onAcknowledge?: () => void | Promise<void>;
  onDismiss?: () => void;
};

export function NoticeAlert({
  visible,
  title,
  description,
  acknowledgeLabel = 'OK',
  dismissible = false,
  onAcknowledge,
  onDismiss,
}: NoticeAlertProps) {
  const acknowledgeAction = useMemo<ConfirmationAlertAction>(
    () => ({
      id: 'acknowledge',
      label: acknowledgeLabel,
      onPress: onAcknowledge,
    }),
    [acknowledgeLabel, onAcknowledge],
  );

  return (
    <ConfirmationAlert
      actions={[acknowledgeAction]}
      description={description}
      dismissible={dismissible}
      onDismiss={onDismiss}
      title={title}
      visible={visible}
    />
  );
}
