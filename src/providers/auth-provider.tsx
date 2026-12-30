import {
  isAuthApiError,
  isAuthError,
  isAuthRetryableFetchError,
  isAuthSessionMissingError,
  type Session,
  type User,
} from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { AppState } from 'react-native';

import { recordDailyActivity } from '@/lib/statistics-repository';
import { statisticsQueryKeys } from '@/lib/statistics-queries';
import { supabase } from '@/lib/supabase';
import {
  interpretAccountDeletionVerificationResponse,
  parseAccountDeletionProof,
} from '@/providers/account-delete-response';

const sessionRestoreError =
  'Unable to restore the saved authentication session. Please try again.';
const profileStatusError =
  'Unable to check account setup. Please try again.';
const invalidSessionError =
  'Your session is no longer valid. Please sign in again.';

export type SignInFailureCategory =
  | 'invalid-credentials'
  | 'email-not-confirmed'
  | 'network'
  | 'unexpected';

export type AuthErrorDiagnostics = {
  name: string;
  status: number | null;
  code: string | null;
};

export type SignInFailure = {
  category: SignInFailureCategory;
  diagnostics: AuthErrorDiagnostics;
};

export type SignInResult =
  | { success: true }
  | { success: false; failure: SignInFailure };

export type SignOutResult =
  | { success: true }
  | {
      success: false;
      reason: 'no-session' | 'sign-out-failed';
      diagnostics?: AuthErrorDiagnostics;
    };

export type SignUpFailureCategory =
  | 'password-policy'
  | 'rate-limited'
  | 'network'
  | 'unexpected';

export type SignUpResult =
  | { success: true }
  | { success: false; category: SignUpFailureCategory };

export type ResendVerificationResult =
  | { success: true }
  | { success: false; category: 'network' | 'unexpected' }
  | {
      success: false;
      category: 'rate-limited';
      retryAfterSeconds: number;
    };

export type PasswordResetFailureCategory =
  | 'rate-limited'
  | 'network'
  | 'unexpected';

export type PasswordResetResult =
  | { success: true }
  | {
      success: false;
      category: PasswordResetFailureCategory;
    };

export type PasswordUpdateFailureCategory =
  | 'password-policy'
  | 'reauthentication-needed'
  | 'not-authenticated'
  | 'network'
  | 'unexpected';

export type PasswordUpdateResult =
  | { success: true }
  | {
      success: false;
      category: PasswordUpdateFailureCategory;
    };

export type EmailChangeVerificationFailureCategory =
  | 'invalid-credentials'
  | 'not-authenticated'
  | 'network'
  | 'unexpected';

export type EmailChangeVerificationResult =
  | { success: true }
  | {
      success: false;
      category: EmailChangeVerificationFailureCategory;
    };

export type EmailChangeRequestFailureCategory =
  | 'email-taken'
  | 'not-authenticated'
  | 'rate-limited'
  | 'network'
  | 'unexpected';

export type EmailChangeRequestResult =
  | { success: true }
  | {
      success: false;
      category: EmailChangeRequestFailureCategory;
    };

export type AccountDeletionProof = {
  proof: string;
  expiresAt: string;
};

export type AccountDeletionVerificationFailureCategory =
  | 'invalid-credentials'
  | 'not-authenticated'
  | 'network'
  | 'unexpected';

export type AccountDeletionVerificationResult =
  | { success: true; proof: AccountDeletionProof }
  | {
      success: false;
      category: AccountDeletionVerificationFailureCategory;
    };

export type AccountDeletionConfirmationFailureCategory =
  | 'proof-invalid'
  | 'retryable'
  | 'not-authenticated'
  | 'network'
  | 'unexpected';

export type AccountDeletionConfirmationResult =
  | { success: true }
  | {
      success: false;
      category: AccountDeletionConfirmationFailureCategory;
      retryProof?: AccountDeletionProof;
    };

export type AccountStatus =
  | 'signed-out'
  | 'checking'
  | 'email-unverified'
  | 'setup-required'
  | 'ready'
  | 'error';

export type AuthCallbackResult =
  | { status: 'signup-verified' }
  | { status: 'password-recovery-ready' }
  | { status: 'email-change-verified' }
  | { status: 'failure' };

export type AuthCallbackIntent = 'signup' | 'recovery' | 'email_change' | 'unknown';

