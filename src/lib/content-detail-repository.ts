import { getContentMedia } from '@/mocks/content-media';
import { supabase } from '@/lib/supabase';
import { resolveReviewImageForDisplay } from '@/lib/review-image-url';
import {
  normalizeAverageRating,
  normalizeDifficulty,
  normalizeReviewCount,
} from '@/lib/discover-repository';
import type { Enums, Tables } from '@/types/database.types';
import type { PatternDetail, PatternDetailStatus } from '@/types/pattern-detail';
import type { PublicationStatus } from '@/types/publication-status';
import type { Review } from '@/types/review';
import type { TutorialDetail, TutorialDetailStatus } from '@/types/tutorial-detail';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

type ProjectStatus = Enums<'project_status'>;
type ContentVisibility = Enums<'content_visibility'>;
type PatternRow = Pick<
  Tables<'patterns'>,
  | 'id'
  | 'name'
  | 'description'
  | 'difficulty'
  | 'preview_media_path'
  | 'publication_status'
  | 'visibility'
  | 'created_by'
  | 'author_abandoned_at'
  | 'remixed_from_pattern_id'
> & {
  projectType: Pick<Tables<'project_types'>, 'name'> | null;
  projectSubtype: Pick<Tables<'project_subtypes'>, 'name'> | null;
};
type TutorialRow = Pick<
  Tables<'tutorials'>,
  | 'id'
  | 'name'
  | 'description'
  | 'difficulty'
  | 'preview_media_path'
  | 'publication_status'
  | 'visibility'
  | 'created_by'
  | 'author_abandoned_at'
> & {
  projectType: Pick<Tables<'project_types'>, 'name'> | null;
  projectSubtype: Pick<Tables<'project_subtypes'>, 'name'> | null;
};
type PatternAuthorRow = Pick<
  Tables<'pattern_author_display'>,
  'pattern_id' | 'username' | 'is_anonymous'
>;
type TutorialAuthorRow = Pick<
  Tables<'tutorial_author_display'>,
  'tutorial_id' | 'username' | 'is_anonymous'
>;
type PatternReviewSummaryRow = Pick<
  Tables<'pattern_review_summaries'>,
  'pattern_id' | 'review_count' | 'average_rating'
>;
type TutorialReviewSummaryRow = Pick<
  Tables<'tutorial_review_summaries'>,
  'tutorial_id' | 'review_count' | 'average_rating'
>;
type UserPatternStateRow = Pick<
  Tables<'user_patterns'>,
  'status' | 'percent_progress' | 'saved_at'
>;
type UserTutorialStateRow = Pick<
  Tables<'user_tutorials'>,
  'status' | 'percent_progress' | 'saved_at'
>;
type ReviewRow = Pick<
  Tables<'reviews'>,
  'id' | 'user_id' | 'rating' | 'review_text' | 'created_at' | 'image_path'
>;
type PublicProfileRow = Pick<Tables<'public_profiles'>, 'id' | 'username'>;

export type PatternDetailContent = {
  detail: PatternDetail;
  projectType: string | null;
  projectSubtype: string | null;
  visibility: ContentVisibility;
  creatorIsAnonymous: boolean;
};

export type TutorialDetailContent = {
  detail: TutorialDetail;
  projectType: string | null;
  projectSubtype: string | null;
  visibility: ContentVisibility;
  creatorIsAnonymous: boolean;
};

export async function fetchPatternDetailContent(
  userId: string,
  patternId: string,
): Promise<PatternDetailContent | null> {
  await requireAuthenticatedUser(userId);

  const pattern = await fetchPublishedPatternById(patternId);
  if (!pattern) {
    return null;
  }

  const [authorDisplay, reviewSummary, userState] = await Promise.all([
    fetchPatternAuthorDisplayById(patternId),
    fetchPatternReviewSummaryById(patternId),
    fetchUserPatternState(userId, patternId),
  ]);
  if (!authorDisplay) {
    throw new Error('Missing discover pattern author display for readable content.');
  }
  if (!reviewSummary) {
    throw new Error('Missing discover pattern review summary for readable content.');
  }

  const reviews = await fetchPatternReviews(patternId, userId);

  const detailStatus = mapDetailStatus(userState?.status ?? 'NOT_STARTED');
  const percentProgress = normalizeDetailProgress(
    detailStatus,
    userState?.percent_progress ?? 0,
  );
  const publicationStatus = mapPublicationStatus(pattern.publication_status);
  const projectType = pattern.projectType?.name ?? null;
  const projectSubtype = pattern.projectSubtype?.name ?? null;
  const creatorDisplayName = authorDisplay.username ?? undefined;
  const creatorIsAnonymous = authorDisplay.is_anonymous ?? false;
  const isOwnedByCurrentUser =
    pattern.created_by === userId && pattern.author_abandoned_at === null;

  return {
    detail: {
      patternId: pattern.id,
      title: pattern.name,
      creator: creatorDisplayName,
      type: projectSubtype ?? projectType ?? 'Unknown project type',
      difficulty: normalizeDifficulty(pattern.difficulty),
      description: pattern.description ?? '',
      reviews,
      aggregateRating: normalizeAverageRating(reviewSummary.average_rating) ?? 0,
      reviewCount: normalizeReviewCount(reviewSummary.review_count),
      media: getContentMedia('pattern', pattern.id),
      status: detailStatus,
      percentProgress,
      isSaved: userState?.saved_at != null,
      isOwnedByCurrentUser,
      publicationStatus,
      remixedFromPatternId: pattern.remixed_from_pattern_id ?? undefined,
    },
    projectType,
    projectSubtype,
    visibility: pattern.visibility,
    creatorIsAnonymous,
  };
}

