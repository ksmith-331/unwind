import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { ProjectItemGrid } from '@/components/project-item-grid';
import { SEARCH_FILTER_ICON, SearchInput } from '@/components/search-input';
import { getSavedProjectItems } from '@/mocks/project-collections';
import { useMockContentState } from '@/mocks/content-state';
import { theme } from '@/theme';

export default function ProjectsSavedRoute() {
  const [query, setQuery] = useState('');
  const contentStates = useMockContentState((state) => state.contentStates);
  const visibleItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return getSavedProjectItems(contentStates).filter((item) =>
      item.title.toLowerCase().includes(normalizedQuery),
    );
  }, [contentStates, query]);

  return (
    <View style={styles.page}>
      <View style={styles.search}>
        <SearchInput
          accessibilityLabel="Search saved projects"
          onChangeText={setQuery}
          placeholder="Search"
          trailingActions={[{ accessibilityLabel: 'Filter projects', icon: SEARCH_FILTER_ICON }]}
          value={query}
        />
      </View>
      {visibleItems.length > 0 ? (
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
    padding: theme.spacing[6],
  },
});