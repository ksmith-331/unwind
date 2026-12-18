import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';

import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { InventoryTile } from '@/components/inventory-tile';
import { SEARCH_FILTER_ICON, SearchInput } from '@/components/search-input';
import { inventoryCollectionQueryOptions } from '@/lib/inventory-queries';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

export default function LibraryInventoryRoute() {
  const [searchText, setSearchText] = useState('');
  const [tileSize, setTileSize] = useState(0);
  const { isAuthenticated, isDevelopmentBypass, isInitializing, user } = useAuth();
  const userId = user?.id ?? '';
  const isQueryEnabled =
    !isInitializing &&
    isAuthenticated &&
    !isDevelopmentBypass &&
    userId.length > 0;
  const {
    data: inventoryItems = [],
    error,
    isError,
    isPending,
    refetch,
  } = useQuery({
    ...inventoryCollectionQueryOptions(userId),
    enabled: isQueryEnabled,
  });
  const matchingItems = useMemo(() => {
    const normalizedQuery = searchText.trim().toLowerCase();
    return inventoryItems.filter((item) =>
      item.name.toLowerCase().includes(normalizedQuery),
    );
  }, [inventoryItems, searchText]);
  const isLoadingInventory = isQueryEnabled && isPending;
  const emptyMessage = !isQueryEnabled
    ? 'Sign in with a real account to view your inventory.'
    : 'No inventory items found';

  return (
    <View
      onLayout={({ nativeEvent }) => {
        const gridWidth = nativeEvent.layout.width;
        const gap = theme.spacing[3];
        const horizontalPadding = theme.spacing[5];
        setTileSize((gridWidth - horizontalPadding * 2 - gap * 2) / 3);
      }}
      style={styles.container}>
      <FlatList
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.gridContent}
        data={matchingItems}
        ItemSeparatorComponent={RowSeparator}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          isLoadingInventory ? (
            <AppText style={styles.emptyMessage} variant="body">
              Loading inventory…
            </AppText>
          ) : isError ? (
            <View style={styles.errorState}>
              <AppText accessibilityLiveRegion="polite" style={styles.errorText} variant="body">
                {getUserFacingErrorMessage(error, 'Unable to load inventory.')}
              </AppText>
              <AppButton label="Retry" onPress={() => void refetch()} style={styles.retryButton} />
            </View>
          ) : (
            <AppText style={styles.emptyMessage} variant="body">
              {emptyMessage}
            </AppText>
          )
        }
        ListHeaderComponent={
          <View style={styles.search}>
            <SearchInput
              accessibilityLabel="Search inventory"
              onChangeText={setSearchText}
              placeholder="Search"
              trailingActions={[
                {
                  accessibilityLabel: 'Filter inventory',
                  icon: SEARCH_FILTER_ICON,
                },
              ]}
              value={searchText}
            />
          </View>
        }
        keyboardShouldPersistTaps="handled"
        numColumns={3}
        renderItem={({ item }) => (
          <InventoryTile
            item={item}
            onPress={() =>
              router.push({
                pathname: '/inventory/[inventoryItemId]',
                params: { inventoryItemId: item.id },
              })
            }
            size={tileSize}
          />
        )}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

function RowSeparator() {
  return <View style={styles.rowSeparator} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gridContent: {
    flexGrow: 1,
    paddingBottom: 92,
    paddingHorizontal: theme.spacing[5],
  },
  search: {
    marginBottom: theme.spacing[6],
    marginTop: theme.spacing[5],
  },
  row: {
    columnGap: theme.spacing[3],
  },
  rowSeparator: {
    height: theme.spacing[6],
  },
  emptyMessage: {
    paddingTop: theme.spacing[6],
    textAlign: 'center',
  },
  errorState: {
    alignItems: 'center',
    gap: theme.spacing[3],
    paddingTop: theme.spacing[6],
  },
  errorText: {
    textAlign: 'center',
  },
  retryButton: {
    minWidth: 140,
  },
});
