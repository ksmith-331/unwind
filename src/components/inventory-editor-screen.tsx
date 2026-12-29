import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppBackHeader } from '@/components/app-back-header';
import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { ConfirmationAlert } from '@/components/confirmation-alert';
import { InventoryEditorForm } from '@/components/inventory-editor-form';
import { NoticeAlert } from '@/components/notice-alert';
import {
  buildInventoryUpsertInput,
  createEmptyInventoryDraft,
  createInventoryDraftFromItem,
  hasUnsavedInventoryChanges,
  type InventoryDraft,
} from '@/lib/inventory-editor';
import { invalidateInventoryCaches } from '@/lib/inventory-cache';
import {
  applyInventoryMediaMutations,
  createInventoryItem,
  deleteInventoryItem,
  updateInventoryItem,
} from '@/lib/inventory-repository';
import {
  inventoryDetailQueryOptions,
  inventoryVendorsQueryOptions,
} from '@/lib/inventory-queries';
import {
  buildInventoryMediaMutations,
  createEmptyInventoryImageDraft,
  createInventoryImageDraftFromItem,
  hasUnsavedInventoryImageChanges,
  setInventoryImageForSlot,
  type InventoryImageDraft,
  type InventoryImageSlot,
} from '@/lib/inventory-image-editor';
import { REVIEW_IMAGE_CROP_ASPECT } from '@/lib/review-editor';
import { validateInventoryImageUploadInput } from '@/lib/inventory-image-storage';
import { useAuth } from '@/providers/auth-provider';
import { theme } from '@/theme';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

const EXIT_WITHOUT_SAVING_DESCRIPTION =
  'Are you sure you’d like to stop editing? All unsaved changes will be lost.';
const INVALID_ITEM_NAME_DESCRIPTION =
  'Please create a unique name for your inventory item before saving.';

type InventoryEditorScreenProps = {
  mode: 'create' | 'edit';
  inventoryItemId?: string;
  duplicateFromId?: string;
};

