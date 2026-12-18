import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { AppText } from '@/components/app-text';
import { AppButton } from '@/components/app-button';
import { ProjectItemGrid } from '@/components/project-item-grid';
import { SEARCH_FILTER_ICON, SearchInput } from '@/components/search-input';
import { inProgressProjectsQueryOptions } from '@/lib/projects-queries';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

export default function ProjectsInProgressRoute() {
  const [query, setQuery] = useState('');
  const { isAuthenticated, isDevelopmentBypass, isInitializing, user } = useAuth();
  const userId = user?.id ?? '';
  const isQueryEnabled =
    !isInitializing &&
    isAuthenticated &&
    !isDevelopmentBypass &&
    userId.length > 0;
  const {
    data: projectItems = [],
    error,
    isError,
    isPending,
    refetch,
  } = useQuery({
    ...inProgressProjectsQueryOptions(userId),
    enabled: isQueryEnabled,
  });
  const isLoadingProjects = isQueryEnabled && isPending;
  const visibleItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return projectItems.filter((item) =>
      item.title.toLowerCase().includes(normalizedQuery),
    );
  }, [projectItems, query]);

  return (
    <View style={styles.page}>
      <View style={styles.search}>
        <SearchInput
          accessibilityLabel="Search projects in progress"
          onChangeText={setQuery}
          placeholder="Search"
          trailingActions={[{ accessibilityLabel: 'Filter projects', icon: SEARCH_FILTER_ICON }]}
          value={query}
        />
      </View>
      {isLoadingProjects ? (
        <ScrollView
          contentContainerStyle={styles.emptyState}
          keyboardShouldPersistTaps="handled">
          <AppText accessibilityLiveRegion="polite" variant="body">
            Loading projects…
          </AppText>
        </ScrollView>
      ) : isError ? (
        <ScrollView
          contentContainerStyle={styles.emptyState}
          keyboardShouldPersistTaps="handled">
          <AppText accessibilityLiveRegion="polite" style={styles.errorText} variant="body">
            {getUserFacingErrorMessage(
              error,
              'Unable to load in-progress projects.',
            )}
          </AppText>
          <AppButton label="Retry" onPress={() => void refetch()} style={styles.retryButton} />
        </ScrollView>
      ) : visibleItems.length > 0 ? (
        <ProjectItemGrid items={visibleItems} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.emptyState}
          keyboardShouldPersistTaps="handled">
          <AppText variant="body">No projects found.</AppText>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  search: {
    paddingHorizontal: theme.spacing[5],
    paddingTop: theme.spacing[5],
  },
  emptyState: {
    alignItems: 'center',
    flexGrow: 1,
    justifyContent: 'center',
    rowGap: theme.spacing[4],
    padding: theme.spacing[6],
  },
  errorText: {
    textAlign: 'center',
  },
  retryButton: {
    minWidth: 140,
  },
});