export type ProfileSetupResult =
  | { success: true }
  | {
      success: false;
      reason:
        | 'username-taken'
        | 'email-unverified'
        | 'not-authenticated'
        | 'session-invalid'
        | 'unexpected';
    };

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  isInitializing: boolean;
  isAuthenticated: boolean;
  isCallbackProcessing: boolean;
  isSigningOut: boolean;
  isPasswordRecovery: boolean;
  signOutRevision: number;
  initializationError: string | null;
  accountStatus: AccountStatus;
  accountStatusError: string | null;
  isDevelopmentBypass: boolean;
  enterDevelopmentBypass: () => void;
  clearDevelopmentBypass: () => void;
  clearLocalAuthSession: () => Promise<boolean>;
  signIn: (email: string, password: string) => Promise<SignInResult>;
  signUp: (email: string, password: string) => Promise<SignUpResult>;
  verifyCurrentPasswordForEmailChange: (
    password: string,
  ) => Promise<EmailChangeVerificationResult>;
  requestEmailChange: (email: string) => Promise<EmailChangeRequestResult>;
  requestPasswordReset: (email: string) => Promise<PasswordResetResult>;
  verifyCurrentPasswordForAccountDeletion: (
    password: string,
  ) => Promise<AccountDeletionVerificationResult>;
  confirmAccountDeletion: (
    proof: string,
  ) => Promise<AccountDeletionConfirmationResult>;
  updatePassword: (password: string) => Promise<PasswordUpdateResult>;
  resendVerification: (
    email: string,
  ) => Promise<ResendVerificationResult>;
  completeAuthCallback: (url: string) => Promise<AuthCallbackResult>;
  completeProfileSetup: (username: string) => Promise<ProfileSetupResult>;
  refreshAccountStatus: () => Promise<AccountStatus>;
  signOut: () => Promise<SignOutResult>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [isCallbackProcessing, setIsCallbackProcessing] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutRevision, setSignOutRevision] = useState(0);
  const [isInitializing, setIsInitializing] = useState(true);
  const [initializationError, setInitializationError] = useState<string | null>(
    null,
  );
  const [accountStatus, setAccountStatus] =
    useState<AccountStatus>('signed-out');
  const [accountStatusError, setAccountStatusError] = useState<string | null>(
    null,
  );
  const [isDevelopmentBypass, setIsDevelopmentBypass] = useState(false);
  const sessionRef = useRef<Session | null>(null);
  const isPasswordRecoveryRef = useRef(false);
  const isCallbackProcessingRef = useRef(false);
  const callbackGenerationRef = useRef(0);
  const callbackResolvedUserIdRef = useRef<string | null>(null);
  const resendCooldownRef = useRef<{
    email: string;
    retryAt: number;
  } | null>(null);
  const streakUpdateInFlightRef = useRef(false);
  const lastDailyActivityKeyRef = useRef<string | null>(null);

  const clearLocalAuthSession = useCallback(async () => {
    resendCooldownRef.current = null;
    isCallbackProcessingRef.current = false;
    callbackGenerationRef.current += 1;
    callbackResolvedUserIdRef.current = null;
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      const {
        data: { session: remainingSession },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || remainingSession) {
        if (error) {
          reportSignOutFailure(getAuthErrorDiagnostics(error));
        }
        if (sessionError) {
          reportSignOutFailure(getAuthErrorDiagnostics(sessionError));
        }
        return false;
      }

      if (error) {
        reportSignOutFailure(getAuthErrorDiagnostics(error));
      }
      sessionRef.current = null;
      isPasswordRecoveryRef.current = false;
      setSession(null);
      setIsPasswordRecovery(false);
      setIsCallbackProcessing(false);
      setIsSigningOut(false);
      setAccountStatus('signed-out');
      setAccountStatusError(null);
      setInitializationError(null);
      setIsDevelopmentBypass(false);
      return true;
    } catch (error) {
      reportSignOutFailure(getAuthErrorDiagnostics(error));
      return false;
    }
  }, []);

  useEffect(() => {
    let isActive = true;
    let receivedAuthEvent = false;
    let hasResolvedInitialization = false;

    const resolveInitialization = () => {
      if (!isActive || hasResolvedInitialization) {
        return;
      }

      hasResolvedInitialization = true;
      setIsInitializing(false);
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!isActive) {
        return;
      }

      if (__DEV__) {
        console.info('Supabase Auth event', {
          eventName: event,
          sessionPresent: Boolean(nextSession),
        });
      }

      if (event === 'PASSWORD_RECOVERY') {
        isPasswordRecoveryRef.current = true;
        setIsPasswordRecovery(true);
      } else if (event === 'SIGNED_OUT') {
        isPasswordRecoveryRef.current = false;
        setIsPasswordRecovery(false);
      }

      if (event === 'SIGNED_OUT') {
        isCallbackProcessingRef.current = false;
        callbackGenerationRef.current += 1;
        callbackResolvedUserIdRef.current = null;
        setIsCallbackProcessing(false);
        setIsDevelopmentBypass(false);
      }

      receivedAuthEvent = true;
      const previousSession = sessionRef.current;
      const identityChanged =
        previousSession?.user.id !== nextSession?.user.id ||
        previousSession?.user.email_confirmed_at !==
          nextSession?.user.email_confirmed_at;
      sessionRef.current = nextSession;
      if (!nextSession) {
        resendCooldownRef.current = null;
      }
      setSession(nextSession);
      setInitializationError(null);
      if (identityChanged) {
        setAccountStatus(getInitialAccountStatus(nextSession));
        setAccountStatusError(null);
      }
      if (nextSession) {
        setIsDevelopmentBypass(false);
      }
    });

    const restoreSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!isActive) {
          return;
        }

        if (error) {
          if (!receivedAuthEvent) {
            sessionRef.current = null;
            setSession(null);
            setAccountStatus('signed-out');
          }
          setInitializationError(sessionRestoreError);
        } else if (!receivedAuthEvent) {
          sessionRef.current = data.session;
          setSession(data.session);
          setAccountStatus(getInitialAccountStatus(data.session));
          setAccountStatusError(null);
          setInitializationError(null);
        }
      } catch {
        if (!isActive) {
          return;
        }

        if (!receivedAuthEvent) {
          sessionRef.current = null;
          setSession(null);
          setAccountStatus('signed-out');
        }
        setInitializationError(sessionRestoreError);
      } finally {
        resolveInitialization();
      }
    };

    void restoreSession();

    return () => {
      isActive = false;
      subscription.unsubscribe();
    };
  }, []);

  const sessionUserId = session?.user.id ?? null;
  const emailConfirmedAt = session?.user.email_confirmed_at ?? null;

  const trackDailyActivity = useCallback(
    async (source: 'session' | 'foreground') => {
      if (
        !sessionUserId ||
        accountStatus !== 'ready' ||
        isDevelopmentBypass ||
        isSigningOut
      ) {
        return;
      }

      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (!timeZone) {
        if (__DEV__) {
          console.info('Skipped daily activity tracking: missing device time zone.', {
            source,
          });
        }
        return;
      }

      const localDate = new Intl.DateTimeFormat('en-CA', {
        timeZone,
      }).format(new Date());
      const trackingKey = `${sessionUserId}:${localDate}`;
      if (
        streakUpdateInFlightRef.current ||
        lastDailyActivityKeyRef.current === trackingKey
      ) {
        return;
      }

      streakUpdateInFlightRef.current = true;
      try {
        await recordDailyActivity(sessionUserId, timeZone);
        lastDailyActivityKeyRef.current = trackingKey;
        await queryClient.invalidateQueries({
          queryKey: statisticsQueryKeys.user(sessionUserId),
        });
      } catch (error) {
        if (__DEV__) {
          console.info('Daily activity tracking failed.', {
            source,
            error: getErrorCode(error),
          });
        }
      } finally {
        streakUpdateInFlightRef.current = false;
      }
    },
    [accountStatus, isDevelopmentBypass, isSigningOut, queryClient, sessionUserId],
  );

  useEffect(() => {
    if (!sessionUserId) {
      setAccountStatus('signed-out');
      setAccountStatusError(null);
      lastDailyActivityKeyRef.current = null;
      return;
    }

    if (callbackResolvedUserIdRef.current === sessionUserId) {
      callbackResolvedUserIdRef.current = null;
      return;
    }

    if (isPasswordRecovery || isCallbackProcessingRef.current) {
      return;
    }

    let isActive = true;
    setAccountStatus('checking');
    setAccountStatusError(null);

    const resolveStatus = async () => {
      try {
        const result = await loadAccountStatus(sessionUserId);
        if (!isActive || sessionRef.current?.user.id !== sessionUserId) {
          return;
        }

        if (result.kind === 'invalid-session') {
          const cleared = await clearLocalAuthSession();
          if (!cleared && isActive) {
            setAccountStatus('error');
            setAccountStatusError(invalidSessionError);
          }
          return;
        }

        setAccountStatus(result.status);
      } catch (error) {
        if (isActive) {
          setAccountStatus('error');
          setAccountStatusError(profileStatusError);
          reportProfileStatusFailure(error);
        }
      }
    };

    void resolveStatus();

    return () => {
      isActive = false;
    };
  }, [
    clearLocalAuthSession,
    emailConfirmedAt,
    isPasswordRecovery,
    sessionUserId,
  ]);

  useEffect(() => {
    if (accountStatus !== 'ready') {
      return;
    }

    void trackDailyActivity('session');
  }, [accountStatus, trackDailyActivity]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void trackDailyActivity('foreground');
      }
    });

    return () => {
      subscription.remove();
    };
  }, [trackDailyActivity]);

  const enterDevelopmentBypass = useCallback(() => {
    if (__DEV__) {
      setIsDevelopmentBypass(true);
    }
  }, []);

  const clearDevelopmentBypass = useCallback(() => {
    if (__DEV__ && !session) {
      setIsDevelopmentBypass(false);
      setSignOutRevision((revision) => revision + 1);
    }
  }, [session]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<SignInResult> => {
      try {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (!error) {
          return { success: true };
        }

        const failure = classifySignInFailure(error);
        reportSignInFailure(failure);
        return { success: false, failure };
      } catch (error) {
        const failure = classifySignInFailure(error);
        reportSignInFailure(failure);
        return { success: false, failure };
      }
    },
    [],
  );

  const signUp = useCallback(
    async (email: string, password: string): Promise<SignUpResult> => {
      try {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: Linking.createURL('auth/callback'),
          },
        });

        if (!error) {
          return { success: true };
        }

        const category = classifySignUpFailure(error);
        reportAuthActionFailure('Sign Up', category, error);
        return { success: false, category };
      } catch (error) {
        const category = classifySignUpFailure(error);
        reportAuthActionFailure('Sign Up', category, error);
        return { success: false, category };
      }
    },
    [],
  );

  const requestPasswordReset = useCallback(
    async (email: string): Promise<PasswordResetResult> => {
      const redirectTo = Linking.createURL('auth/callback');

      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo,
        });

        if (!error) {
          return { success: true };
        }

        if (
          isAuthApiError(error) &&
          error.code === 'user_not_found'
        ) {
          return { success: true };
        }

        const category = classifyPasswordResetFailure(error);
        reportAuthActionFailure('Password recovery request', category, error);
        return { success: false, category };
      } catch (error) {
        const category = classifyPasswordResetFailure(error);
        reportAuthActionFailure('Password recovery request', category, error);
        return { success: false, category };
      }
    },
    [],
  );

  const verifyCurrentPasswordForAccountDeletion = useCallback(
    async (password: string): Promise<AccountDeletionVerificationResult> => {
      if (!session) {
        return { success: false, category: 'not-authenticated' };
      }

      const trimmedPassword = password.trim();
      if (!trimmedPassword) {
        return { success: false, category: 'invalid-credentials' };
      }

      const result = await invokeAccountDeleteFunction({
        session,
        body: {
          step: 'verify-password',
          password,
        },
      });
      const interpreted = interpretAccountDeletionVerificationResponse(result);
      if (interpreted.success) {
        return interpreted;
      }

      if (interpreted.category === 'invalid-credentials' || interpreted.category === 'not-authenticated') {
        return interpreted;
      }

      reportAuthActionFailure(
        'Account deletion password verification',
        interpreted.category,
        createAccountDeleteDiagnosticsError({
          code: interpreted.diagnosticsCode ?? 'account_delete_verify_unexpected',
          status: interpreted.diagnosticsStatus ?? null,
        }),
        interpreted.diagnosticsPayloadKeys
          ? {
              payloadKeys: interpreted.diagnosticsPayloadKeys,
            }
          : undefined,
      );
      return interpreted;
    },
    [session],
  );

  const confirmAccountDeletion = useCallback(
    async (proof: string): Promise<AccountDeletionConfirmationResult> => {
      if (!session) {
        return { success: false, category: 'not-authenticated' };
      }

      const trimmedProof = proof.trim();
      if (!trimmedProof) {
        return { success: false, category: 'proof-invalid' };
      }

      const result = await invokeAccountDeleteFunction({
        session,
        body: {
          step: 'confirm-deletion',
          proof: trimmedProof,
        },
      });

      if (result.kind === 'network-error') {
        reportAuthActionFailure('Account deletion confirmation', 'network', result.error);
        return { success: false, category: 'network' };
      }

      if (result.status === 200 && result.payload?.deleted === true) {
        return { success: true };
      }

      if (
        result.status === 503 &&
        typeof result.payload?.retry === 'object' &&
        result.payload.retry !== null
      ) {
        const retryProof = parseAccountDeletionProof(
          result.payload.retry,
          'proof',
        );
        return retryProof
          ? {
              success: false,
              category: 'retryable',
              retryProof,
            }
          : { success: false, category: 'retryable' };
      }

      if (
        result.status === 401 &&
        typeof result.payload?.error === 'string' &&
        isDeletionAuthSessionMessage(result.payload.error)
      ) {
        return { success: false, category: 'not-authenticated' };
      }

      if (result.status === 401) {
        return { success: false, category: 'proof-invalid' };
      }

      if (result.status >= 500) {
        reportAuthActionFailure('Account deletion confirmation', 'network', result.payload);
        return { success: false, category: 'network' };
      }

      reportAuthActionFailure('Account deletion confirmation', 'unexpected', result.payload);
      return { success: false, category: 'unexpected' };
    },
    [session],
  );

  const verifyCurrentPasswordForEmailChange = useCallback(
    async (password: string): Promise<EmailChangeVerificationResult> => {
      if (!session) {
        return { success: false, category: 'not-authenticated' };
      }

      const email = session.user.email?.trim().toLowerCase();
      if (!email || password.trim().length === 0) {
        return { success: false, category: 'not-authenticated' };
      }

      try {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (!error) {
          return { success: true };
        }

        const category =
          isAuthApiError(error) && error.code === 'invalid_credentials'
            ? 'invalid-credentials'
            : isInvalidAuthSessionError(error)
              ? 'not-authenticated'
              : isAuthRetryableFetchError(error) ||
                  (isAuthError(error) && (error.status ?? 0) >= 500)
                ? 'network'
                : 'unexpected';

        reportAuthActionFailure('Email change verification', category, error);
        return { success: false, category };
      } catch (error) {
        const category = isAuthRetryableFetchError(error) ||
          (isAuthError(error) && (error.status ?? 0) >= 500)
          ? 'network'
          : 'unexpected';
        reportAuthActionFailure('Email change verification', category, error);
        return { success: false, category };
      }
    },
    [session],
  );

  const requestEmailChange = useCallback(
    async (email: string): Promise<EmailChangeRequestResult> => {
      if (!session) {
        return { success: false, category: 'not-authenticated' };
      }

      try {
        const { error } = await supabase.auth.updateUser(
          { email },
          {
            emailRedirectTo: Linking.createURL('auth/callback'),
          },
        );

        if (!error) {
          return { success: true };
        }

        const category =
          isAuthApiError(error) &&
          (error.code === 'email_exists' || error.code === 'user_already_exists')
            ? 'email-taken'
            : isAuthApiError(error) &&
                (error.status === 429 ||
                  error.code === 'over_email_send_rate_limit' ||
                  error.code === 'over_request_rate_limit')
              ? 'rate-limited'
              : isInvalidAuthSessionError(error)
                ? 'not-authenticated'
                : isAuthRetryableFetchError(error) ||
                    (isAuthError(error) && (error.status ?? 0) >= 500)
                  ? 'network'
                  : 'unexpected';

        reportAuthActionFailure('Email change request', category, error);
        return { success: false, category };
      } catch (error) {
        const category = isAuthRetryableFetchError(error) ||
          (isAuthError(error) && (error.status ?? 0) >= 500)
          ? 'network'
          : 'unexpected';
        reportAuthActionFailure('Email change request', category, error);
        return { success: false, category };
      }
    },
    [session],
  );

  const updatePassword = useCallback(
    async (password: string): Promise<PasswordUpdateResult> => {
      if (!session) {
        return { success: false, category: 'not-authenticated' };
      }

      try {
        const { error } = await supabase.auth.updateUser({ password });
        if (!error) {
          return { success: true };
        }

        const category = classifyPasswordUpdateFailure(error);
        reportAuthActionFailure('Password update', category, error);
        return { success: false, category };
      } catch (error) {
        const category = classifyPasswordUpdateFailure(error);
        reportAuthActionFailure('Password update', category, error);
        return { success: false, category };
      }
    },
    [session],
  );

  const resendVerification = useCallback(
    async (email: string): Promise<ResendVerificationResult> => {
      const currentTime = Date.now();
      const previousRequest = resendCooldownRef.current;
      if (previousRequest?.email === email && previousRequest.retryAt > currentTime) {
        return {
          success: false,
          category: 'rate-limited',
          retryAfterSeconds: Math.ceil(
            (previousRequest.retryAt - currentTime) / 1000,
          ),
        };
      }

      resendCooldownRef.current = {
        email,
        retryAt: currentTime + 30_000,
      };

      try {
        const { error } = await supabase.auth.resend({
          type: 'signup',
          email,
          options: {
            emailRedirectTo: Linking.createURL('auth/callback'),
          },
        });

        if (!error) {
          return { success: true };
        }

        const category = classifyGeneralAuthFailure(error);
        reportAuthActionFailure('Verification resend', category, error);
        return { success: false, category };
      } catch (error) {
        const category = classifyGeneralAuthFailure(error);
        reportAuthActionFailure('Verification resend', category, error);
        return { success: false, category };
      }
    },
    [],
  );

  const resolveAccountStatusForUser = useCallback(
    async (userId: string): Promise<AccountStatus> => {
      setAccountStatus('checking');
      setAccountStatusError(null);
      try {
        const result = await loadAccountStatus(userId);
        if (sessionRef.current?.user.id !== userId) {
          return sessionRef.current ? 'checking' : 'signed-out';
        }

        if (result.kind === 'invalid-session') {
          const cleared = await clearLocalAuthSession();
          if (!cleared) {
            setAccountStatus('error');
            setAccountStatusError(invalidSessionError);
            return 'error';
          }
          return 'signed-out';
        }

        setAccountStatus(result.status);
        return result.status;
      } catch (error) {
        if (sessionRef.current?.user.id !== userId) {
          return sessionRef.current ? 'checking' : 'signed-out';
        }
        setAccountStatus('error');
        setAccountStatusError(profileStatusError);
        reportProfileStatusFailure(error);
        return 'error';
      }
    },
    [clearLocalAuthSession],
  );

  const completeAuthCallback = useCallback(
    async (url: string): Promise<AuthCallbackResult> => {
      const callbackGeneration = ++callbackGenerationRef.current;
      isCallbackProcessingRef.current = true;
      setIsCallbackProcessing(true);

      try {
        const parameters = getAuthCallbackParameters(url);
        const callbackIntent = classifyAuthCallbackIntent(parameters);
        reportAuthCallback('start', {
          callbackType: callbackIntent,
          hasAccessToken: Boolean(parameters.accessToken),
          hasRefreshToken: Boolean(parameters.refreshToken),
        });
        if (callbackIntent === 'unknown') {
          reportAuthCallback('destination', { destination: 'failure' });
          return { status: 'failure' };
        }

        if (
          callbackIntent === 'email_change' &&
          !parameters.accessToken &&
          !parameters.refreshToken &&
          parameters.tokenHash
        ) {
          const { data, error } = await supabase.auth.verifyOtp({
            type: 'email_change',
            token_hash: parameters.tokenHash,
          });

          if (error || !data.user) {
            if (error) {
              reportAuthActionFailure(
                'Auth callback',
                classifyGeneralAuthFailure(error),
                error,
              );
            }
            reportAuthCallback('destination', { destination: 'failure' });
            return { status: 'failure' };
          }

          if (data.session) {
            sessionRef.current = data.session;
            setSession(data.session);
          } else {
            const {
              data: { session: existingSession },
            } = await supabase.auth.getSession();
            if (existingSession) {
              sessionRef.current = existingSession;
              setSession(existingSession);
            }
          }

          reportAuthCallback('destination', { destination: 'email-change-verified' });
          return { status: 'email-change-verified' };
        }

        if (!parameters.accessToken || !parameters.refreshToken) {
          reportAuthCallback('destination', { destination: 'failure' });
          return { status: 'failure' };
        }

        reportAuthCallback('setSession started', {});
        const { data, error } = await supabase.auth.setSession({
          access_token: parameters.accessToken,
          refresh_token: parameters.refreshToken,
        });
        const callbackSession = data.session;
        reportAuthCallback(
          error || !callbackSession
            ? 'setSession failed'
            : 'setSession succeeded',
          { sessionPresent: Boolean(callbackSession) },
        );
        if (error) {
          reportAuthActionFailure(
            'Auth callback',
            classifyGeneralAuthFailure(error),
            error,
          );
        }
        if (
          error ||
          !callbackSession ||
          callbackGeneration !== callbackGenerationRef.current
        ) {
          return { status: 'failure' };
        }

        if (callbackIntent === 'recovery') {
          sessionRef.current = callbackSession;
          setSession(callbackSession);
          setIsDevelopmentBypass(false);
          isPasswordRecoveryRef.current = true;
          setIsPasswordRecovery(true);
          reportAuthCallback('destination', { destination: 'new-password' });
          return { status: 'password-recovery-ready' };
        }

        if (callbackIntent === 'email_change') {
          reportAuthCallback('destination', { destination: 'email-change-verified' });
          return { status: 'email-change-verified' };
        }

        if (!callbackSession.user.email_confirmed_at) {
          await clearLocalAuthSession();
          reportAuthCallback('destination', { destination: 'failure' });
          return { status: 'failure' };
        }

        // The verification session is temporary; Sign In decides what's next.
        if (!(await clearLocalAuthSession())) {
          return { status: 'failure' };
        }
        reportAuthCallback('destination', { destination: 'account-verified' });
        return { status: 'signup-verified' };
      } catch (error) {
        reportAuthActionFailure(
          'Auth callback',
          classifyGeneralAuthFailure(error),
          error,
        );
        reportAuthCallback('destination', { destination: 'failure' });
        return { status: 'failure' };
      } finally {
        if (callbackGeneration === callbackGenerationRef.current) {
          isCallbackProcessingRef.current = false;
          setIsCallbackProcessing(false);
        }
      }
    },
    [clearLocalAuthSession],
  );

  const refreshAccountStatus =
    useCallback(async (): Promise<AccountStatus> => {
      if (!session) {
        setAccountStatus('signed-out');
        setAccountStatusError(null);
        return 'signed-out';
      }

      return resolveAccountStatusForUser(session.user.id);
    }, [resolveAccountStatusForUser, session]);

  const completeProfileSetup = useCallback(
    async (username: string): Promise<ProfileSetupResult> => {
      if (!session) {
        return { success: false, reason: 'not-authenticated' };
      }
      if (accountStatus === 'email-unverified') {
        setAccountStatus('email-unverified');
        return { success: false, reason: 'email-unverified' };
      }

      try {
        const { data, error } = await supabase.rpc(
          'complete_profile_setup',
          { username },
        );

        if (error) {
          if (error.code === '23505') {
            return { success: false, reason: 'username-taken' };
          }
          if (
            error.code === '42501' ||
            error.code === 'PGRST301' ||
            error.code === 'PGRST303' ||
            error.code === 'P0001' ||
            isInvalidAuthSessionError(error)
          ) {
            const refreshedStatus = await refreshAccountStatus();
            if (refreshedStatus === 'ready') {
              return { success: true };
            }
            if (refreshedStatus === 'email-unverified') {
              return { success: false, reason: 'email-unverified' };
            }
            if (refreshedStatus === 'signed-out') {
              return { success: false, reason: 'session-invalid' };
            }
          }
          reportProfileSetupFailure(error.code);
          return { success: false, reason: 'unexpected' };
        }

        if (data.id !== session.user.id) {
          setAccountStatus('error');
          setAccountStatusError(profileStatusError);
          return { success: false, reason: 'unexpected' };
        }

        setAccountStatus('ready');
        setAccountStatusError(null);
        return { success: true };
      } catch (error) {
        if (isInvalidAuthSessionError(error)) {
          const cleared = await clearLocalAuthSession();
          if (cleared) {
            return { success: false, reason: 'session-invalid' };
          }
        }
        reportProfileSetupFailure(getErrorCode(error));
        return { success: false, reason: 'unexpected' };
      }
    },
    [accountStatus, clearLocalAuthSession, refreshAccountStatus, session],
  );

  const signOut = useCallback(async (): Promise<SignOutResult> => {
    if (!session) {
      return { success: false, reason: 'no-session' };
    }

    setIsSigningOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        const diagnostics = getAuthErrorDiagnostics(error);
        reportSignOutFailure(diagnostics);
        setIsSigningOut(false);
        return {
          success: false,
          reason: 'sign-out-failed',
          diagnostics,
        };
      }

      sessionRef.current = null;
      isPasswordRecoveryRef.current = false;
      isCallbackProcessingRef.current = false;
      callbackGenerationRef.current += 1;
      callbackResolvedUserIdRef.current = null;
      resendCooldownRef.current = null;
      setSession(null);
      setIsPasswordRecovery(false);
      setIsCallbackProcessing(false);
      setAccountStatus('signed-out');
      setAccountStatusError(null);
      setInitializationError(null);
      setIsDevelopmentBypass(false);
      setIsSigningOut(false);
      setSignOutRevision((revision) => revision + 1);
      return { success: true };
    } catch (error) {
      const diagnostics = getAuthErrorDiagnostics(error);
      reportSignOutFailure(diagnostics);
      setIsSigningOut(false);
      return {
        success: false,
        reason: 'sign-out-failed',
        diagnostics,
      };
    }
  }, [session]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      isInitializing,
      isAuthenticated: session !== null,
      isCallbackProcessing,
      isSigningOut,
      isPasswordRecovery,
      signOutRevision,
      initializationError,
      accountStatus,
      accountStatusError,
      isDevelopmentBypass,
      enterDevelopmentBypass,
      clearDevelopmentBypass,
      clearLocalAuthSession,
      signIn,
      signUp,
      requestPasswordReset,
      verifyCurrentPasswordForAccountDeletion,
      confirmAccountDeletion,
      verifyCurrentPasswordForEmailChange,
      requestEmailChange,
      updatePassword,
      resendVerification,
      completeAuthCallback,
      completeProfileSetup,
      refreshAccountStatus,
      signOut,
    }),
    [
      accountStatus,
      accountStatusError,
      signOutRevision,
      clearDevelopmentBypass,
      clearLocalAuthSession,
      completeAuthCallback,
      completeProfileSetup,
      enterDevelopmentBypass,
      initializationError,
      isCallbackProcessing,
      isPasswordRecovery,
      isSigningOut,
      isDevelopmentBypass,
      isInitializing,
      refreshAccountStatus,
      requestPasswordReset,
      verifyCurrentPasswordForAccountDeletion,
      confirmAccountDeletion,
      verifyCurrentPasswordForEmailChange,
      requestEmailChange,
      resendVerification,
      session,
      signIn,
      signUp,
      signOut,
      updatePassword,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }

  return context;
}

