import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';

import DeleteAccountRoute from '@/app/(app)/profile/delete-account';

const {
  useAuthMock,
  routerBackMock,
  routerReplaceMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  routerBackMock: vi.fn(),
  routerReplaceMock: vi.fn(),
}));

vi.mock('expo-router', () => ({
  router: {
    back: routerBackMock,
    replace: routerReplaceMock,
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
    onAcknowledge,
  }: {
    description: string;
    title: string;
    visible: boolean;
    onAcknowledge: () => void;
  }) =>
    visible ? (
      <div>
        <span>{title}</span>
        <span>{description}</span>
        <button onClick={onAcknowledge} type="button">
          OK
        </button>
      </div>
    ) : null,
}));

describe('DeleteAccountRoute', () => {
  beforeEach(() => {
    useAuthMock.mockReset();
    routerBackMock.mockReset();
    routerReplaceMock.mockReset();
  });

  it('maps incorrect passwords to friendly errors', async () => {
    const verifyCurrentPasswordForAccountDeletion = vi.fn(async () => ({
      success: false,
      category: 'invalid-credentials',
    }));
    const confirmAccountDeletion = vi.fn(async () => ({ success: true }));

    useAuthMock.mockReturnValue({
      clearLocalAuthSession: vi.fn(async () => true),
      confirmAccountDeletion,
      isAuthenticated: true,
      isDevelopmentBypass: false,
      verifyCurrentPasswordForAccountDeletion,
    });

    render(<DeleteAccountRoute />);
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'wrong-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Delete Account' }));

    await waitFor(() => {
      expect(screen.getByText('Your current password is incorrect.')).toBeTruthy();
    });
    expect(screen.queryByRole('button', { name: 'Yes' })).toBeNull();
    expect(confirmAccountDeletion).not.toHaveBeenCalled();
  });

  it('cancels confirmation without requesting deletion', async () => {
    const verifyCurrentPasswordForAccountDeletion = vi.fn(async () => ({
      success: true,
      proof: { proof: 'proof-token', expiresAt: '2027-01-01T00:00:00.000Z' },
    }));
    const confirmAccountDeletion = vi.fn(async () => ({ success: true }));

    useAuthMock.mockReturnValue({
      clearLocalAuthSession: vi.fn(async () => true),
      confirmAccountDeletion,
      isAuthenticated: true,
      isDevelopmentBypass: false,
      verifyCurrentPasswordForAccountDeletion,
    });

    render(<DeleteAccountRoute />);
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Delete Account' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Yes' })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'No' }));

    expect(confirmAccountDeletion).not.toHaveBeenCalled();
  });

  it('retries with a replacement proof and then succeeds', async () => {
    const verifyCurrentPasswordForAccountDeletion = vi.fn(async () => ({
      success: true,
      proof: { proof: 'proof-1', expiresAt: '2027-01-01T00:00:00.000Z' },
    }));
    const confirmAccountDeletion = vi
      .fn()
      .mockResolvedValueOnce({
        success: false,
        category: 'retryable',
        retryProof: { proof: 'proof-2', expiresAt: '2027-01-01T00:00:00.000Z' },
      })
      .mockResolvedValueOnce({ success: true });

    useAuthMock.mockReturnValue({
      clearLocalAuthSession: vi.fn(async () => true),
      confirmAccountDeletion,
      isAuthenticated: true,
      isDevelopmentBypass: false,
      verifyCurrentPasswordForAccountDeletion,
    });

    render(<DeleteAccountRoute />);
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Delete Account' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Yes' })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Yes' }));
    await waitFor(() => {
      expect(confirmAccountDeletion).toHaveBeenNthCalledWith(1, 'proof-1');
    });
    await waitFor(() => {
      expect(
        screen.getByText(
          'Account deletion could not be completed. Confirm deletion again to retry.',
        ),
      ).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Yes' }));
    await waitFor(() => {
      expect(confirmAccountDeletion).toHaveBeenNthCalledWith(2, 'proof-2');
    });
  });

  it('clears local session and navigates to sign-in after acknowledgement', async () => {
    const clearLocalAuthSession = vi.fn(async () => true);
    const verifyCurrentPasswordForAccountDeletion = vi.fn(async () => ({
      success: true,
      proof: { proof: 'proof-token', expiresAt: '2027-01-01T00:00:00.000Z' },
    }));
    const confirmAccountDeletion = vi.fn(async () => ({ success: true }));

    useAuthMock.mockReturnValue({
      clearLocalAuthSession,
      confirmAccountDeletion,
      isAuthenticated: true,
      isDevelopmentBypass: false,
      verifyCurrentPasswordForAccountDeletion,
    });

    render(<DeleteAccountRoute />);
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'correct-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Delete Account' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Yes' })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Yes' }));

    await waitFor(() => {
      expect(screen.getByText('Your account has been deleted.')).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'OK' }));

    await waitFor(() => {
      expect(clearLocalAuthSession).toHaveBeenCalledTimes(1);
      expect(routerReplaceMock).toHaveBeenCalledWith('/sign-in');
    });
  });
});
