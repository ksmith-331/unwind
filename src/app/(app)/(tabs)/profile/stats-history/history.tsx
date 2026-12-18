import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useQuery } from '@tanstack/react-query';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { HistoryPreviewCard } from '@/components/history-preview-card';
import {
  SEARCH_FILTER_ICON,
  SearchInput,
} from '@/components/search-input';
import { historyPreviewsQueryOptions } from '@/lib/history-queries';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';
import { getPreviewAccent } from '@/utils/preview-accent';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

export default function ProfileHistoryRoute() {
  const [searchText, setSearchText] = useState('');
  const { isAuthenticated, isDevelopmentBypass, isInitializing, user } = useAuth();
  const userId = user?.id ?? '';
  const isQueryEnabled =
    !isInitializing &&
    isAuthenticated &&
    !isDevelopmentBypass &&
    userId.length > 0;
  const {
    data: historyItems = [],
    error,
    isError,
    isPending,
    refetch,
  } = useQuery({
    ...historyPreviewsQueryOptions(userId),
    enabled: isQueryEnabled,
  });

  useFocusEffect(
    useCallback(() => {
      if (isQueryEnabled) {
        void refetch();
      }
    }, [isQueryEnabled, refetch]),
  );

  const filteredHistory = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    if (query.length === 0) {
      return historyItems;
    }
    return historyItems.filter((item) =>
      item.title.toLowerCase().includes(query),
    );
  }, [historyItems, searchText]);

  return (
    <View style={styles.page}>
      <View style={styles.search}>
        <SearchInput
          accessibilityLabel="Search history"
          onChangeText={setSearchText}
          placeholder="Search"
          trailingActions={[
            {
              accessibilityLabel: 'Filter history',
              icon: SEARCH_FILTER_ICON,
            },
          ]}
          value={searchText}
        />
      </View>
      {isQueryEnabled && isPending ? (
        <View style={styles.emptyState}>
          <AppText variant="body">Loading history…</AppText>
        </View>
      ) : isError ? (
        <View style={styles.emptyState}>
          <AppText accessibilityLiveRegion="polite" style={styles.errorText} variant="body">
            {getUserFacingErrorMessage(error, 'Unable to load history.')}
          </AppText>
          <AppButton label="Retry" onPress={() => void refetch()} style={styles.retryButton} />
        </View>
      ) : filteredHistory.length > 0 ? (
        <ScrollView
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {filteredHistory.map((item, index) => (
            <HistoryPreviewCard
              accent={getPreviewAccent(index)}
              item={item}
              key={item.historyId}
            />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.emptyState}>
          <AppText variant="body">
            {isQueryEnabled
              ? 'No history items found'
              : 'Sign in with a real account to view your history.'}
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    paddingHorizontal: theme.spacing[5],
  },
  search: {
    marginBottom: theme.spacing[5],
    marginTop: theme.spacing[5],
  },
  list: {
    gap: theme.spacing[5],
    paddingBottom: theme.spacing[6],
  },
  emptyState: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    rowGap: theme.spacing[3],
  },
  errorText: {
    textAlign: 'center',
  },
  retryButton: {
    minWidth: 140,
  },
});
