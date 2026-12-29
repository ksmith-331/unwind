import { getReviewImageStorageBucket } from '@/lib/review-image-storage';
import { supabase } from '@/lib/supabase';

export async function resolveReviewImageForDisplay(imagePath: string | null) {
  if (!imagePath) {
    return undefined;
  }

  const { data, error } = await supabase.storage
    .from(getReviewImageStorageBucket())
    .createSignedUrl(imagePath, 60 * 60);

  if (error || !data?.signedUrl) {
    return {
      kind: 'fallback' as const,
      accessibilityLabel: 'Review image unavailable',
    };
  }

  return {
    kind: 'uri' as const,
    accessibilityLabel: 'Review image',
    uri: data.signedUrl,
  };
}