export async function fetchTutorialDetailContent(
  userId: string,
  tutorialId: string,
): Promise<TutorialDetailContent | null> {
  await requireAuthenticatedUser(userId);

  const tutorial = await fetchPublishedTutorialById(tutorialId);
  if (!tutorial) {
    return null;
  }

  const [authorDisplay, reviewSummary, userState] = await Promise.all([
    fetchTutorialAuthorDisplayById(tutorialId),
    fetchTutorialReviewSummaryById(tutorialId),
    fetchUserTutorialState(userId, tutorialId),
  ]);
  if (!authorDisplay) {
    throw new Error('Missing discover tutorial author display for readable content.');
  }
  if (!reviewSummary) {
    throw new Error('Missing discover tutorial review summary for readable content.');
  }

  const reviews = await fetchTutorialReviews(tutorialId, userId);

  const detailStatus = mapDetailStatus(userState?.status ?? 'NOT_STARTED');
  const percentProgress = normalizeDetailProgress(
    detailStatus,
    userState?.percent_progress ?? 0,
  );
  const publicationStatus = mapPublicationStatus(tutorial.publication_status);
  const projectType = tutorial.projectType?.name ?? null;
  const projectSubtype = tutorial.projectSubtype?.name ?? null;
  const creatorDisplayName = authorDisplay.username ?? undefined;
  const creatorIsAnonymous = authorDisplay.is_anonymous ?? false;
  const isOwnedByCurrentUser =
    tutorial.created_by === userId && tutorial.author_abandoned_at === null;

  return {
    detail: {
      tutorialId: tutorial.id,
      title: tutorial.name,
      creator: creatorDisplayName,
      difficulty: normalizeDifficulty(tutorial.difficulty),
      description: tutorial.description ?? '',
      aggregateRating: normalizeAverageRating(reviewSummary.average_rating) ?? 0,
      reviewCount: normalizeReviewCount(reviewSummary.review_count),
      reviews,
      media: getContentMedia('tutorial', tutorial.id),
      status: detailStatus,
      percentProgress,
      isSaved: userState?.saved_at != null,
      isOwnedByCurrentUser,
      publicationStatus,
    },
    projectType,
    projectSubtype,
    visibility: tutorial.visibility,
    creatorIsAnonymous,
  };
}

async function fetchPublishedPatternById(patternId: string) {
  const { data, error } = await supabase
    .from('patterns')
    .select(
      'id, name, description, difficulty, preview_media_path, publication_status, visibility, created_by, author_abandoned_at, remixed_from_pattern_id, projectType:project_types!inner(name), projectSubtype:project_subtypes(name)',
    )
    .eq('id', patternId)
    .eq('publication_status', 'PUBLISHED')
    .eq('visibility', 'PUBLIC')
    .is('archived_at', null)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load pattern detail: ${error.message}`);
  }

  return (data as PatternRow | null) ?? null;
}

async function fetchPublishedTutorialById(tutorialId: string) {
  const { data, error } = await supabase
    .from('tutorials')
    .select(
      'id, name, description, difficulty, preview_media_path, publication_status, visibility, created_by, author_abandoned_at, projectType:project_types!inner(name), projectSubtype:project_subtypes(name)',
    )
    .eq('id', tutorialId)
    .eq('publication_status', 'PUBLISHED')
    .eq('visibility', 'PUBLIC')
    .is('archived_at', null)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load tutorial detail: ${error.message}`);
  }

  return (data as TutorialRow | null) ?? null;
}

async function fetchPatternAuthorDisplayById(patternId: string) {
  const { data, error } = await supabase
    .from('pattern_author_display')
    .select('pattern_id, username, is_anonymous')
    .eq('pattern_id', patternId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load pattern author display: ${error.message}`);
  }

  return (data as PatternAuthorRow | null) ?? null;
}

async function fetchTutorialAuthorDisplayById(tutorialId: string) {
  const { data, error } = await supabase
    .from('tutorial_author_display')
    .select('tutorial_id, username, is_anonymous')
    .eq('tutorial_id', tutorialId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load tutorial author display: ${error.message}`);
  }

  return (data as TutorialAuthorRow | null) ?? null;
}

