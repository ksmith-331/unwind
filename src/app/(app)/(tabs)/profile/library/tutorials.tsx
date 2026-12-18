import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { TutorialPreviewCard } from '@/components/tutorial-preview-card';
import { SEARCH_FILTER_ICON, SearchInput, type SearchInputAction } from '@/components/search-input';
import { myTutorialPreviewsQueryOptions } from '@/lib/discover-queries';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';
import { getPreviewAccent } from '@/utils/preview-accent';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

const SEARCH_ACTIONS: readonly SearchInputAction[] = [
  {
    accessibilityLabel: 'Filter tutorials',
    icon: SEARCH_FILTER_ICON,
  },
];

export default function LibraryTutorialsRoute() {
  const [query, setQuery] = useState('');
  const { isAuthenticated, isDevelopmentBypass, isInitializing, user } = useAuth();
  const userId = user?.id ?? '';
  const isQueryEnabled =
    !isInitializing &&
    isAuthenticated &&
    !isDevelopmentBypass &&
    userId.length > 0;
  const {
    data: myTutorials = [],
    error,
    isError,
    isPending,
    refetch,
  } = useQuery({
    ...myTutorialPreviewsQueryOptions(userId),
    enabled: isQueryEnabled,
  });
  const isLoadingTutorials = isQueryEnabled && isPending;
  const filteredTutorials = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) {
      return myTutorials;
    }

    return myTutorials.filter((tutorial) =>
      tutorial.title.toLowerCase().includes(normalizedQuery),
    );
  }, [myTutorials, query]);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <SearchInput
        accessibilityLabel="Search my tutorials"
        onChangeText={setQuery}
        placeholder="Search"
        trailingActions={SEARCH_ACTIONS}
        value={query}
      />
      {isLoadingTutorials ? (
        <AppText style={styles.emptyMessage} variant="body">
          Loading your tutorials…
        </AppText>
      ) : isError ? (
        <View style={styles.errorState}>
          <AppText accessibilityLiveRegion="polite" style={styles.errorText} variant="body">
            {getUserFacingErrorMessage(error, 'Unable to load your tutorials.')}
          </AppText>
          <AppButton label="Retry" onPress={() => void refetch()} style={styles.retryButton} />
        </View>
      ) : filteredTutorials.length > 0 ? (
        <View style={styles.tutorialList}>
          {filteredTutorials.map((tutorial, index) => (
            <TutorialPreviewCard
              accent={getPreviewAccent(index)}
              key={tutorial.id}
              tutorial={tutorial}
            />
          ))}
        </View>
      ) : (
        <AppText style={styles.emptyMessage} variant="body">
          {isQueryEnabled
            ? 'No tutorials found'
            : 'Sign in with a real account to view your tutorials.'}
        </AppText>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    gap: theme.spacing[5],
    paddingBottom: 92,
    paddingHorizontal: theme.spacing[6],
    paddingTop: theme.spacing[5],
  },
  tutorialList: {
    gap: theme.spacing[4],
  },
  errorState: {
    alignItems: 'center',
    gap: theme.spacing[3],
  },
  errorText: {
    textAlign: 'center',
  },
  emptyMessage: {
    paddingHorizontal: theme.spacing[1],
    paddingVertical: theme.spacing[3],
  },
  retryButton: {
    minWidth: 140,
  },
});
