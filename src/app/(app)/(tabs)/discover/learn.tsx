import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { AppButton } from '@/components/app-button';
import { AppCard } from '@/components/app-card';
import { AppText } from '@/components/app-text';
import { SEARCH_FILTER_ICON, SearchInput, type SearchInputAction } from '@/components/search-input';
import { TutorialPreviewCard } from '@/components/tutorial-preview-card';
import { TutorialThumbnail } from '@/components/tutorial-thumbnail';
import {
  continueTutorialPreviewsQueryOptions,
  myTutorialPreviewsQueryOptions,
  publishedTutorialPreviewsQueryOptions,
} from '@/lib/discover-queries';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';
import type { TutorialPreview } from '@/types/tutorial-preview';
import { getPreviewAccent } from '@/utils/preview-accent';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

const SEARCH_ACTIONS: readonly SearchInputAction[] = [
  {
    accessibilityLabel: 'Filter tutorials',
    icon: SEARCH_FILTER_ICON,
  },
];

type TutorialStripProps = {
  title: string;
  tutorials: readonly TutorialPreview[];
  accentOffset: number;
  destination: '/profile/library/tutorials' | '/projects';
  accessibilityLabel: string;
  isQueryEnabled: boolean;
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  emptyMessage: string;
};

function TutorialStrip({
  title,
  tutorials,
  accentOffset,
  destination,
  accessibilityLabel,
  isQueryEnabled,
  isLoading,
  errorMessage,
  onRetry,
  emptyMessage,
}: TutorialStripProps) {
  const renderContent = () => {
    if (isLoading) {
      return (
        <AppText style={styles.personalMessage} variant="body">
          Loading…
        </AppText>
      );
    }

    if (errorMessage) {
      return (
        <View style={styles.personalErrorState}>
          <AppText accessibilityLiveRegion="polite" style={styles.errorText} variant="body">
            {errorMessage}
          </AppText>
          <AppButton label="Retry" onPress={onRetry} style={styles.retryButton} />
        </View>
      );
    }

    if (tutorials.length === 0) {
      return (
        <AppText style={styles.personalMessage} variant="body">
          {isQueryEnabled
            ? emptyMessage
            : 'Sign in with a real account to view this section.'}
        </AppText>
      );
    }

    return (
      <ScrollView
        contentContainerStyle={styles.thumbnailList}
        horizontal
        showsHorizontalScrollIndicator={false}>
        {tutorials.map((tutorial, index) => (
          <TutorialThumbnail
            accent={getPreviewAccent(index + accentOffset)}
            key={tutorial.id}
            tutorial={tutorial}
          />
        ))}
      </ScrollView>
    );
  };

  return (
    <AppCard style={styles.tutorialSection}>
      <Pressable
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        hitSlop={{ bottom: 6, top: 6 }}
        onPress={() => router.push(destination)}
        style={({ pressed }) => [styles.sectionHeader, pressed && styles.pressed]}>
        <AppText variant="bodySmallStrong">{title}</AppText>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.chevron}>
          <AppText color="primaryText" variant="heading3">
            ›
          </AppText>
        </View>
      </Pressable>
      {renderContent()}
    </AppCard>
  );
}

export default function DiscoverLearnRoute() {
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
    error: myTutorialsError,
    isError: isMyTutorialsError,
    isPending: isMyTutorialsPending,
    refetch: refetchMyTutorials,
  } = useQuery({
    ...myTutorialPreviewsQueryOptions(userId),
    enabled: isQueryEnabled,
  });
  const {
    data: continueTutorials = [],
    error: continueError,
    isError: isContinueError,
    isPending: isContinuePending,
    refetch: refetchContinue,
  } = useQuery({
    ...continueTutorialPreviewsQueryOptions(userId),
    enabled: isQueryEnabled,
  });
  const {
    data: communityTutorials = [],
    error,
    isError,
    isPending,
    refetch,
  } = useQuery({
    ...publishedTutorialPreviewsQueryOptions(userId),
    enabled: isQueryEnabled,
  });
  const isSearching = query.trim().length > 0;
  const visibleTutorials = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return communityTutorials.filter((tutorial) =>
      !normalizedQuery ||
      tutorial.title.toLowerCase().includes(normalizedQuery),
    );
  }, [communityTutorials, query]);
  const isLoadingTutorials = isQueryEnabled && isPending;
  const showEmptyCommunityState =
    isQueryEnabled &&
    !isLoadingTutorials &&
    !isError &&
    visibleTutorials.length === 0;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <SearchInput
        accessibilityLabel="Search community tutorials"
        onChangeText={setQuery}
        placeholder="Search"
        trailingActions={SEARCH_ACTIONS}
        value={query}
      />

      {!isSearching && (
        <>
          <TutorialStrip
            accentOffset={0}
            accessibilityLabel="View tutorials in progress"
            destination="/projects"
            title="Continue . . ."
            isQueryEnabled={isQueryEnabled}
            isLoading={isQueryEnabled && isContinuePending}
            errorMessage={
              isContinueError
                ? getUserFacingErrorMessage(
                    continueError,
                    'Unable to load tutorials in progress.',
                  )
                : null
            }
            onRetry={() => void refetchContinue()}
            emptyMessage="No tutorials in progress yet."
            tutorials={continueTutorials}
          />
          <TutorialStrip
            accentOffset={1}
            accessibilityLabel="View my Tutorials"
            destination="/profile/library/tutorials"
            title="My Tutorials"
            isQueryEnabled={isQueryEnabled}
            isLoading={isQueryEnabled && isMyTutorialsPending}
            errorMessage={
              isMyTutorialsError
                ? getUserFacingErrorMessage(
                    myTutorialsError,
                    'Unable to load your tutorials.',
                  )
                : null
            }
            onRetry={() => void refetchMyTutorials()}
            emptyMessage="You haven't created any tutorials yet."
            tutorials={myTutorials}
          />
        </>
      )}

      <View style={styles.communitySection}>
        {!isSearching && (
          <AppText style={styles.sectionTitle} variant="bodyStrong">
            Tutorials
          </AppText>
        )}
        {isLoadingTutorials ? (
          <AppText style={styles.emptyMessage} variant="body">
            Loading tutorials…
          </AppText>
        ) : isError ? (
          <View style={styles.errorState}>
            <AppText accessibilityLiveRegion="polite" style={styles.errorText} variant="body">
              {getUserFacingErrorMessage(error, 'Unable to load tutorials.')}
            </AppText>
            <AppButton label="Retry" onPress={() => void refetch()} style={styles.retryButton} />
          </View>
        ) : visibleTutorials.length > 0 ? (
          <View style={styles.communityList}>
            {visibleTutorials.map((tutorial, index) => (
              <TutorialPreviewCard
                accent={getPreviewAccent(index)}
                key={tutorial.id}
                tutorial={tutorial}
              />
            ))}
          </View>
        ) : showEmptyCommunityState ? (
          <AppText style={styles.emptyMessage} variant="body">
            No tutorials available yet.
          </AppText>
        ) : (
          <AppText style={styles.emptyMessage} variant="body">
            No tutorials found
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
  tutorialSection: {
    paddingVertical: theme.spacing[2],
  },
  sectionHeader: {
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