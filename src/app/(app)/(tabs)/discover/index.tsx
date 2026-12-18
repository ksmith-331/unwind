import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { AppButton } from '@/components/app-button';
import { AppCard } from '@/components/app-card';
import { AppText } from '@/components/app-text';
import { PatternPreviewCard } from '@/components/pattern-preview-card';
import { PatternThumbnail } from '@/components/pattern-thumbnail';
import { SEARCH_FILTER_ICON, SearchInput, type SearchInputAction } from '@/components/search-input';
import {
  myPatternPreviewsQueryOptions,
  publishedPatternPreviewsQueryOptions,
} from '@/lib/discover-queries';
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

export default function DiscoverCreateRoute() {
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
    error: myPatternsError,
    isError: isMyPatternsError,
    isPending: isMyPatternsPending,
    refetch: refetchMyPatterns,
  } = useQuery({
    ...myPatternPreviewsQueryOptions(userId),
    enabled: isQueryEnabled,
  });
  const {
    data: communityPatterns = [],
    error,
    isError,
    isPending,
    refetch,
  } = useQuery({
    ...publishedPatternPreviewsQueryOptions(userId),
    enabled: isQueryEnabled,
  });
  const isSearching = query.trim().length > 0;
  const visiblePatterns = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return communityPatterns.filter((pattern) =>
      !normalizedQuery ||
      pattern.title.toLowerCase().includes(normalizedQuery),
    );
  }, [communityPatterns, query]);
  const isLoadingPatterns = isQueryEnabled && isPending;
  const showEmptyCommunityState =
    isQueryEnabled &&
    !isLoadingPatterns &&
    !isError &&
    visiblePatterns.length === 0;
  const isLoadingMyPatterns = isQueryEnabled && isMyPatternsPending;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <SearchInput
        accessibilityLabel="Search community patterns"
        onChangeText={setQuery}
        placeholder="Search"
        trailingActions={SEARCH_ACTIONS}
        value={query}
      />

      {!isSearching && (
        <AppCard style={styles.myPatternsCard}>
          <Pressable
            accessibilityLabel="View my Patterns"
            accessibilityRole="button"
            hitSlop={{ bottom: 6, top: 6 }}
            onPress={() => router.push('/profile/library/patterns')}
            style={({ pressed }) => [styles.myPatternsHeader, pressed && styles.pressed]}>
            <AppText variant="bodySmallStrong">My Patterns</AppText>
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={styles.chevron}>
              <AppText color="primaryText" variant="heading3">
                ›
              </AppText>
            </View>
          </Pressable>
          <ScrollView
            contentContainerStyle={styles.thumbnailList}
            horizontal
            showsHorizontalScrollIndicator={false}>
            {isLoadingMyPatterns ? (
              <AppText style={styles.personalMessage} variant="body">
                Loading your patterns…
              </AppText>
            ) : isMyPatternsError ? (
              <View style={styles.personalErrorState}>
                <AppText accessibilityLiveRegion="polite" style={styles.errorText} variant="body">
                  {getUserFacingErrorMessage(
                    myPatternsError,
                    'Unable to load your patterns.',
                  )}
                </AppText>
                <AppButton
                  label="Retry"
                  onPress={() => void refetchMyPatterns()}
                  style={styles.retryButton}
                />
              </View>
            ) : myPatterns.length > 0 ? (
              myPatterns.map((pattern, index) => (
                <PatternThumbnail
                  accent={getPreviewAccent(index + 1)}
                  key={pattern.id}
                  pattern={pattern}
                />
              ))
            ) : (
              <AppText style={styles.personalMessage} variant="body">
                {isQueryEnabled
                  ? "You haven't created any patterns yet."
                  : 'Sign in with a real account to view your patterns.'}
              </AppText>
            )}
          </ScrollView>
        </AppCard>
      )}

      <View style={styles.communitySection}>
        {!isSearching && (
          <AppText style={styles.sectionTitle} variant="bodyStrong">
            Patterns
          </AppText>
        )}
        {isLoadingPatterns ? (
          <AppText style={styles.emptyMessage} variant="body">
            Loading patterns…
          </AppText>
        ) : isError ? (
          <View style={styles.errorState}>
            <AppText accessibilityLiveRegion="polite" style={styles.errorText} variant="body">
              {getUserFacingErrorMessage(error, 'Unable to load patterns.')}
            </AppText>
            <AppButton label="Retry" onPress={() => void refetch()} style={styles.retryButton} />
          </View>
        ) : visiblePatterns.length > 0 ? (
          <View style={styles.communityList}>
            {visiblePatterns.map((pattern, index) => (
              <PatternPreviewCard
                accent={getPreviewAccent(index)}
                key={pattern.id}
                pattern={pattern}
              />
            ))}
          </View>
        ) : showEmptyCommunityState ? (
          <AppText style={styles.emptyMessage} variant="body">
            No patterns available yet.
          </AppText>
        ) : (
          <AppText style={styles.emptyMessage} variant="body">
            No patterns found
          </AppText>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    gap: theme.spacing[4],
    padding: theme.spacing[5],
    paddingBottom: theme.spacing[7],
  },
  myPatternsCard: {
    paddingVertical: theme.spacing[2],
  },
  myPatternsHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 32,
    justifyContent: 'space-between',
    marginBottom: 0,
  },
  chevron: {
    alignItems: 'center',
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  thumbnailList: {
    alignItems: 'center',
    gap: theme.spacing[2],
    paddingVertical: theme.spacing[1],
  },
  personalErrorState: {
    alignItems: 'center',
    gap: theme.spacing[3],
    minHeight: 60,
    paddingVertical: theme.spacing[1],
  },
  personalMessage: {
    minHeight: 60,
    paddingHorizontal: theme.spacing[1],
    paddingVertical: theme.spacing[1],
  },
  communitySection: {
    gap: theme.spacing[2],
  },
  sectionTitle: {
    marginHorizontal: theme.spacing[1],
  },
  communityList: {
    gap: theme.spacing[4],
  },
  emptyMessage: {
    paddingHorizontal: theme.spacing[1],
    paddingVertical: theme.spacing[3],
  },
  errorState: {
    alignItems: 'center',
    gap: theme.spacing[3],
    paddingHorizontal: theme.spacing[1],
    paddingVertical: theme.spacing[3],
  },
  errorText: {
    textAlign: 'center',
  },
  retryButton: {
    minWidth: 140,
  },
  pressed: {
    opacity: 0.7,
  },
});