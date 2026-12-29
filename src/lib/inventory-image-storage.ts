import { supabase } from '@/lib/supabase';
import {
  inferReviewImageExtension,
  resolveReviewImageMimeType,
  validateReviewImageUploadInput,
  type ReviewImageUploadInput,
} from '@/lib/review-image-storage';

export type InventoryImageUploadInput = ReviewImageUploadInput;

const INVENTORY_IMAGE_STORAGE_BUCKET = 'inventory-images';

export function getInventoryImageStorageBucket() {
  return INVENTORY_IMAGE_STORAGE_BUCKET;
}

export function validateInventoryImageUploadInput(file: InventoryImageUploadInput) {
  return validateReviewImageUploadInput(file);
}

export function createInventoryImageStoragePath(
  userId: string,
  inventoryItemId: string,
  extension: string,
) {
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${extension}`;
  return `${userId}/${inventoryItemId}/${fileName}`;
}

export function inferInventoryImageExtension(
  file: Pick<InventoryImageUploadInput, 'mimeType' | 'uri'>,
) {
  const mimeType = resolveReviewImageMimeType(file);
  if (!mimeType) {
    return null;
  }

  return inferReviewImageExtension(mimeType, file.uri);
}

export async function uploadInventoryImageFile(
  path: string,
  file: InventoryImageUploadInput,
) {
  const mimeType = resolveReviewImageMimeType(file);
  if (!mimeType) {
    return { success: false as const, reason: 'invalid-type' as const };
  }

  try {
    const response = await fetch(file.uri);
    if (!response.ok) {
      return { success: false as const, reason: 'read-local-file' as const };
    }

    const fileBuffer = await response.arrayBuffer();
    if (fileBuffer.byteLength === 0) {
      return { success: false as const, reason: 'read-local-file' as const };
    }

    const binaryPayload = new Uint8Array(fileBuffer);
    const { error } = await supabase.storage
      .from(INVENTORY_IMAGE_STORAGE_BUCKET)
      .upload(path, binaryPayload, {
        contentType: mimeType,
        upsert: false,
      });

    if (error) {
      return {
        success: false as const,
        reason: 'storage-upload' as const,
        message: error.message,
      };
    }

    return { success: true as const };
  } catch (error) {
    return {
      success: false as const,
      reason: 'upload-exception' as const,
      message: error instanceof Error ? error.message : 'Unknown upload exception.',
    };
  }
}

export async function copyInventoryImageFile(sourcePath: string, nextPath: string) {
  try {
    const { error: copyError } = await supabase.storage
      .from(INVENTORY_IMAGE_STORAGE_BUCKET)
      .copy(sourcePath, nextPath);
    if (copyError) {
      return {
        success: false as const,
        reason: 'copy-download-failed' as const,
        message: copyError.message,
      };
    }

    return { success: true as const };
  } catch (error) {
    return {
      success: false as const,
      reason: 'upload-exception' as const,
      message: error instanceof Error ? error.message : 'Unknown upload exception.',
    };
  }
}

export async function removeInventoryImage(path: string) {
  if (path.trim().length === 0) {
    return { success: true as const };
  }

  try {
    const { error } = await supabase.storage
      .from(INVENTORY_IMAGE_STORAGE_BUCKET)
      .remove([path]);
    if (error) {
      return {
        success: false as const,
        message: error.message,
      };
    }

    return { success: true as const };
  } catch {
    return {
      success: false as const,
      message: 'Unexpected storage cleanup failure.',
    };
  }
}

export async function resolveInventoryImageSignedUrl(path: string | null) {
  if (!path) {
    return null;
  }

  const { data, error } = await supabase.storage
    .from(INVENTORY_IMAGE_STORAGE_BUCKET)
    .createSignedUrl(path, 60 * 60);
  if (error || !data?.signedUrl) {
    return null;
  }

  return data.signedUrl;
}
