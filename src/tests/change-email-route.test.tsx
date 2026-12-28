import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';

import ChangeEmailRoute from '@/app/(app)/profile/change-email';

const {
  useAuthMock,
  routerBackMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  routerBackMock: vi.fn(),
}));

vi.mock('expo-router', () => ({
  router: {
    back: routerBackMock,
  },
}));

vi.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('expo-symbols', () => ({
  SymbolView: () => null,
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

vi.mock('@/components/app-text', () => ({
  manropeFontFamilies: {
    regular: 'Manrope-Regular',
    semiBold: 'Manrope-SemiBold',
    bold: 'Manrope-Bold',
  },
  AppText: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

vi.mock('@/components/app-button', () => ({
  AppButton: ({
    label,
    loading,
    onPress,
  }: {
    label: string;
    loading?: boolean;
    onPress: () => void;
  }) => (
    <button
      data-loading={loading ? 'true' : 'false'}
      onClick={onPress}
      type="button">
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

describe('ChangeEmailRoute', () => {
  beforeEach(() => {
    useAuthMock.mockReset();
    routerBackMock.mockReset();
  });

  it('rejects unchanged email addresses before any auth mutation', async () => {
    const verifyCurrentPasswordForEmailChange = vi.fn(async () => ({ success: true }));
    const requestEmailChange = vi.fn(async () => ({ success: true }));

    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      isDevelopmentBypass: false,
      requestEmailChange,
      user: { email: 'current@example.com' },
      verifyCurrentPasswordForEmailChange,
    });

    render(<ChangeEmailRoute />);
    fireEvent.change(screen.getByLabelText('New Email'), {
      target: { value: 'current@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'secret-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update Email' }));

    await waitFor(() => {
      expect(
        screen.getByText('Enter a new email address different from your current email.'),
      ).toBeTruthy();
    });
    expect(verifyCurrentPasswordForEmailChange).not.toHaveBeenCalled();
    expect(requestEmailChange).not.toHaveBeenCalled();
  });

  it('maps incorrect passwords to friendly errors', async () => {
    const verifyCurrentPasswordForEmailChange = vi.fn(async () => ({
      success: false,
      category: 'invalid-credentials',
    }));

    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      isDevelopmentBypass: false,
      requestEmailChange: vi.fn(),
      user: { email: 'current@example.com' },
      verifyCurrentPasswordForEmailChange,
    });

    render(<ChangeEmailRoute />);
    fireEvent.change(screen.getByLabelText('New Email'), {
      target: { value: 'updated@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'wrong-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update Email' }));

    await waitFor(() => {
      expect(screen.getByText('Your current password is incorrect.')).toBeTruthy();
    });
  });

  it('cancels confirmation without requesting email updates', async () => {
    const verifyCurrentPasswordForEmailChange = vi.fn(async () => ({ success: true }));
    const requestEmailChange = vi.fn(async () => ({ success: true }));

    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      isDevelopmentBypass: false,
      requestEmailChange,
      user: { email: 'current@example.com' },
      verifyCurrentPasswordForEmailChange,
    });

    render(<ChangeEmailRoute />);
    fireEvent.change(screen.getByLabelText('New Email'), {
      target: { value: 'updated@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update Email' }));

    await waitFor(() => {
      expect(screen.getByText('Email Change')).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'No' }));

    expect(requestEmailChange).not.toHaveBeenCalled();
  });

  it('requests email change after confirmation and shows acknowledgement', async () => {
    const verifyCurrentPasswordForEmailChange = vi.fn(async () => ({ success: true }));
    const requestEmailChange = vi.fn(async () => ({ success: true }));

    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      isDevelopmentBypass: false,
      requestEmailChange,
      user: { email: 'current@example.com' },
      verifyCurrentPasswordForEmailChange,
    });

    render(<ChangeEmailRoute />);
    fireEvent.change(screen.getByLabelText('New Email'), {
      target: { value: 'updated@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update Email' }));

    await waitFor(() => {
      expect(screen.getByText('Email Change')).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Yes' }));

    await waitFor(() => {
      expect(requestEmailChange).toHaveBeenCalledWith('updated@example.com');
    });
    expect(screen.getByText('Email Change')).toBeTruthy();
  });
});
