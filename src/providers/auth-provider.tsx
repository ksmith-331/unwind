import type { Session, User } from '@supabase/supabase-js';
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

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  isInitializing: boolean;
  isAuthenticated: boolean;
  initializationError: string | null;
  isDevelopmentBypass: boolean;
  enterDevelopmentBypass: () => void;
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

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      isInitializing,
      isAuthenticated: session !== null,
      initializationError,
      isDevelopmentBypass,
      enterDevelopmentBypass,
    }),
    [
      enterDevelopmentBypass,
      initializationError,
      isDevelopmentBypass,
      isInitializing,
      session,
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
