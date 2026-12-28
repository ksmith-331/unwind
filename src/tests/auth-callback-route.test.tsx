import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';

import AuthCallbackRoute from '@/app/(public)/auth/callback';
import { resetConsumedAuthCallbackLinksForTests } from '@/utils/auth-route-access';

const { useAuthMock, useLinkingURLMock, clearInitialURLMock, routerReplaceMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useLinkingURLMock: vi.fn(),
  clearInitialURLMock: vi.fn(),
  routerReplaceMock: vi.fn(),
}));

vi.mock('expo-linking', () => ({
  clearInitialURL: clearInitialURLMock,
  useLinkingURL: useLinkingURLMock,
}));

vi.mock('expo-router', () => ({
  Redirect: ({ href }: { href: string }) => <span>Redirect:{href}</span>,
  router: {
    replace: routerReplaceMock,
  },
}));

vi.mock('@/providers/auth-provider', () => ({
  getAuthCallbackIntent: (url: string | null) =>
    url?.includes('type=recovery')
      ? 'recovery'
      : url?.includes('type=email_change')
        ? 'email_change'
        : 'unknown',
  useAuth: useAuthMock,
}));

vi.mock('@/components/auth-form-layout', () => ({
  AuthFormLayout: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  authFormStyles: { submit: {} },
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

vi.mock('@/components/auth-text-link', () => ({
  AuthTextLink: ({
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

describe('AuthCallbackRoute', () => {
  beforeEach(() => {
    resetConsumedAuthCallbackLinksForTests();
    useAuthMock.mockReset();
    useLinkingURLMock.mockReset();
    clearInitialURLMock.mockReset();
    routerReplaceMock.mockReset();
  });

  it('redirects recovery callbacks to the new-password screen', async () => {
    useLinkingURLMock.mockReturnValue('unwind://auth/callback?type=recovery&token_hash=hash');
    useAuthMock.mockReturnValue({
      clearLocalAuthSession: vi.fn(async () => true),
      completeAuthCallback: vi.fn(async () => ({ status: 'password-recovery-ready' })),
    });

    render(<AuthCallbackRoute />);

    await waitFor(() => {
      expect(screen.getByText('Redirect:/new-password')).toBeTruthy();
    });
    expect(clearInitialURLMock).toHaveBeenCalledTimes(1);
  });

  it('navigates to Sign In after verified email-change callback while signed in', async () => {
    useLinkingURLMock.mockReturnValue(
      'unwind://auth/callback?type=email_change&token_hash=hash',
    );
    const clearLocalAuthSession = vi.fn(async () => true);
    useAuthMock.mockReturnValue({
      clearLocalAuthSession,
      completeAuthCallback: vi.fn(async () => ({ status: 'email-change-verified' })),
    });

    render(<AuthCallbackRoute />);

    await waitFor(() => {
      expect(screen.getByText('Your new email address has been verified.')).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue to Sign In' }));
    await waitFor(() => {
      expect(clearLocalAuthSession).toHaveBeenCalledTimes(1);
    });
    expect(routerReplaceMock).toHaveBeenCalledWith('/sign-in');
    expect(clearInitialURLMock).toHaveBeenCalledTimes(2);
  });

  it('navigates to Sign In after verified email-change callback while already signed out', async () => {
    useLinkingURLMock.mockReturnValue(
      'unwind://auth/callback?type=email_change&token_hash=hash-two',
    );
    const clearLocalAuthSession = vi.fn(async () => true);
    useAuthMock.mockReturnValue({
      clearLocalAuthSession,
      completeAuthCallback: vi.fn(async () => ({ status: 'email-change-verified' })),
    });

    render(<AuthCallbackRoute />);

    await waitFor(() => {
      expect(screen.getByText('Your new email address has been verified.')).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue to Sign In' }));
    await waitFor(() => {
      expect(clearLocalAuthSession).toHaveBeenCalledTimes(1);
    });
    expect(routerReplaceMock).toHaveBeenCalledWith('/sign-in');
    expect(clearInitialURLMock).toHaveBeenCalledTimes(2);
  });

  it('prevents reopening a consumed email-change callback link from reprocessing', async () => {
    const url = 'unwind://auth/callback?type=email_change&token_hash=consumed';
    useLinkingURLMock.mockReturnValue(url);
    const completeAuthCallback = vi.fn(async () => ({
      status: 'email-change-verified',
    }));

    useAuthMock.mockReturnValue({
      clearLocalAuthSession: vi.fn(async () => true),
      completeAuthCallback,
    });

    const { rerender } = render(<AuthCallbackRoute />);
    rerender(<AuthCallbackRoute />);

    await waitFor(() => {
      expect(screen.getByText('Your new email address has been verified.')).toBeTruthy();
    });
    expect(completeAuthCallback).toHaveBeenCalledTimes(1);
  });

  it('does not re-run callback processing on re-render with same link', async () => {
    useLinkingURLMock.mockReturnValue('unwind://auth/callback?type=recovery&token_hash=hash');
    const completeAuthCallback = vi.fn(async () => ({
      status: 'password-recovery-ready',
    }));

    useAuthMock.mockReturnValue({
      clearLocalAuthSession: vi.fn(async () => true),
      completeAuthCallback,
    });

    const { rerender } = render(<AuthCallbackRoute />);
    rerender(<AuthCallbackRoute />);

    await waitFor(() => {
      expect(screen.getByText('Redirect:/new-password')).toBeTruthy();
    });
    expect(completeAuthCallback).toHaveBeenCalledTimes(1);
  });
});
