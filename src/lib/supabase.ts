import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform, type AppStateStatus } from 'react-native';

import type { Database } from '@/types/database.types';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const supabasePublishableKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Supabase configuration is missing. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in the local environment file.',
  );
}

let parsedSupabaseUrl: URL;
try {
  parsedSupabaseUrl = new URL(supabaseUrl);
} catch {
  throw new Error(
    'Invalid Supabase configuration: EXPO_PUBLIC_SUPABASE_URL must be a valid HTTPS project URL.',
  );
}

if (
  parsedSupabaseUrl.protocol !== 'https:' ||
  parsedSupabaseUrl.username.length > 0 ||
  parsedSupabaseUrl.password.length > 0
) {
  throw new Error(
    'Invalid Supabase configuration: EXPO_PUBLIC_SUPABASE_URL must be a valid HTTPS project URL without embedded credentials.',
  );
}

if (!supabasePublishableKey.startsWith('sb_publishable_')) {
  throw new Error(
    'Invalid Supabase configuration: EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY must contain a publishable key. Never use a secret or service_role key in Expo.',
  );
}

export const supabase = createClient<Database>(
  supabaseUrl,
  supabasePublishableKey,
  {
    auth: {
      autoRefreshToken: true,
      detectSessionInUrl: false,
      persistSession: true,
      storage: AsyncStorage,
    },
  },
);

if (Platform.OS !== 'web') {
  const updateAutoRefreshForAppState = (state: AppStateStatus) => {
    if (state === 'active') {
      void supabase.auth.startAutoRefresh();
    } else {
      void supabase.auth.stopAutoRefresh();
    }
  };

  AppState.addEventListener('change', updateAutoRefreshForAppState);

  if (AppState.currentState === 'active') {
    updateAutoRefreshForAppState(AppState.currentState);
  }
}
