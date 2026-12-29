import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { theme } from '@/theme';
import type { InventoryDetail } from '@/types/inventory-detail';

type InventoryDetailPresentationProps = {
  detail: InventoryDetail;
  onOpenNotes: () => void;
  onOpenRestock: () => void;
};

export function InventoryDetailPresentation({
  detail,
  onOpenNotes,
  onOpenRestock,
}: InventoryDetailPresentationProps) {
  return (
    <View style={styles.content}>
      {detail.imageUris.length > 0 ? (
        <View style={styles.media}>
          {detail.imageUris.slice(0, 2).map((uri) => (
            <View key={uri} style={styles.image}>
              <ImageLayer uri={uri} />
            </View>
          ))}
        </View>
      ) : null}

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
      {detail.vendors.length > 0 ? (
        <View style={styles.vendorRow}>
          {detail.vendors.map((vendor, index) => (
            <View
              key={`${vendor}-${index}`}
              style={[
                styles.vendorChip,
                { backgroundColor: VENDOR_CHIP_COLORS[index % VENDOR_CHIP_COLORS.length] },
              ]}>
              <AppText style={styles.vendorChipText} variant="caption">
                {vendor}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={onOpenNotes}
        style={({ pressed }) => [styles.previewCard, pressed && styles.pressed]}>
        <View style={styles.previewHeading}>
          <AppText variant="bodyStrong">Notes</AppText>
          <Chevron />
        </View>
        <AppText numberOfLines={2} variant="caption">
          {detail.notes?.trim() || '-'}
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

function ImageLayer({ uri }: { uri: string }) {
  return (
    <Image
      accessible={false}
      contentFit="cover"
      contentPosition="center"
      source={{ uri }}
      style={styles.imageLayer}
    />
  );
}

function MetadataLine({ label, value }: { label: string; value: string | null }) {
  return (
    <View style={styles.metadataLine}>
      <AppText style={styles.metadataLabel} variant="caption">
        {label}
      </AppText>
      <AppText style={styles.metadataValue} variant="caption">
        {value?.trim() || '-'}
      </AppText>
    </View>
  );
}

function formatQuantity(quantity: number | null, unit: string | null): string {
  if (quantity === null || !Number.isFinite(quantity)) {
    return '-';
  }

  const formattedQuantity = Number.isInteger(quantity)
    ? quantity.toString()
    : quantity.toString();
  const formattedUnit = unit?.trim() ?? '';
  return formattedUnit.length > 0 ? `${formattedQuantity} ${formattedUnit}` : formattedQuantity;
}

const VENDOR_CHIP_COLORS = [
  theme.colors.secondaryAction,
  theme.colors.primaryAction,
  theme.colors.highlight,
] as const;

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
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.medium,
    flex: 1,
    height: '100%',
    overflow: 'hidden',
    width: 0,
  },
  imageLayer: {
    ...StyleSheet.absoluteFill,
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
    minHeight: 72,
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[3],
  },
  vendorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing[1],
  },
  vendorChip: {
    borderRadius: theme.radii.pill,
    minHeight: 24,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing[2],
    paddingVertical: theme.spacing[1],
  },
  vendorChipText: {
    color: theme.colors.primaryText,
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
