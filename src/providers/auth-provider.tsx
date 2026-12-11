import {
  isAuthApiError,
  isAuthError,
  isAuthRetryableFetchError,
  type Session,
  type User,
} from '@supabase/supabase-js';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import { supabase } from '@/lib/supabase';

const sessionRestoreError =
  'Unable to restore the saved authentication session. Please try again.';

export type SignInFailureCategory =
  | 'invalid-credentials'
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

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  isInitializing: boolean;
  isAuthenticated: boolean;
  initializationError: string | null;
  isDevelopmentBypass: boolean;
  enterDevelopmentBypass: () => void;
  clearDevelopmentBypass: () => void;
  signIn: (email: string, password: string) => Promise<SignInResult>;
  signOut: () => Promise<SignOutResult>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [initializationError, setInitializationError] = useState<string | null>(
    null,
  );
  const [isDevelopmentBypass, setIsDevelopmentBypass] = useState(false);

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
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isActive) {
        return;
      }

      receivedAuthEvent = true;
      setSession(nextSession);
      setInitializationError(null);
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
            setSession(null);
          }
          setInitializationError(sessionRestoreError);
        } else if (!receivedAuthEvent) {
          setSession(data.session);
          setInitializationError(null);
        }
      } catch {
        if (!isActive) {
          return;
        }

        if (!receivedAuthEvent) {
          setSession(null);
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

  const enterDevelopmentBypass = useCallback(() => {
    if (__DEV__) {
      setIsDevelopmentBypass(true);
    }
  }, []);

  const clearDevelopmentBypass = useCallback(() => {
    if (__DEV__ && !session) {
      setIsDevelopmentBypass(false);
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
        return {
          success: false,
          failure,
        };
      }
    },
    [],
  );

  const signOut = useCallback(async (): Promise<SignOutResult> => {
    if (!session) {
      return { success: false, reason: 'no-session' };
    }

    try {
      const { error } = await supabase.auth.signOut();
      if (!error) {
        return { success: true };
      }

      const diagnostics = getAuthErrorDiagnostics(error);
      reportSignOutFailure(diagnostics);
      return {
        success: false,
        reason: 'sign-out-failed',
        diagnostics,
      };
    } catch (error) {
      const diagnostics = getAuthErrorDiagnostics(error);
      reportSignOutFailure(diagnostics);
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
      initializationError,
      isDevelopmentBypass,
      enterDevelopmentBypass,
      clearDevelopmentBypass,
      signIn,
      signOut,
    }),
    [
      clearDevelopmentBypass,
      enterDevelopmentBypass,
      initializationError,
      isDevelopmentBypass,
      isInitializing,
      session,
      signIn,
      signOut,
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
    diagnostics.code === 'invalid_credentials'
  ) {
    category = 'invalid-credentials';
  }

  return { category, diagnostics };
}

function getAuthErrorDiagnostics(error: unknown): AuthErrorDiagnostics {
  let status: number | null = null;
  let code: string | null = null;

  if (isAuthError(error)) {
    status = error.status ?? null;
    code = typeof error.code === 'string' ? error.code : null;
  }

  return {
    name: error instanceof Error ? error.name : 'UnknownError',
    status,
    code,
  };
}

function reportSignInFailure(failure: SignInFailure) {
  if (__DEV__) {
    console.warn('Supabase Sign In failed', {
      category: failure.category,
      ...failure.diagnostics,
    });
  }
}

function reportSignOutFailure(diagnostics: AuthErrorDiagnostics) {
  if (__DEV__) {
    console.warn('Supabase Sign Out failed', diagnostics);
  }
}