export function InventoryEditorScreen({
  mode,
  inventoryItemId = '',
  duplicateFromId = '',
}: InventoryEditorScreenProps) {
  const queryClient = useQueryClient();
  const { isAuthenticated, isDevelopmentBypass, isInitializing, user } = useAuth();
  const userId = user?.id ?? '';
  const isQueryEnabled =
    !isInitializing &&
    isAuthenticated &&
    !isDevelopmentBypass &&
    userId.length > 0;
  const sourceInventoryItemId = mode === 'edit' ? inventoryItemId : duplicateFromId;
  const isSourceQueryEnabled = isQueryEnabled && sourceInventoryItemId.length > 0;
  const {
    data: sourceItem,
    isPending: sourceQueryPending,
    isError: isSourceError,
    error: sourceError,
  } = useQuery({
    ...inventoryDetailQueryOptions(userId, sourceInventoryItemId),
    enabled: isSourceQueryEnabled,
  });
  const isLoadingSource = isSourceQueryEnabled && sourceQueryPending;
  const {
    data: vendorOptions = [],
    isPending: vendorQueryPending,
    isError: isVendorError,
    error: vendorError,
    refetch: refetchVendors,
  } = useQuery({
    ...inventoryVendorsQueryOptions(userId),
    enabled: isQueryEnabled,
  });
  const isLoadingVendors = isQueryEnabled && vendorQueryPending;
  const [draft, setDraft] = useState<InventoryDraft>(() => createEmptyInventoryDraft());
  const [initialDraft, setInitialDraft] = useState<InventoryDraft>(() => createEmptyInventoryDraft());
  const [imageDraft, setImageDraft] = useState<InventoryImageDraft>(() =>
    createEmptyInventoryImageDraft(),
  );
  const [initialImageDraft, setInitialImageDraft] = useState<InventoryImageDraft>(() =>
    createEmptyInventoryImageDraft(),
  );
  const [showExitWithoutSavingAlert, setShowExitWithoutSavingAlert] = useState(false);
  const [notice, setNotice] = useState<{ title: string; description: string } | null>(null);

  useEffect(() => {
    if (!sourceItem) {
      return;
    }

    const nextDraft = createInventoryDraftFromItem(sourceItem);
    if (mode === 'create' && !duplicateFromId) {
      return;
    }
    const nextImageDraft = createInventoryImageDraftFromItem(
      sourceItem,
      mode === 'edit' ? 'edit' : 'duplicate',
    );

    setDraft(nextDraft);
    setInitialDraft(nextDraft);
    setImageDraft(nextImageDraft);
    setInitialImageDraft(nextImageDraft);
  }, [duplicateFromId, mode, sourceItem]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const upsertInput = buildInventoryUpsertInput(userId, draft);
      if (upsertInput === 'invalid-name') {
        setNotice({
          title: 'Invalid Item Name',
          description: INVALID_ITEM_NAME_DESCRIPTION,
        });
        return;
      }

      if (upsertInput === 'invalid-quantity') {
        setNotice({
          title: 'Quantity',
          description: 'Quantity must be a nonnegative number.',
        });
        return;
      }

      const result =
        mode === 'edit'
          ? await updateInventoryItem(inventoryItemId, upsertInput)
          : await createInventoryItem(upsertInput);

      if (!result.success) {
        if (result.reason === 'duplicate-name') {
          setNotice({
            title: 'Invalid Item Name',
            description: INVALID_ITEM_NAME_DESCRIPTION,
          });
          return;
        }

        setNotice({
          title: mode === 'edit' ? 'Edit Inventory Item' : 'Create Inventory Item',
          description: 'Inventory item is unavailable or not owned by this account.',
        });
        return;
      }

      const mediaMutations = buildInventoryMediaMutations({
        currentDraft: imageDraft,
        existingItemMedia: mode === 'edit' ? (sourceItem?.media ?? []) : [],
      });
      if (mediaMutations.length > 0) {
        const mediaResult = await applyInventoryMediaMutations({
          userId,
          inventoryItemId: result.inventoryItemId,
          mutations: mediaMutations,
        });
        if (!mediaResult.success) {
          if (mode === 'create') {
            try {
              await deleteInventoryItem(userId, result.inventoryItemId);
            } catch {
              setNotice({
                title: 'Create Inventory Item',
                description:
                  `${mediaResult.message} The new item could not be fully rolled back. Please review your inventory before retrying.`,
              });
              return;
            }
          }

          setNotice({
            title: mode === 'edit' ? 'Edit Inventory Item' : 'Create Inventory Item',
            description: mediaResult.message,
          });
          return;
        }

        if (mediaResult.warning) {
          setNotice({
            title: mode === 'edit' ? 'Edit Inventory Item' : 'Create Inventory Item',
            description: mediaResult.warning,
          });
        }
      }

      await invalidateInventoryCaches(
        queryClient,
        userId,
        mode === 'edit' ? inventoryItemId : result.inventoryItemId,
      );

      router.dismissTo('/profile/library/inventory');
      router.push({
        pathname: '/inventory/[inventoryItemId]',
        params: {
          inventoryItemId: result.inventoryItemId,
        },
      });
    },
  });
  const isSaving = saveMutation.isPending;

  const title =
    mode === 'edit'
      ? 'Edit Inventory Item'
      : duplicateFromId.length > 0
        ? 'Create Inventory Item'
        : 'Create Inventory Item';
  const submitLabel = mode === 'edit' ? 'Update Inventory Item' : 'Create Inventory Item';
  const hasUnsavedChanges = useMemo(
    () =>
      hasUnsavedInventoryChanges(initialDraft, draft) ||
      hasUnsavedInventoryImageChanges(initialImageDraft, imageDraft),
    [draft, imageDraft, initialDraft, initialImageDraft],
  );

  const handlePickImage = useCallback(
    async (slot: InventoryImageSlot) => {
      const noticeTitle = mode === 'edit' ? 'Edit Inventory Item' : 'Create Inventory Item';
      let pickerResult: {
        canceled: boolean;
        assets: {
          type?: string | null;
          uri: string;
          fileSize?: number;
          mimeType?: string | null;
        }[] | null;
      };

      try {
        const imagePicker = await import('expo-image-picker');
        pickerResult = await imagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: slot === 0 ? [1, 1] : [...REVIEW_IMAGE_CROP_ASPECT],
          quality: 0.72,
        });
      } catch {
        setNotice({
          title: noticeTitle,
          description:
            'Inventory image selection is unavailable in this Android build. Rebuild and reinstall the development build, then try again.',
        });
        return;
      }

      if (pickerResult.canceled) {
        return;
      }

      const asset = pickerResult.assets?.[0];
      if (!asset || asset.type !== 'image') {
        setNotice({
          title: noticeTitle,
          description: 'Please choose an image file for your inventory item.',
        });
        return;
      }

      const file = {
        uri: asset.uri,
        mimeType: asset.mimeType?.toLowerCase() ?? null,
        fileSize: asset.fileSize ?? null,
      };
      const validationResult = validateInventoryImageUploadInput(file);
      if (validationResult === 'file-too-large') {
        setNotice({
          title: noticeTitle,
          description: 'Please choose an image smaller than 5 MB.',
        });
        return;
      }
      if (validationResult === 'invalid-type') {
        setNotice({
          title: noticeTitle,
          description: 'Please choose a JPEG, PNG, or WebP image file.',
        });
        return;
      }

      setImageDraft((current) =>
        setInventoryImageForSlot(current, slot, {
          kind: 'local',
          uri: file.uri,
          file,
        }),
      );
    },
    [mode],
  );

  const handleRemoveImage = useCallback((slot: InventoryImageSlot) => {
    setImageDraft((current) => setInventoryImageForSlot(current, slot, null));
  }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!hasUnsavedChanges) {
        return false;
      }
      setShowExitWithoutSavingAlert(true);
      return true;
    });

    return () => subscription.remove();
  }, [hasUnsavedChanges]);

  const handleBack = useCallback(() => {
    if (!hasUnsavedChanges) {
      router.back();
      return;
    }

    setShowExitWithoutSavingAlert(true);
  }, [hasUnsavedChanges]);

  const loadingMessage = mode === 'edit' ? 'Loading inventory item…' : 'Loading inventory form…';
  const sourceLoadError = isSourceError
    ? getUserFacingErrorMessage(sourceError, 'Unable to load inventory item.')
    : null;
  const vendorLoadError = isVendorError
    ? getUserFacingErrorMessage(vendorError, 'Unable to load vendors.')
    : null;
  const isMissingSourceItem =
    mode === 'edit' &&
    sourceInventoryItemId.length > 0 &&
    !isLoadingSource &&
    !isSourceError &&
    !sourceItem;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
      <AppBackHeader title={title} onBack={handleBack} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {!isQueryEnabled ? (
          <View style={styles.fallback}>
            <AppText style={styles.centeredText} variant="body">
              Sign in with a real account to edit inventory.
            </AppText>
          </View>
        ) : isLoadingSource || isLoadingVendors ? (
          <View style={styles.fallback}>
            <AppText style={styles.centeredText} variant="body">
              {loadingMessage}
            </AppText>
          </View>
        ) : sourceLoadError || isMissingSourceItem ? (
          <View style={styles.fallback}>
            <AppText style={styles.centeredText} variant="body">
              {sourceLoadError ?? 'Inventory item is unavailable or not owned by this account.'}
            </AppText>
            <AppButton
              label="Back to Inventory"
              onPress={() => router.dismissTo('/profile/library/inventory')}
            />
          </View>
        ) : (
          <InventoryEditorForm
            draft={draft}
            imageDraft={imageDraft}
            isSubmitting={isSaving}
            onChangeField={(field, value) =>
              setDraft((current) => ({ ...current, [field]: value }))
            }
            onPickImage={handlePickImage}
            onRemoveImage={handleRemoveImage}
            onSubmit={() => {
              if (!isSaving) {
                void saveMutation.mutateAsync();
              }
            }}
            onRetryVendors={() => {
              void refetchVendors();
            }}
            onToggleVendor={(vendorId) => {
              setDraft((current) => ({
                ...current,
                vendorIds: current.vendorIds.includes(vendorId)
                  ? current.vendorIds.filter((currentVendorId) => currentVendorId !== vendorId)
                  : [...current.vendorIds, vendorId],
              }));
            }}
            submitLabel={submitLabel}
            vendorErrorMessage={vendorLoadError}
            vendorOptions={vendorOptions}
          />
        )}
      </ScrollView>

      <ConfirmationAlert
        actions={[
          { id: 'exit-no', label: 'No', onPress: () => setShowExitWithoutSavingAlert(false) },
          {
            id: 'exit-yes',
            label: 'Yes',
            onPress: () => {
              setShowExitWithoutSavingAlert(false);
              router.back();
            },
          },
        ]}
        description={EXIT_WITHOUT_SAVING_DESCRIPTION}
        onDismiss={() => setShowExitWithoutSavingAlert(false)}
        title="Exit Without Saving"
        visible={showExitWithoutSavingAlert}
      />

      <NoticeAlert
        description={notice?.description ?? ''}
        onAcknowledge={() => setNotice(null)}
        onDismiss={() => setNotice(null)}
        title={notice?.title ?? ''}
        visible={notice !== null}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: theme.colors.appBackground,
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingBottom: theme.spacing[7],
    paddingHorizontal: theme.spacing[5],
    paddingTop: theme.spacing[3],
  },
  fallback: {
    alignItems: 'center',
    gap: theme.spacing[3],
    justifyContent: 'center',
    minHeight: 220,
  },
  centeredText: {
    textAlign: 'center',
  },
});
