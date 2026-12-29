import { Image, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppButton } from '@/components/app-button';
import { AppText, manropeFontFamilies } from '@/components/app-text';
import type { InventoryDraft } from '@/lib/inventory-editor';
import type {
  InventoryImageDraft,
  InventoryImageSlot,
} from '@/lib/inventory-image-editor';
import type { InventoryVendorOption } from '@/lib/inventory-repository';
import { theme } from '@/theme';

type InventoryEditorFormProps = {
  draft: InventoryDraft;
  submitLabel: string;
  isSubmitting: boolean;
  vendorOptions: InventoryVendorOption[];
  imageDraft: InventoryImageDraft;
  vendorErrorMessage?: string | null;
  onRetryVendors?: () => void;
  onChangeField: (field: keyof Omit<InventoryDraft, 'vendorIds'>, value: string) => void;
  onToggleVendor: (vendorId: string) => void;
  onSubmit: () => void;
  onPickImage: (slot: InventoryImageSlot) => void;
  onRemoveImage: (slot: InventoryImageSlot) => void;
};

const VENDOR_CHIP_COLORS = [
  theme.colors.secondaryAction,
  theme.colors.primaryAction,
  theme.colors.highlight,
] as const;

export function InventoryEditorForm({
  draft,
  submitLabel,
  isSubmitting,
  vendorOptions,
  imageDraft,
  vendorErrorMessage = null,
  onRetryVendors,
  onChangeField,
  onToggleVendor,
  onSubmit,
  onPickImage,
  onRemoveImage,
}: InventoryEditorFormProps) {
  return (
    <View style={styles.formCard}>
      <Field
        isRequired
        label="Item Name"
        onChangeText={(value) => onChangeField('name', value)}
        value={draft.name}
      />
      <Field label="Brand" onChangeText={(value) => onChangeField('brand', value)} value={draft.brand} />
      <Field label="Color" onChangeText={(value) => onChangeField('color', value)} value={draft.color} />
      <Field label="Type" onChangeText={(value) => onChangeField('itemType', value)} value={draft.itemType} />
      <Field
        label="Size/Length"
        onChangeText={(value) => onChangeField('size', value)}
        value={draft.size}
      />
      <Field label="SKU" onChangeText={(value) => onChangeField('sku', value)} value={draft.sku} />
      <Field
        keyboardType="decimal-pad"
        label="Quantity"
        onChangeText={(value) => onChangeField('quantity', value)}
        value={draft.quantity}
      />
      <Field label="Unit" onChangeText={(value) => onChangeField('unit', value)} value={draft.unit} />
      <Field
        label="Notes"
        multiline
        onChangeText={(value) => onChangeField('notes', value)}
        value={draft.notes}
      />

      <View style={styles.fieldGroup}>
        <AppText color="primaryText" variant="body">
          Stocked At
        </AppText>
        {vendorErrorMessage ? (
          <View style={styles.vendorErrorContainer}>
            <AppText color="primaryAction" variant="caption">
              {vendorErrorMessage}
            </AppText>
            {onRetryVendors ? (
              <AppButton
                label="Retry vendors"
                onPress={onRetryVendors}
                style={styles.retryVendorsButton}
              />
            ) : null}
          </View>
        ) : null}
        <View style={styles.vendorContainer}>
          {vendorOptions.map((vendor, index) => {
            const isSelected = draft.vendorIds.includes(vendor.id);
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                key={vendor.id}
                onPress={() => onToggleVendor(vendor.id)}
                style={({ pressed }) => [
                  styles.vendorChip,
                  {
                    backgroundColor: isSelected
                      ? VENDOR_CHIP_COLORS[index % VENDOR_CHIP_COLORS.length]
                      : theme.colors.mutedSurface,
                  },
                  pressed && styles.pressed,
                ]}>
                <AppText style={styles.vendorChipText} variant="caption">
                  {isSelected ? `× ${vendor.name}` : vendor.name}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.fieldGroup}>
        <AppText color="primaryText" variant="body">
          Thumbnail Image
        </AppText>
        <AppText style={styles.helpText} variant="bodySmall">
          Select 1 Primary Image
        </AppText>
        <ImageSlot
          imageUri={imageDraft.thumbnail?.uri ?? null}
          isSubmitting={isSubmitting}
          onPickImage={() => onPickImage(0)}
          onRemoveImage={() => onRemoveImage(0)}
        />
      </View>

      <View style={styles.fieldGroup}>
        <AppText color="primaryText" variant="body">
          Additional Images
        </AppText>
        <AppText style={styles.helpText} variant="bodySmall">
          Select up to 2 additional images
        </AppText>
        <ImageSlot
          imageUri={imageDraft.additionalImageOne?.uri ?? null}
          isSubmitting={isSubmitting}
          onPickImage={() => onPickImage(1)}
          onRemoveImage={() => onRemoveImage(1)}
        />
        <ImageSlot
          imageUri={imageDraft.additionalImageTwo?.uri ?? null}
          isSubmitting={isSubmitting}
          onPickImage={() => onPickImage(2)}
          onRemoveImage={() => onRemoveImage(2)}
        />
      </View>

      <AppButton
        label={submitLabel}
        loading={isSubmitting}
        onPress={onSubmit}
        style={styles.submitButton}
        textColor="textOnDark"
      />
    </View>
  );
}

function ImageSlot({
  imageUri,
  isSubmitting,
  onPickImage,
  onRemoveImage,
}: {
  imageUri: string | null;
  isSubmitting: boolean;
  onPickImage: () => void;
  onRemoveImage: () => void;
}) {
  return (
    <View style={styles.imageSlot}>
      <Pressable
        accessibilityRole="button"
        disabled={isSubmitting}
        onPress={onPickImage}
        style={({ pressed }) => [styles.imageInput, pressed && styles.pressed]}>
        {imageUri ? (
          <Image
            accessibilityLabel="Selected inventory image preview"
            accessibilityRole="image"
            resizeMode="cover"
            source={{ uri: imageUri }}
            style={styles.imagePreview}
          />
        ) : null}
        <AppText color="primaryText" variant="body">
          {imageUri ? 'Replace Image' : 'Upload Image'}
        </AppText>
      </Pressable>
      {imageUri ? (
        <AppButton
          label="Remove Image"
          onPress={onRemoveImage}
          style={styles.removeImageButton}
        />
      ) : null}
    </View>
  );
}

function Field({
  label,
  value,
  onChangeText,
  keyboardType,
  multiline = false,
  isRequired = false,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'default' | 'decimal-pad';
  multiline?: boolean;
  isRequired?: boolean;
}) {
  return (
    <View style={styles.fieldGroup}>
      <AppText color="primaryText" variant="body">
        {label} {isRequired ? <AppText variant="caption">(required)</AppText> : null}
      </AppText>
      <View style={[styles.inputContainer, multiline && styles.multilineContainer]}>
        <TextInput
          accessibilityLabel={label}
          keyboardType={keyboardType}
          multiline={multiline}
          onChangeText={onChangeText}
          placeholder={`${label}...`}
          placeholderTextColor="#9BA5B7"
          style={[styles.input, multiline && styles.multilineInput]}
          textAlignVertical={multiline ? 'top' : 'center'}
          value={value}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  formCard: {
    ...theme.shadows.neutral,
    backgroundColor: theme.colors.surface,
    borderColor: '#D9D9D9',
    borderRadius: theme.radii.medium,
    borderWidth: 1,
    gap: theme.spacing[4],
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[4],
  },
  fieldGroup: {
    gap: theme.spacing[2],
  },
  inputContainer: {
    ...theme.shadows.neutral,
    backgroundColor: theme.colors.surface,
    borderColor: '#D9D9D9',
    borderRadius: theme.radii.small,
    borderWidth: 1,
    minHeight: 40,
    paddingHorizontal: theme.spacing[3],
    paddingVertical: theme.spacing[2],
  },
  multilineContainer: {
    minHeight: 104,
  },
  input: {
    color: theme.colors.primaryText,
    fontFamily: manropeFontFamilies.regular,
    fontSize: theme.typography.body.fontSize,
    minHeight: 24,
    padding: 0,
  },
  multilineInput: {
    minHeight: 80,
  },
  vendorContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing[1],
  },
  vendorErrorContainer: {
    gap: theme.spacing[2],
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
  helpText: {
    color: '#66777C',
  },
  imageInput: {
    ...theme.shadows.neutral,
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderColor: '#D9D9D9',
    borderRadius: theme.radii.small,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 98,
    overflow: 'hidden',
  },
  imageSlot: {
    gap: theme.spacing[2],
  },
  imagePreview: {
    borderRadius: theme.radii.small,
    height: 96,
    width: '100%',
  },
  removeImageButton: {
    alignSelf: 'flex-start',
    minHeight: 36,
  },
  submitButton: {
    backgroundColor: theme.colors.navigation,
    borderColor: theme.colors.navigation,
    minHeight: 40,
  },
  retryVendorsButton: {
    alignSelf: 'flex-start',
    minHeight: 36,
  },
  pressed: {
    opacity: 0.72,
  },
});