type AccountDeleteRequestBody =
  | { step: 'verify-password'; password: string }
  | { step: 'confirm-deletion'; proof: string };

type AccountDeleteFunctionResult =
  | {
      kind: 'response';
      status: number;
      payload: Record<string, unknown> | null;
    }
  | {
      kind: 'network-error';
      error: unknown;
    };

async function invokeAccountDeleteFunction({
  session,
  body,
}: {
  session: Session;
  body: AccountDeleteRequestBody;
}): Promise<AccountDeleteFunctionResult> {
  const projectUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!projectUrl || !publishableKey || !session.access_token) {
    return {
      kind: 'response',
      status: 401,
      payload: { error: 'Session is not valid.' },
    };
  }

  try {
    const response = await fetch(`${projectUrl}/functions/v1/account-delete`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        apikey: publishableKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    let payload: Record<string, unknown> | null = null;
    try {
      const parsed = await response.json();
      if (typeof parsed === 'object' && parsed !== null) {
        payload = parsed as Record<string, unknown>;
      }
    } catch {
      payload = null;
    }

    return {
      kind: 'response',
      status: response.status,
      payload,
    };
  } catch (error) {
    return {
      kind: 'network-error',
      error,
    };
  }
}

function createAccountDeleteDiagnosticsError({
  code,
  status,
}: {
  code: string;
  status: number | null;
}) {
  return {
    name: 'AccountDeleteResponseError',
    code,
    status,
  };
}

