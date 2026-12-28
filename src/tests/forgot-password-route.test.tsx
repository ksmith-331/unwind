import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';

import ForgotPasswordRoute from '@/app/(public)/forgot-password';

const { useAuthMock, routerReplaceMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  routerReplaceMock: vi.fn(),
}));

vi.mock('expo-router', () => ({
  router: {
    replace: routerReplaceMock,
  },
}));

vi.mock('@/providers/auth-provider', () => ({
  useAuth: useAuthMock,
}));

vi.mock('@/components/auth-form-layout', () => ({
  AuthFormLayout: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  authFormStyles: { submit: {}, link: {} },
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

describe('ForgotPasswordRoute', () => {
  beforeEach(() => {
    useAuthMock.mockReset();
    routerReplaceMock.mockReset();
  });

  it('requests password recovery while signed out', async () => {
    const requestPasswordReset = vi.fn(async () => ({ success: true }));
    useAuthMock.mockReturnValue({ requestPasswordReset });

    render(<ForgotPasswordRoute />);

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'signed.out@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send Recovery Email' }));

    await waitFor(() => {
      expect(requestPasswordReset).toHaveBeenCalledTimes(1);
    });
    expect(requestPasswordReset).toHaveBeenCalledWith('signed.out@example.com');
  });
});
