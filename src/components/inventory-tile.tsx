import { Image, Pressable, StyleSheet, View } from 'react-native';

import type { InventoryPreview } from '@/types/inventory-preview';
import { theme } from '@/theme';

type InventoryTileProps = {
  item: InventoryPreview;
  size: number;
  onPress: () => void;
};

export function InventoryTile({ item, size, onPress }: InventoryTileProps) {
  const thumbnail = item.thumbnail;

  return (
    <View
      style={[
        styles.shadow,
        {
          height: size,
          width: size,
        },
      ]}>
      <Pressable
        accessibilityLabel={item.name}
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          styles.tile,
          { backgroundColor: theme.colors.surface },
          pressed && styles.pressed,
        ]}>
        {thumbnail.state === 'image' ? (
          <Image
            accessible={false}
            resizeMode="cover"
            source={thumbnail.source}
            style={styles.thumbnail}
            testID="inventory-thumbnail-image"
          />
        ) : (
          <View pointerEvents="none" style={styles.placeholderContainer} testID="inventory-thumbnail-placeholder">
            <View style={styles.placeholderMotif}>
              <View style={[styles.thread, styles.mintThread]} />
              <View style={[styles.thread, styles.orangeThread]} />
              <View style={[styles.thread, styles.yellowThread]} />
            </View>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    ...theme.shadows.neutral,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.medium,
  },
  tile: {
    alignItems: 'center',
    borderRadius: theme.radii.medium,
    flex: 1,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbnail: {
    ...StyleSheet.absoluteFill,
    borderRadius: theme.radii.medium,
    overflow: 'hidden',
  },
  placeholderContainer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderMotif: {
    alignItems: 'center',
    gap: theme.spacing[1],
    justifyContent: 'center',
    transform: [{ rotate: '-35deg' }],
    width: '84%',
  },
  thread: {
    borderRadius: theme.radii.pill,
    height: 6,
    width: '100%',
  },
  mintThread: {
    backgroundColor: theme.colors.secondaryAction,
  },
  orangeThread: {
    backgroundColor: theme.colors.primaryAction,
    width: '80%',
  },
  yellowThread: {
    backgroundColor: theme.colors.highlight,
    width: '90%',
  },
  pressed: {
    opacity: 0.82,
  },
});
