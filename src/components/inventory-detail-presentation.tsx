import { Pressable, StyleSheet, View } from 'react-native';
import { SymbolView } from 'expo-symbols';

import { AppText } from '@/components/app-text';
import type { InventoryDetail } from '@/types/inventory-detail';
import { theme } from '@/theme';

type InventoryDetailPresentationProps = {
  detail: InventoryDetail;
  onOpenNotes: () => void;
  onOpenRestock: () => void;
};

const YARN_STRANDS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

export function InventoryDetailPresentation({
  detail,
  onOpenNotes,
  onOpenRestock,
}: InventoryDetailPresentationProps) {
  return (
    <View style={styles.content}>
      <View style={styles.media}>
        <PlaceholderImage />
        <PlaceholderImage />
      </View>

      <View style={styles.metadata}>
        <MetadataLine label="Brand" value={detail.brand} />
        <MetadataLine label="Color" value={detail.color} />
        <MetadataLine label="Type" value={detail.type} />
        <MetadataLine label="Size" value={detail.size} />
        <MetadataLine label="SKU" value={detail.sku} />
        <MetadataLine
          label="Quantity"
          value={formatQuantity(detail.quantity, detail.unit)}
        />
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={onOpenNotes}
        style={({ pressed }) => [styles.previewCard, pressed && styles.pressed]}>
        <View style={styles.previewHeading}>
          <AppText variant="bodyStrong">Notes</AppText>
          <Chevron />
        </View>
        <AppText numberOfLines={2} variant="caption">
          {detail.notes?.trim() || 'No notes added yet.'}
        </AppText>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={onOpenRestock}
        style={({ pressed }) => [
          styles.previewCard,
          styles.restockCard,
          pressed && styles.pressed,
        ]}>
        <View style={styles.previewHeading}>
          <View>
            <AppText variant="bodyStrong">Time to Restock?</AppText>
            <AppText numberOfLines={1} variant="caption">
              {detail.restockPreview}
            </AppText>
          </View>
          <Chevron />
        </View>
      </Pressable>
    </View>
  );
}

function PlaceholderImage() {
  return (
    <View style={styles.image}>
      <View pointerEvents="none" style={styles.placeholderMotif}>
        {YARN_STRANDS.map((strand) => (
          <View
            key={strand}
            style={[
              styles.placeholderStrand,
              {
                top: `${strand * 14 - 28}%`,
                transform: [{ rotate: '-13deg' }],
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

function MetadataLine({ label, value }: { label: string; value: string | null }) {
  return (
    <View style={styles.metadataLine}>
      <AppText style={styles.metadataLabel} variant="caption">
        {label}
      </AppText>
      <AppText style={styles.metadataValue} variant="caption">
        {value?.trim() || '—'}
      </AppText>
    </View>
  );
}

function formatQuantity(quantity: number | null, unit: string | null): string {
  if (quantity === null || !Number.isFinite(quantity)) {
    return '—';
  }

  const formattedQuantity = Number.isInteger(quantity)
    ? quantity.toString()
    : quantity.toString();
  const formattedUnit = unit?.trim() ?? '';
  return formattedUnit.length > 0 ? `${formattedQuantity} ${formattedUnit}` : formattedQuantity;
}

function Chevron() {
  return (
    <SymbolView
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
      size={18}
      tintColor={theme.colors.navigation}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    gap: theme.spacing[3],
    paddingBottom: theme.spacing[5],
    paddingTop: theme.spacing[1],
  },
  media: {
    aspectRatio: 2.69,
    flexDirection: 'row',
    gap: theme.spacing[5],
  },
  image: {
    ...theme.shadows.neutral,
    backgroundColor: theme.colors.secondaryAction,
    borderRadius: theme.radii.medium,
    flex: 1,
    height: '100%',
    overflow: 'hidden',
    width: 0,
  },
  placeholderMotif: {
    ...StyleSheet.absoluteFill,
  },
  placeholderStrand: {
    backgroundColor: theme.colors.highlight,
    height: 5,
    left: '-20%',
    opacity: 0.62,
    position: 'absolute',
    width: '145%',
  },
  metadata: {
    ...theme.shadows.neutral,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.medium,
    gap: theme.spacing[1],
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[2],
  },
  metadataLine: {
    alignItems: 'baseline',
    flexDirection: 'row',
  },
  metadataLabel: {
    flex: 0.32,
  },
  metadataValue: {
    flex: 0.68,
  },
  previewCard: {
    ...theme.shadows.neutral,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.medium,
    gap: theme.spacing[1],
    justifyContent: 'center',
    minHeight: 136,
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[3],
  },
  previewHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  restockCard: {
    minHeight: 64,
  },
  pressed: {
    opacity: 0.72,
  },
});
