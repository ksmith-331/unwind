import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { PatternPreviewCard } from '@/components/pattern-preview-card';
import { SEARCH_FILTER_ICON, SearchInput, type SearchInputAction } from '@/components/search-input';
import { myPatternPreviewsQueryOptions } from '@/lib/discover-queries';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';
import { getPreviewAccent } from '@/utils/preview-accent';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

const SEARCH_ACTIONS: readonly SearchInputAction[] = [
  {
    accessibilityLabel: 'Filter patterns',
    icon: SEARCH_FILTER_ICON,
  },
];

export default function LibraryPatternsRoute() {
  const [query, setQuery] = useState('');
  const { isAuthenticated, isDevelopmentBypass, isInitializing, user } = useAuth();
  const userId = user?.id ?? '';
  const isQueryEnabled =
    !isInitializing &&
    isAuthenticated &&
    !isDevelopmentBypass &&
    userId.length > 0;
  const {
    data: myPatterns = [],
    error,
    isError,
    isPending,
    refetch,
  } = useQuery({
    ...myPatternPreviewsQueryOptions(userId),
    enabled: isQueryEnabled,
  });
  const isLoadingPatterns = isQueryEnabled && isPending;
  const filteredPatterns = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) {
      return myPatterns;
    }

    return myPatterns.filter((pattern) =>
      pattern.title.toLowerCase().includes(normalizedQuery),
    );
  }, [myPatterns, query]);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <SearchInput
        accessibilityLabel="Search my patterns"
        onChangeText={setQuery}
        placeholder="Search"
        trailingActions={SEARCH_ACTIONS}
        value={query}
      />
      {isLoadingPatterns ? (
        <AppText style={styles.emptyMessage} variant="body">
          Loading your patterns…
        </AppText>
      ) : isError ? (
        <View style={styles.errorState}>
          <AppText accessibilityLiveRegion="polite" style={styles.errorText} variant="body">
            {getUserFacingErrorMessage(error, 'Unable to load your patterns.')}
          </AppText>
          <AppButton label="Retry" onPress={() => void refetch()} style={styles.retryButton} />
        </View>
      ) : filteredPatterns.length > 0 ? (
        <View style={styles.patternList}>
          {filteredPatterns.map((pattern, index) => (
            <PatternPreviewCard
              accent={getPreviewAccent(index)}
              key={pattern.id}
              pattern={pattern}
            />
          ))}
        </View>
      ) : (
        <AppText style={styles.emptyMessage} variant="body">
          {isQueryEnabled
            ? 'No patterns found'
            : 'Sign in with a real account to view your patterns.'}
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
  patternList: {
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