function isDeletionAuthSessionMessage(message: string) {
  return message.includes('Session is not valid') ||
    message.includes('Authorization is required') ||
    message.includes('Missing authorization');
}

function classifySignInFailure(error: unknown): SignInFailure {
  const diagnostics = getAuthErrorDiagnostics(error);

  let category: SignInFailureCategory = 'unexpected';
  if (
    isAuthRetryableFetchError(error) ||
    (diagnostics.status !== null && diagnostics.status >= 500)
  ) {
    category = 'network';
  } else if (
    isAuthApiError(error) &&
    diagnostics.code === 'email_not_confirmed'
  ) {
    category = 'email-not-confirmed';
  } else if (
    isAuthApiError(error) &&
    diagnostics.code === 'invalid_credentials'
  ) {
    category = 'invalid-credentials';
  }

  return { category, diagnostics };
}

function classifySignUpFailure(error: unknown): SignUpFailureCategory {
  if (
    isAuthApiError(error) &&
    error.code === 'over_email_send_rate_limit'
  ) {
    return 'rate-limited';
  }

  if (
    isAuthRetryableFetchError(error) ||
    (isAuthError(error) && (error.status ?? 0) >= 500)
  ) {
    return 'network';
  }

  if (
    isAuthApiError(error) &&
    (error.code === 'weak_password' || error.code === 'password_too_short')
  ) {
    return 'password-policy';
  }

  return 'unexpected';
}

