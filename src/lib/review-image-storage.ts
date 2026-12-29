import { supabase } from '@/lib/supabase';

export type ReviewImageUploadInput = {
  uri: string;
  mimeType: string | null;
  fileSize: number | null;
};

const REVIEW_IMAGE_STORAGE_BUCKET = 'review-images';
const REVIEW_IMAGE_MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const SUPPORTED_REVIEW_IMAGE_MIME_TYPES = {
  'image/jpeg': 'image/jpeg',
  'image/png': 'image/png',
  'image/webp': 'image/webp',
} as const;

type SupportedReviewImageMimeType = keyof typeof SUPPORTED_REVIEW_IMAGE_MIME_TYPES;

export type ReviewImageValidationFailureReason = 'empty-uri' | 'invalid-type' | 'file-too-large';

export function getReviewImageStorageBucket() {
  return REVIEW_IMAGE_STORAGE_BUCKET;
}

export function getReviewImageMaxFileSizeBytes() {
  return REVIEW_IMAGE_MAX_FILE_SIZE_BYTES;
}

export function validateReviewImageUploadInput(
  file: ReviewImageUploadInput,
): ReviewImageValidationFailureReason | null {
  if (file.uri.trim().length === 0) {
    return 'empty-uri';
  }

  const resolvedMimeType = resolveReviewImageMimeType(file);
  if (!resolvedMimeType) {
    return 'invalid-type';
  }

  if (
    file.fileSize !== null &&
    file.fileSize > REVIEW_IMAGE_MAX_FILE_SIZE_BYTES
  ) {
    return 'file-too-large';
  }

  return null;
}

export function createReviewImageStoragePath(
  userId: string,
  reviewId: string,
  extension: string,
) {
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${extension}`;
  return `${userId}/${reviewId}/${fileName}`;
}

export async function uploadReviewImageFile(
  path: string,
  file: ReviewImageUploadInput,
) {
  const resolvedMimeType = resolveReviewImageMimeType(file);
  if (!resolvedMimeType) {
    return { success: false as const, reason: 'invalid-type' as const };
  }

  if (
    file.fileSize !== null &&
    file.fileSize > REVIEW_IMAGE_MAX_FILE_SIZE_BYTES
  ) {
    return { success: false as const, reason: 'file-too-large' as const };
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
      .from(REVIEW_IMAGE_STORAGE_BUCKET)
      .upload(path, binaryPayload, {
        contentType: resolvedMimeType,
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

export async function removeReviewImage(path: string) {
  if (path.trim().length === 0) {
    return { success: true as const };
  }

  try {
    const { error } = await supabase.storage
      .from(REVIEW_IMAGE_STORAGE_BUCKET)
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

export function resolveReviewImageMimeType(
  file: Pick<ReviewImageUploadInput, 'uri' | 'mimeType'>,
): SupportedReviewImageMimeType | null {
  const normalizedMimeType = file.mimeType?.trim().toLowerCase();
  if (normalizedMimeType) {
    if (normalizedMimeType in SUPPORTED_REVIEW_IMAGE_MIME_TYPES) {
      return normalizedMimeType as SupportedReviewImageMimeType;
    }
    return null;
  }

  const fileExtensionMatch = file.uri.match(/\.([a-z0-9]+)(?:$|\?)/i);
  const extension = fileExtensionMatch?.[1]?.toLowerCase();
  if (extension === 'jpg' || extension === 'jpeg') {
    return 'image/jpeg';
  }
  if (extension === 'png') {
    return 'image/png';
  }
  if (extension === 'webp') {
    return 'image/webp';
  }

  return null;
}

export function inferReviewImageExtension(
  mimeType: SupportedReviewImageMimeType,
  uri: string,
): string {
  if (mimeType === 'image/png') {
    return 'png';
  }
  if (mimeType === 'image/webp') {
    return 'webp';
  }

  const fileExtensionMatch = uri.match(/\.([a-z0-9]+)(?:$|\?)/i);
  if (fileExtensionMatch?.[1]) {
    const extension = fileExtensionMatch[1].toLowerCase();
    if (extension === 'jpg' || extension === 'jpeg') {
      return extension;
    }
  }

  return 'jpg';
}
