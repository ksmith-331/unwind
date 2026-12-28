import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';

import SecurityRoute from '@/app/(app)/profile/security';

const { useAuthMock, routerBackMock, routerPushMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  routerBackMock: vi.fn(),
  routerPushMock: vi.fn(),
}));

vi.mock('expo-router', () => ({
  router: {
    back: routerBackMock,
    push: routerPushMock,
  },
}));

vi.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('@/providers/auth-provider', () => ({
  useAuth: useAuthMock,
}));

vi.mock('@/components/app-back-header', () => ({
  AppBackHeader: ({
    title,
    onBack,
  }: {
    title: string;
    onBack: () => void;
  }) => (
    <div>
      <button onClick={onBack} type="button">
        Back
      </button>
      <span>{title}</span>
    </div>
  ),
}));

vi.mock('@/components/settings-row', () => ({
  SettingsRow: ({
    label,
    detail,
    onPress,
  }: {
    label: string;
    detail?: string;
    onPress?: () => void;
  }) => (
    <button onClick={onPress} type="button">
      {label}
      {detail ? ` ${detail}` : ''}
    </button>
  ),
}));

vi.mock('@/components/app-text', () => ({
  AppText: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

vi.mock('@/components/app-button', () => ({
  AppButton: ({
    label,
    onPress,
  }: {
    label: string;
    onPress: () => void;
  }) => (
    <button onClick={onPress} type="button">
      {label}
    </button>
  ),
}));

vi.mock('@/components/confirmation-alert', () => ({
  ConfirmationAlert: ({
    actions,
    title,
    visible,
  }: {
    actions: { id: string; label: string; onPress?: () => void }[];
    title: string;
    visible: boolean;
  }) =>
    visible ? (
      <div>
        <span>{title}</span>
        {actions.map((action) => (
          <button key={action.id} onClick={action.onPress} type="button">
            {action.label}
          </button>
        ))}
      </div>
    ) : null,
}));

vi.mock('@/components/notice-alert', () => ({
  NoticeAlert: ({
    description,
    title,
    visible,
  }: {
    description: string;
    title: string;
    visible: boolean;
  }) =>
    visible ? (
      <div>
        <span>{title}</span>
        <span>{description}</span>
      </div>
    ) : null,
}));

describe('SecurityRoute', () => {
  beforeEach(() => {
    useAuthMock.mockReset();
    routerBackMock.mockReset();
    routerPushMock.mockReset();
  });

  it('cancels password confirmation without requesting a reset email', () => {
    const requestPasswordReset = vi.fn();

    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      isDevelopmentBypass: false,
      requestPasswordReset,
      user: { email: 'current@example.com' },
    });

    render(<SecurityRoute />);

    fireEvent.click(screen.getByRole('button', { name: 'Change Password Send a secure password change email' }));
    expect(screen.getByText('Password Change')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'No' }));
    expect(requestPasswordReset).not.toHaveBeenCalled();
  });

  it('requests a password-change email once and keeps the user signed in', async () => {
    const requestPasswordReset = vi.fn(async () => ({ success: true }));

    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      isDevelopmentBypass: false,
      requestPasswordReset,
      user: { email: 'current@example.com' },
    });

    render(<SecurityRoute />);

    fireEvent.click(screen.getByRole('button', { name: 'Change Password Send a secure password change email' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes' }));

    await waitFor(() => {
      expect(requestPasswordReset).toHaveBeenCalledTimes(1);
    });
    expect(requestPasswordReset).toHaveBeenCalledWith('current@example.com');
    expect(
      screen.getByText(
        'A link to change your password has been sent to the email associated with your account.',
      ),
    ).toBeTruthy();
  });

  it('shows pending email state and navigates to change-email screen', () => {
    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      isDevelopmentBypass: false,
      requestPasswordReset: vi.fn(),
      user: { email: 'current@example.com', new_email: 'pending@example.com' },
    });

    render(<SecurityRoute />);

    expect(screen.getByRole('button', { name: 'Change Email Pending: pending@example.com' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Change Email Pending: pending@example.com' }));
    expect(routerPushMock).toHaveBeenCalledWith('/profile/change-email');
  });

  it('maps network failures to a friendly message', async () => {
    const requestPasswordReset = vi.fn(async () => ({
      success: false,
      category: 'network',
    }));

    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      isDevelopmentBypass: false,
      requestPasswordReset,
      user: { email: 'current@example.com' },
    });

    render(<SecurityRoute />);

    fireEvent.click(screen.getByRole('button', { name: 'Change Password Send a secure password change email' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes' }));

    await waitFor(() => {
      expect(
        screen.getByText('Unable to connect. Check your connection and try again.'),
      ).toBeTruthy();
    });
  });
});
