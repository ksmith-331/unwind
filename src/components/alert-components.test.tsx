import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';

import { ConfirmationAlert } from '@/components/confirmation-alert';
import { NoticeAlert } from '@/components/notice-alert';

vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

vi.mock('react-native', async () => {
  const actual = await vi.importActual<typeof import('react-native')>('react-native');
  return {
    ...actual,
    Modal: ({
      children,
      visible,
    }: {
      children: ReactNode;
      visible: boolean;
    }) => (visible ? <>{children}</> : null),
  };
});

vi.mock('@/components/app-button', () => ({
  AppButton: ({
    accessibilityLabel,
    disabled,
    label,
    loading,
    onPress,
    variant,
  }: {
    accessibilityLabel?: string;
    disabled?: boolean;
    label: string;
    loading?: boolean;
    onPress: () => void;
    variant?: string;
  }) => (
    <button
      aria-label={accessibilityLabel ?? label}
      data-loading={loading ? 'true' : 'false'}
      data-variant={variant ?? ''}
      disabled={disabled}
      onClick={onPress}
      type="button">
      {label}
    </button>
  ),
}));

vi.mock('@/components/app-text', () => ({
  AppText: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

describe('alert components', () => {
  it('executes confirmation actions', () => {
    const confirm = vi.fn();

    render(
      <ConfirmationAlert
        actions={[
          { id: 'cancel', label: 'Cancel' },
          { id: 'confirm', label: 'Confirm', onPress: confirm },
        ]}
        description="Are you sure?"
        title="Confirm"
        visible
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(confirm).toHaveBeenCalledTimes(1);
  });

  it('keeps cancellation separate from destructive mutation actions', () => {
    const cancel = vi.fn();
    const destructive = vi.fn();

    render(
      <ConfirmationAlert
        actions={[
          { id: 'cancel', label: 'Cancel', onPress: cancel },
          {
            id: 'delete',
            label: 'Delete',
            onPress: destructive,
            tone: 'destructive',
          },
        ]}
        description="Delete this item?"
        title="Delete"
        visible
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(destructive).not.toHaveBeenCalled();
  });

  it('applies destructive action variant and renders multi-action layouts', () => {
    render(
      <ConfirmationAlert
        actions={[
          { id: 'cancel', label: 'Cancel' },
          { id: 'remove', label: 'Remove from In Progress', tone: 'destructive' },
          { id: 'restart', label: 'Restart from 0%' },
        ]}
        description="Choose restart behavior."
        title="Restart"
        visible
      />,
    );

    const destructiveButton = screen.getByRole('button', {
      name: 'Remove from In Progress',
    });
    expect(destructiveButton.getAttribute('data-variant')).toBe('destructive');
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Restart from 0%' })).toBeTruthy();
  });

  it('acknowledges notice alerts', () => {
    const acknowledge = vi.fn();

    render(
      <NoticeAlert
        description="This is an acknowledgement."
        onAcknowledge={acknowledge}
        title="Notice"
        visible
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    expect(acknowledge).toHaveBeenCalledTimes(1);
  });

  it('prevents duplicate async confirmation submissions and exposes loading state', async () => {
    let resolveAction: () => void = () => undefined;
    const confirm = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveAction = () => resolve();
        }),
    );

    render(
      <ConfirmationAlert
        actions={[
          { id: 'cancel', label: 'Cancel' },
          { id: 'confirm', label: 'Confirm', onPress: confirm },
        ]}
        description="Run async action?"
        title="Confirm"
        visible
      />,
    );

    const confirmButton = screen.getByRole('button', { name: 'Confirm' });
    fireEvent.click(confirmButton);
    fireEvent.click(confirmButton);

    expect(confirm).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect((screen.getByRole('button', { name: 'Confirm' }) as HTMLButtonElement).disabled).toBe(
        true,
      );
    });

    resolveAction();
    await waitFor(() => {
      expect((screen.getByRole('button', { name: 'Confirm' }) as HTMLButtonElement).disabled).toBe(
        false,
      );
    });
  });

  it('honors dismissal behavior', () => {
    const onDismiss = vi.fn();

    const { rerender } = render(
      <ConfirmationAlert
        actions={[{ id: 'ok', label: 'OK' }]}
        description="Dismiss me."
        onDismiss={onDismiss}
        title="Dismiss"
        visible
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss alert' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);

    rerender(
      <ConfirmationAlert
        actions={[{ id: 'ok', label: 'OK' }]}
        description="Dismiss me."
        dismissible={false}
        onDismiss={onDismiss}
        title="Dismiss"
        visible
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss alert' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
