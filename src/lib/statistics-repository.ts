import type { SupabaseClient } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';
import type { UserStatistics } from '@/types/user-statistics';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

type StatisticsRpcPayload = {
  daily_streak: number;
  longest_streak: number;
  projects_completed: number;
  patterns_created: number;
  tutorials_created: number;
  tutorials_completed: number;
  reviews_created: number;
  materials_logged: number;
  project_types_completed: number;
};

type StatisticsRpcDatabase = Omit<Database, 'public'> & {
  public: Omit<Database['public'], 'Functions'> & {
    Functions: Database['public']['Functions'] & {
      get_user_statistics: {
        Args: Record<string, never>;
        Returns: StatisticsRpcPayload;
      };
      record_daily_activity: {
        Args: { user_timezone: string };
        Returns: undefined;
      };
    };
  };
};

const supabaseStatistics = supabase as SupabaseClient<StatisticsRpcDatabase>;

export async function fetchUserStatistics(userId: string): Promise<UserStatistics> {
  await requireAuthenticatedUser(userId);

  const { data, error } = await supabaseStatistics.rpc('get_user_statistics');
  if (error) {
    throw new Error(`Failed to load user statistics: ${error.message}`);
  }

  if (!data) {
    throw new Error('Failed to load user statistics: missing response payload.');
  }

  return {
    dailyStreak: normalizeCount(data.daily_streak),
    longestStreak: normalizeCount(data.longest_streak),
    projectsCompleted: normalizeCount(data.projects_completed),
    patternsCreated: normalizeCount(data.patterns_created),
    tutorialsCreated: normalizeCount(data.tutorials_created),
    tutorialsCompleted: normalizeCount(data.tutorials_completed),
    reviewsCreated: normalizeCount(data.reviews_created),
    materialsLogged: normalizeCount(data.materials_logged),
    projectTypesCompleted: normalizeCount(data.project_types_completed),
  };
}

export async function recordDailyActivity(userId: string, timeZone: string): Promise<void> {
  await requireAuthenticatedUser(userId);

  const { error } = await supabaseStatistics.rpc('record_daily_activity', {
    user_timezone: timeZone,
  });

  if (error) {
    throw new Error(`Failed to record daily activity: ${error.message}`);
  }
}

function normalizeCount(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.round(value));
}

async function requireAuthenticatedUser(expectedUserId: string) {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw new Error(
      getUserFacingErrorMessage(
        error,
        'Unable to verify your session. Please try again.',
      ),
    );
  }

  if (!user || user.id !== expectedUserId) {
    throw new Error('Authenticated user does not match the requested user scope.');
  }
}
