import { Redirect } from 'expo-router';

import { useAuth } from '@/providers/auth-provider';

export default function IndexRoute() {
  const { isAuthenticated, isDevelopmentBypass } = useAuth();

  return (
    <Redirect
      href={
        isAuthenticated || isDevelopmentBypass ? '/landing' : '/welcome'
      }
    />
  );
}