function classifyGeneralAuthFailure(
  error: unknown,
): 'network' | 'unexpected' {
  return isAuthRetryableFetchError(error) ||
    (isAuthError(error) && (error.status ?? 0) >= 500)
    ? 'network'
    : 'unexpected';
}

function classifyPasswordResetFailure(
  error: unknown,
): PasswordResetFailureCategory {
  if (
    isAuthApiError(error) &&
    (error.status === 429 ||
      error.code === 'over_email_send_rate_limit' ||
      error.code === 'over_request_rate_limit')
  ) {
    return 'rate-limited';
  }
  return isAuthRetryableFetchError(error) ||
    (isAuthError(error) && (error.status ?? 0) >= 500)
    ? 'network'
    : 'unexpected';
}

function classifyPasswordUpdateFailure(
  error: unknown,
): PasswordUpdateFailureCategory {
  if (isAuthApiError(error) && error.code === 'reauthentication_needed') {
    return 'reauthentication-needed';
  }
  if (
    isAuthApiError(error) &&
    (error.code === 'weak_password' || error.code === 'password_too_short')
  ) {
    return 'password-policy';
  }
  if (isInvalidAuthSessionError(error)) {
    return 'not-authenticated';
  }
  return isAuthRetryableFetchError(error) ||
    (isAuthError(error) && (error.status ?? 0) >= 500)
    ? 'network'
    : 'unexpected';
}