async function fetchPatternReviewSummaryById(patternId: string) {
  const { data, error } = await supabase
    .from('pattern_review_summaries')
    .select('pattern_id, review_count, average_rating')
    .eq('pattern_id', patternId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load pattern review summary: ${error.message}`);
  }

  return (data as PatternReviewSummaryRow | null) ?? null;
}

async function fetchTutorialReviewSummaryById(tutorialId: string) {
  const { data, error } = await supabase
    .from('tutorial_review_summaries')
    .select('tutorial_id, review_count, average_rating')
    .eq('tutorial_id', tutorialId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load tutorial review summary: ${error.message}`);
  }

  return (data as TutorialReviewSummaryRow | null) ?? null;
}

async function fetchUserPatternState(userId: string, patternId: string) {
  const { data, error } = await supabase
    .from('user_patterns')
    .select('status, percent_progress, saved_at')
    .eq('user_id', userId)
    .eq('pattern_id', patternId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load user pattern state: ${error.message}`);
  }

  return (data as UserPatternStateRow | null) ?? null;
}

async function fetchUserTutorialState(userId: string, tutorialId: string) {
  const { data, error } = await supabase
    .from('user_tutorials')
    .select('status, percent_progress, saved_at')
    .eq('user_id', userId)
    .eq('tutorial_id', tutorialId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load user tutorial state: ${error.message}`);
  }

  return (data as UserTutorialStateRow | null) ?? null;
}

async function fetchPatternReviews(patternId: string, userId: string) {
  const { data, error } = await supabase
    .from('reviews')
    .select('id, user_id, rating, review_text, created_at, image_path')
    .eq('pattern_id', patternId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load pattern reviews: ${error.message}`);
  }

  return mapReviews((data as ReviewRow[]) ?? [], userId);
}

async function fetchTutorialReviews(tutorialId: string, userId: string) {
  const { data, error } = await supabase
    .from('reviews')
    .select('id, user_id, rating, review_text, created_at, image_path')
    .eq('tutorial_id', tutorialId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load tutorial reviews: ${error.message}`);
  }

  return mapReviews((data as ReviewRow[]) ?? [], userId);
}

async function fetchPublicProfilesByIds(userIds: readonly string[]) {
  if (userIds.length === 0) {
    return new Map<string, string>();
  }

  const { data, error } = await supabase
    .from('public_profiles')
    .select('id, username')
    .in('id', [...userIds]);

  if (error) {
    throw new Error(`Failed to load review author profiles: ${error.message}`);
  }

  return ((data as PublicProfileRow[]) ?? []).reduce((lookup, row) => {
    if (row.id) {
      lookup.set(row.id, row.username ?? 'Anonymous User');
    }
    return lookup;
  }, new Map<string, string>());
}

async function mapReviews(reviewRows: readonly ReviewRow[], userId: string): Promise<Review[]> {
  const uniqueAuthorIds = Array.from(
    new Set(reviewRows.map((row) => row.user_id)),
  );
  const usernamesById = await fetchPublicProfilesByIds(uniqueAuthorIds);

  return Promise.all(reviewRows.map(async (row) => {
    const text = row.review_text?.trim() ?? '';
    const image = await resolveReviewImageForDisplay(row.image_path);
    return {
      reviewId: row.id,
      userId: row.user_id,
      username: usernamesById.get(row.user_id) ?? 'Anonymous User',
      rating: Number(row.rating),
      text: text.length > 0 ? text : undefined,
      imagePath: row.image_path ?? null,
      image,
      date: formatReviewDate(row.created_at),
      isOwnedByCurrentUser: row.user_id === userId,
    } satisfies Review;
  }));
}

function formatReviewDate(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return 'Unknown date';
  }

  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function mapDetailStatus(
  status: ProjectStatus,
): PatternDetailStatus | TutorialDetailStatus {
  switch (status) {
    case 'NOT_STARTED':
      return 'not-started';
    case 'IN_PROGRESS':
      return 'in-progress';
    case 'COMPLETED':
      return 'completed';
  }
}

function normalizeDetailProgress(
  status: PatternDetailStatus | TutorialDetailStatus,
  percentProgress: number,
) {
  if (!Number.isFinite(percentProgress)) {
    return status === 'completed' ? 100 : 0;
  }

  const clampedProgress = Math.max(0, Math.min(100, Math.round(percentProgress)));
  if (status === 'completed') {
    return Math.max(100, clampedProgress);
  }

  if (status === 'not-started') {
    return 0;
  }

  return clampedProgress;
}

function mapPublicationStatus(
  publicationStatus: Enums<'publication_status'>,
): PublicationStatus {
  switch (publicationStatus) {
    case 'PUBLISHED':
      return 'published';
    case 'DRAFT':
      return 'draft';
  }
}

async function requireAuthenticatedUser(expectedUserId: string) {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw new Error(
      getUserFacingErrorMessage(
        error,
        'Unable to verify your session. Please try again.',
      ),
    );
  }

  if (!user || user.id !== expectedUserId) {
    throw new Error('Authenticated user does not match the requested user scope.');
  }
}
