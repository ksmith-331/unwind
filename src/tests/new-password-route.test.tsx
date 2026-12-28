import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';

import NewPasswordRoute from '@/app/(public)/new-password';

const {
  useAuthMock,
  routerReplaceMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  routerReplaceMock: vi.fn(),
}));

vi.mock('expo-router', () => ({
  Redirect: ({ href }: { href: string }) => <span>Redirect:{href}</span>,
  router: {
    replace: routerReplaceMock,
  },
}));

vi.mock('@/providers/auth-provider', () => ({
  useAuth: useAuthMock,
}));

vi.mock('@/components/auth-form-layout', () => ({
  AuthFormLayout: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  authFormStyles: { fields: {}, submit: {}, link: {} },
}));

vi.mock('@/components/app-text', () => ({
  AppText: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

vi.mock('@/components/auth-text-field', () => ({
  AuthTextField: ({
    label,
    onChangeText,
    value,
  }: {
    label: string;
    onChangeText: (value: string) => void;
    value: string;
  }) => (
    <label>
      {label}
      <input
        aria-label={label}
        onChange={(event) => {
          onChangeText(event.target.value);
        }}
        value={value}
      />
    </label>
  ),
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

describe('NewPasswordRoute', () => {
  beforeEach(() => {
    useAuthMock.mockReset();
    routerReplaceMock.mockReset();
  });

  it('does not clear session when password update fails', async () => {
    const clearLocalAuthSession = vi.fn(async () => true);
    const updatePassword = vi.fn(async () => ({
      success: false,
      category: 'network',
    }));

    useAuthMock.mockReturnValue({
      clearLocalAuthSession,
      isAuthenticated: false,
      isPasswordRecovery: true,
      updatePassword,
    });

    render(<NewPasswordRoute />);
    fireEvent.change(screen.getByLabelText('New Password'), {
      target: { value: 'StrongPass!123' },
    });
    fireEvent.change(screen.getByLabelText('Confirm Password'), {
      target: { value: 'StrongPass!123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));

    await waitFor(() => {
      expect(updatePassword).toHaveBeenCalledTimes(1);
    });
    expect(clearLocalAuthSession).not.toHaveBeenCalled();
    expect(routerReplaceMock).not.toHaveBeenCalled();
  });

  it('keeps recovery form accessible when user is signed in during recovery', () => {
    useAuthMock.mockReturnValue({
      clearLocalAuthSession: vi.fn(async () => true),
      isAuthenticated: true,
      isPasswordRecovery: true,
      updatePassword: vi.fn(async () => ({ success: true })),
    });

    render(<NewPasswordRoute />);

    expect(screen.getByLabelText('New Password')).toBeTruthy();
    expect(screen.getByLabelText('Confirm Password')).toBeTruthy();
  });

  it('ends recovery session and redirects after a successful password update', async () => {
    const clearLocalAuthSession = vi.fn(async () => true);
    const updatePassword = vi.fn(async () => ({ success: true }));

    useAuthMock.mockReturnValue({
      clearLocalAuthSession,
      isAuthenticated: false,
      isPasswordRecovery: true,
      updatePassword,
    });

    render(<NewPasswordRoute />);
    fireEvent.change(screen.getByLabelText('New Password'), {
      target: { value: 'StrongPass!123' },
    });
    fireEvent.change(screen.getByLabelText('Confirm Password'), {
      target: { value: 'StrongPass!123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));

    await waitFor(() => {
      expect(clearLocalAuthSession).toHaveBeenCalledTimes(1);
    });
    expect(routerReplaceMock).toHaveBeenCalledWith({
      pathname: '/sign-in',
      params: { notice: 'password-updated' },
    });
  });
});