function getInitialAccountStatus(session: Session | null): AccountStatus {
  if (!session) {
    return 'signed-out';
  }
  return 'checking';
}

async function loadAccountStatus(userId: string) {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    if (isConfirmedUnverifiedAuthError(error)) {
      return { kind: 'status' as const, status: 'email-unverified' as const };
    }
    if (isInvalidAuthSessionError(error)) {
      return { kind: 'invalid-session' as const };
    }
    throw error;
  }

  if (!user || user.id !== userId) {
    return { kind: 'invalid-session' as const };
  }
  if (!user.email_confirmed_at) {
    return { kind: 'status' as const, status: 'email-unverified' as const };
  }

  const hasProfile = await profileExists(userId);
  return {
    kind: 'status' as const,
    status: hasProfile ? ('ready' as const) : ('setup-required' as const),
  };
}

function isConfirmedUnverifiedAuthError(error: unknown) {
  return isAuthApiError(error) && error.code === 'email_not_confirmed';
}

function isInvalidAuthSessionError(error: unknown) {
  if (isAuthSessionMissingError(error)) {
    return true;
  }
  if (!isAuthApiError(error)) {
    return false;
  }

  return (
    error.status === 401 ||
    error.status === 403 ||
    error.status === 404 ||
    error.code === 'user_not_found' ||
    error.code === 'session_not_found' ||
    error.code === 'session_expired' ||
    error.code === 'refresh_token_not_found' ||
    error.code === 'bad_jwt'
  );
}

