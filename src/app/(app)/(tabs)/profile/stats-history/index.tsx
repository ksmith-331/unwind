import { useQuery } from '@tanstack/react-query';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { StatRow } from '@/components/stat-row';
import { StreakCard } from '@/components/streak-card';
import { userStatisticsQueryOptions } from '@/lib/statistics-queries';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';
import { getStreakMessage } from '@/utils/streak-message';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

function getDayLabel(days: number) {
  return `${days} ${days === 1 ? 'day' : 'days'}`;
}

export default function ProfileStatsRoute() {
  const { isAuthenticated, isDevelopmentBypass, isInitializing, user } = useAuth();
  const userId = user?.id ?? '';
  const isQueryEnabled =
    !isInitializing &&
    isAuthenticated &&
    !isDevelopmentBypass &&
    userId.length > 0;
  const {
    data: userStats,
    error,
    isError,
    isPending,
    refetch,
  } = useQuery({
    ...userStatisticsQueryOptions(userId),
    enabled: isQueryEnabled,
  });
  const streakCount = userStats?.dailyStreak ?? 0;
  const longestStreak = userStats?.longestStreak ?? 0;
  const streakMessage = getStreakMessage(streakCount);
  const statsRows = userStats
    ? ([
        { label: 'Patterns Completed', value: userStats.projectsCompleted },
        { label: 'Patterns Created', value: userStats.patternsCreated },
        { label: 'Tutorials Created', value: userStats.tutorialsCreated },
        { label: 'Tutorials Completed', value: userStats.tutorialsCompleted },
        { label: 'Reviews Created', value: userStats.reviewsCreated },
        { label: 'Materials Logged', value: userStats.materialsLogged },
        { label: 'Project Types Completed', value: userStats.projectTypesCompleted },
      ] as const)
    : null;

  return (
    <View style={styles.page}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <StreakCard
          accessibilityLabel={`Daily streak: ${streakCount} days. ${streakMessage}`}
          message={streakMessage}
          streakCount={streakCount}
          style={styles.streakCard}
        />
        <View
          accessible={!isError}
          accessibilityLabel={
            isError ? undefined : `Longest streak: ${getDayLabel(longestStreak)}`
          }
          style={styles.longestStreak}>
          {isQueryEnabled && isPending ? (
            <AppText variant="bodySmall">Loading stats…</AppText>
          ) : isError ? (
            <View style={styles.errorState}>
              <AppText accessibilityLiveRegion="polite" style={styles.errorText} variant="bodySmall">
                {getUserFacingErrorMessage(error, 'Unable to load statistics.')}
              </AppText>
              <AppButton label="Retry" onPress={() => void refetch()} style={styles.retryButton} />
            </View>
          ) : (
            <AppText variant="bodySmall">Longest Streak: {getDayLabel(longestStreak)}</AppText>
          )}
        </View>
        <View style={styles.sectionHeading}>
          <AppText variant="bodySmall">Your Stats:</AppText>
        </View>
        {statsRows ? (
          <View style={styles.statsList}>
            {statsRows.map(({ label, value }) => (
              <StatRow key={label} label={label} value={value} />
            ))}
          </View>
        ) : (
          <View style={styles.statsState}>
            <AppText variant="bodySmall">
              {isQueryEnabled && isPending
                ? 'Loading statistics…'
                : isError
                  ? 'Statistics unavailable.'
                  : 'Sign in with a real account to view statistics.'}
            </AppText>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    position: 'relative',
  },
  content: {
    alignItems: 'center',
    flexGrow: 1,
    paddingBottom: theme.spacing[5],
    paddingHorizontal: theme.spacing[5],
    paddingTop: theme.spacing[6],
  },
  streakCard: {
    alignItems: 'center',
    marginBottom: theme.spacing[2],
    width: '82%',
  },
  longestStreak: {
    ...theme.shadows.neutral,
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.medium,
    marginBottom: theme.spacing[6],
    paddingHorizontal: theme.spacing[2],
    paddingVertical: theme.spacing[2],
  },
  errorState: {
    alignItems: 'center',
    rowGap: theme.spacing[2],
  },
  errorText: {
    textAlign: 'center',
  },
  retryButton: {
    minWidth: 120,
  },
  sectionHeading: {
    ...theme.shadows.neutral,
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderBottomColor: theme.colors.navigation,
    borderBottomWidth: 2,
    borderRadius: theme.radii.medium,
    marginBottom: theme.spacing[4],
    paddingHorizontal: theme.spacing[6],
    paddingVertical: theme.spacing[2],
    width: '56%',
  },
  statsList: {
    alignSelf: 'center',
    gap: theme.spacing[5],
    width: '82%',
  },
  statsState: {
    alignItems: 'center',
    paddingVertical: theme.spacing[3],
  },
});