async function profileExists(userId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data !== null;
}

type AuthCallbackParameters = {
  type: string | null;
  accessToken: string | null;
  refreshToken: string | null;
  tokenHash: string | null;
};

// Parsed by hand: React Native's URL does not reliably expose fragments for
// custom-scheme URLs, and Supabase returns these callbacks in the fragment.
function getAuthCallbackParameters(url: string): AuthCallbackParameters {
  const hashIndex = url.indexOf('#');
  const beforeHash = hashIndex < 0 ? url : url.slice(0, hashIndex);
  const queryIndex = beforeHash.indexOf('?');
  const sources = [
    hashIndex < 0 ? '' : url.slice(hashIndex + 1),
    queryIndex < 0 ? '' : beforeHash.slice(queryIndex + 1),
  ];
  const getParameter = (name: string) => {
    for (const source of sources) {
      for (const pair of source.split('&')) {
        const equals = pair.indexOf('=');
        if (equals < 0 || pair.slice(0, equals) !== name) {
          continue;
        }
        try {
          return decodeURIComponent(pair.slice(equals + 1).replace(/\+/g, ' '));
        } catch {
          return null;
        }
      }
    }
    return null;
  };

  return {
    type: getParameter('type'),
    accessToken: getParameter('access_token'),
    refreshToken: getParameter('refresh_token'),
    tokenHash: getParameter('token_hash'),
  };
}

function classifyAuthCallbackIntent(
  parameters: AuthCallbackParameters,
): AuthCallbackIntent {
  const type = parameters.type?.trim().toLowerCase();
  return type === 'signup' || type === 'recovery' || type === 'email_change'
    ? type
    : 'unknown';
}

export function getAuthCallbackIntent(url: string | null): AuthCallbackIntent {
  return url
    ? classifyAuthCallbackIntent(getAuthCallbackParameters(url))
    : 'unknown';
}

function getAuthErrorDiagnostics(error: unknown): AuthErrorDiagnostics {
  let status: number | null = null;
  let code: string | null = null;
  let name = error instanceof Error ? error.name : 'UnknownError';

  if (isAuthError(error)) {
    status = error.status ?? null;
    code = typeof error.code === 'string' ? error.code : null;
  } else if (typeof error === 'object' && error !== null) {
    if ('name' in error && typeof error.name === 'string' && error.name.length > 0) {
      name = error.name;
    }
    if ('status' in error && typeof error.status === 'number') {
      status = error.status;
    }
    if ('code' in error && typeof error.code === 'string') {
      code = error.code;
    }
  }

  return {
    name,
    status,
    code,
  };
}

function getErrorCode(error: unknown): string | null {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
  ) {
    return error.code;
  }
  return null;
}

function reportSignInFailure(failure: SignInFailure) {
  if (__DEV__) {
    console.warn('Supabase Sign In failed', {
      category: failure.category,
      ...failure.diagnostics,
    });
  }
}

function reportAuthActionFailure(
  action: string,
  category: string,
  error: unknown,
  details?: Record<string, unknown>,
) {
  if (__DEV__) {
    console.warn(`Supabase ${action} failed`, {
      category,
      ...getAuthErrorDiagnostics(error),
      ...(details ?? {}),
    });
  }
}

function reportProfileStatusFailure(error: unknown) {
  if (__DEV__) {
    console.warn('Supabase profile status lookup failed', {
      code: getErrorCode(error),
    });
  }
}

function reportProfileSetupFailure(code: string | null) {
  if (__DEV__) {
    console.warn('Supabase profile setup RPC failed', { code });
  }
}

function reportSignOutFailure(diagnostics: AuthErrorDiagnostics) {
  if (__DEV__) {
    console.warn('Supabase Sign Out failed', diagnostics);
  }
}

function reportAuthCallback(step: string, details: Record<string, unknown>) {
  if (__DEV__) {
    console.info('Supabase auth callback', { step, ...details });
  }
}
