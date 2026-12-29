import { getContentMedia } from '@/mocks/content-media';
import { supabase } from '@/lib/supabase';
import type { Enums, Tables } from '@/types/database.types';
import type { DifficultyLevel, PatternPreview } from '@/types/pattern-preview';
import type { ContinueTutorialPreview, TutorialPreview } from '@/types/tutorial-preview';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

type DiscoverKind = 'pattern' | 'tutorial';

type AuthorDisplay = {
  username: string | null;
  is_anonymous: boolean | null;
};

type ReviewSummary = {
  review_count: number | null;
  average_rating: number | null;
};

type PatternRow = Pick<
  Tables<'patterns'>,
  | 'id'
  | 'name'
  | 'description'
  | 'difficulty'
  | 'preview_media_path'
> & {
  projectType: Pick<Tables<'project_types'>, 'name'> | null;
  projectSubtype: Pick<Tables<'project_subtypes'>, 'name'> | null;
};

type PersonalPatternRow = Pick<
  Tables<'patterns'>,
  'id' | 'name' | 'difficulty' | 'preview_media_path'
>;

type TutorialRow = Pick<
  Tables<'tutorials'>,
  | 'id'
  | 'name'
  | 'description'
  | 'difficulty'
  | 'preview_media_path'
> & {
  projectType: Pick<Tables<'project_types'>, 'name'> | null;
  projectSubtype: Pick<Tables<'project_subtypes'>, 'name'> | null;
};

type PersonalTutorialRow = Pick<
  Tables<'tutorials'>,
  'id' | 'name' | 'difficulty' | 'preview_media_path'
>;

type UserTutorialRow = Pick<
  Tables<'user_tutorials'>,
  'status' | 'percent_progress'
> & {
  tutorial: PersonalTutorialRow | null;
};

type PatternAuthorDisplayRow = Pick<
  Tables<'pattern_author_display'>,
  'pattern_id' | 'username' | 'is_anonymous'
>;
type TutorialAuthorDisplayRow = Pick<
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

const READABLE_DIFFICULTIES = new Set<number>([1, 2, 3]);

export type DiscoverPatternContent = {
  preview: PatternPreview;
  description: string;
  projectType: string | null;
  projectSubtype: string | null;
  previewMediaPath: string | null;
  creatorDisplayName: string | null;
  creatorIsAnonymous: boolean;
  reviewCount: number;
  averageRating: number | null;
};

export type DiscoverTutorialContent = {
  preview: TutorialPreview;
  description: string;
  projectType: string | null;
  projectSubtype: string | null;
  previewMediaPath: string | null;
  creatorDisplayName: string | null;
  creatorIsAnonymous: boolean;
  reviewCount: number;
  averageRating: number | null;
};

type ProjectStatus = Enums<'project_status'>;

export async function fetchPublishedPatternContent(
  userId: string,
): Promise<DiscoverPatternContent[]> {
  await requireAuthenticatedUser(userId);

  const { data: patternRows, error: patternError } = await supabase
    .from('patterns')
    .select(
      'id, name, description, difficulty, preview_media_path, projectType:project_types!inner(name), projectSubtype:project_subtypes(name)',
    )
    .eq('publication_status', 'PUBLISHED')
    .eq('visibility', 'PUBLIC')
    .is('archived_at', null)
    .order('updated_at', { ascending: false });

  if (patternError) {
    throw new Error(`Failed to load discover patterns: ${patternError.message}`);
  }

  const contentRows = patternRows as PatternRow[];
  const patternIds = contentRows.map((row) => row.id);
  const [authorsById, reviewsById] = await Promise.all([
    fetchPatternAuthorDisplay(patternIds),
    fetchPatternReviewSummaries(patternIds),
  ]);

  return contentRows.map((row) =>
    mapDiscoverContent('pattern', row, authorsById.get(row.id), reviewsById.get(row.id)),
  );
}

export async function fetchPublishedTutorialContent(
  userId: string,
): Promise<DiscoverTutorialContent[]> {
  await requireAuthenticatedUser(userId);

  const { data: tutorialRows, error: tutorialError } = await supabase
    .from('tutorials')
    .select(
      'id, name, description, difficulty, preview_media_path, projectType:project_types!inner(name), projectSubtype:project_subtypes(name)',
    )
    .eq('publication_status', 'PUBLISHED')
    .eq('visibility', 'PUBLIC')
    .is('archived_at', null)
    .order('updated_at', { ascending: false });

  if (tutorialError) {
    throw new Error(`Failed to load discover tutorials: ${tutorialError.message}`);
  }

  const contentRows = tutorialRows as TutorialRow[];
  const tutorialIds = contentRows.map((row) => row.id);
  const [authorsById, reviewsById] = await Promise.all([
    fetchTutorialAuthorDisplay(tutorialIds),
    fetchTutorialReviewSummaries(tutorialIds),
  ]);

  return contentRows.map((row) =>
    mapDiscoverContent('tutorial', row, authorsById.get(row.id), reviewsById.get(row.id)),
  );
}

export async function fetchPublishedPatternPreviews(
  userId: string,
): Promise<PatternPreview[]> {
  const content = await fetchPublishedPatternContent(userId);
  return content.map((item) => item.preview);
}

export async function fetchPublishedTutorialPreviews(
  userId: string,
): Promise<TutorialPreview[]> {
  const content = await fetchPublishedTutorialContent(userId);
  return content.map((item) => item.preview);
}

export async function fetchMyPatternPreviews(
  userId: string,
): Promise<PatternPreview[]> {
  await requireAuthenticatedUser(userId);

  const { data: patternRows, error } = await supabase
    .from('patterns')
    .select('id, name, difficulty, preview_media_path')
    .eq('created_by', userId)
    .is('archived_at', null)
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load your patterns: ${error.message}`);
  }

  return (patternRows as PersonalPatternRow[]).map((row) => mapPatternPreview(row));
}

export async function fetchMyTutorialPreviews(
  userId: string,
): Promise<TutorialPreview[]> {
  await requireAuthenticatedUser(userId);

  const { data: tutorialRows, error } = await supabase
    .from('tutorials')
    .select('id, name, difficulty, preview_media_path')
    .eq('created_by', userId)
    .is('archived_at', null)
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load your tutorials: ${error.message}`);
  }

  return (tutorialRows as PersonalTutorialRow[]).map((row) =>
    mapTutorialPreview(row),
  );
}

export async function fetchContinueTutorialPreviews(
  userId: string,
): Promise<ContinueTutorialPreview[]> {
  await requireAuthenticatedUser(userId);

  const { data: userTutorialRows, error } = await supabase
    .from('user_tutorials')
    .select(
      'status, percent_progress, tutorial:tutorials!inner(id, name, difficulty, preview_media_path)',
    )
    .eq('user_id', userId)
    .eq('status', 'IN_PROGRESS')
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load tutorials in progress: ${error.message}`);
  }

  return (userTutorialRows as UserTutorialRow[]).map((row) => {
    assertTutorialRow(row.tutorial);
    return {
      ...mapTutorialPreview(row.tutorial),
      progress: normalizeProgress(row.status, row.percent_progress),
    };
  });
}

function mapDiscoverContent(
  kind: 'pattern',
  row: PatternRow,
  authorDisplay: AuthorDisplay | undefined,
  reviewSummary: ReviewSummary | undefined,
): DiscoverPatternContent;
function mapDiscoverContent(
  kind: 'tutorial',
  row: TutorialRow,
  authorDisplay: AuthorDisplay | undefined,
  reviewSummary: ReviewSummary | undefined,
): DiscoverTutorialContent;
function mapDiscoverContent(
  kind: DiscoverKind,
  row: PatternRow | TutorialRow,
  authorDisplay: AuthorDisplay | undefined,
  reviewSummary: ReviewSummary | undefined,
) {
  return {
    preview: {
      id: row.id,
      title: row.name,
      difficulty: normalizeDifficulty(row.difficulty),
      thumbnail: getContentMedia(kind, row.id),
    },
    description: row.description ?? '',
    projectType: row.projectType?.name ?? null,
    projectSubtype: row.projectSubtype?.name ?? null,
    previewMediaPath: row.preview_media_path,
    creatorDisplayName: authorDisplay?.username ?? null,
    creatorIsAnonymous: authorDisplay?.is_anonymous ?? false,
    reviewCount: normalizeReviewCount(reviewSummary?.review_count),
    averageRating: normalizeAverageRating(reviewSummary?.average_rating),
  };
}

function mapPatternPreview(
  row: Pick<PersonalPatternRow, 'id' | 'name' | 'difficulty'>,
) {
  return {
    id: row.id,
    title: row.name,
    difficulty: normalizeDifficulty(row.difficulty),
    thumbnail: getContentMedia('pattern', row.id),
  } satisfies PatternPreview;
}

function mapTutorialPreview(
  row: Pick<PersonalTutorialRow, 'id' | 'name' | 'difficulty'>,
) {
  return {
    id: row.id,
    title: row.name,
    difficulty: normalizeDifficulty(row.difficulty),
    thumbnail: getContentMedia('tutorial', row.id),
  } satisfies TutorialPreview;
}

function normalizeProgress(status: ProjectStatus, percentProgress: number): number {
  if (status !== 'IN_PROGRESS' || !Number.isFinite(percentProgress)) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round(percentProgress)));
}

function assertTutorialRow(
  tutorial: PersonalTutorialRow | null,
): asserts tutorial is PersonalTutorialRow {
  if (!tutorial) {
    throw new Error('Missing readable tutorial row for user tutorial state.');
  }
}

async function fetchPatternAuthorDisplay(patternIds: readonly string[]) {
  if (patternIds.length === 0) {
    return new Map<string, AuthorDisplay>();
  }

  const { data, error } = await supabase
    .from('pattern_author_display')
    .select('pattern_id, username, is_anonymous')
    .in('pattern_id', [...patternIds]);

  if (error) {
    throw new Error(`Failed to load discover pattern author display: ${error.message}`);
  }

  return createLookupMap(
    data as PatternAuthorDisplayRow[],
    (row) => row.pattern_id,
    (row) => ({
      username: row.username,
      is_anonymous: row.is_anonymous,
    }),
  );
}

async function fetchTutorialAuthorDisplay(tutorialIds: readonly string[]) {
  if (tutorialIds.length === 0) {
    return new Map<string, AuthorDisplay>();
  }

  const { data, error } = await supabase
    .from('tutorial_author_display')
    .select('tutorial_id, username, is_anonymous')
    .in('tutorial_id', [...tutorialIds]);

  if (error) {
    throw new Error(`Failed to load discover tutorial author display: ${error.message}`);
  }

  return createLookupMap(
    data as TutorialAuthorDisplayRow[],
    (row) => row.tutorial_id,
    (row) => ({
      username: row.username,
      is_anonymous: row.is_anonymous,
    }),
  );
}

async function fetchPatternReviewSummaries(patternIds: readonly string[]) {
  if (patternIds.length === 0) {
    return new Map<string, ReviewSummary>();
  }

  const { data, error } = await supabase
    .from('pattern_review_summaries')
    .select('pattern_id, review_count, average_rating')
    .in('pattern_id', [...patternIds]);

  if (error) {
    throw new Error(`Failed to load discover pattern review summaries: ${error.message}`);
  }

  return createLookupMap(
    data as PatternReviewSummaryRow[],
    (row) => row.pattern_id,
    (row) => ({
      review_count: row.review_count,
      average_rating: row.average_rating,
    }),
  );
}

async function fetchTutorialReviewSummaries(tutorialIds: readonly string[]) {
  if (tutorialIds.length === 0) {
    return new Map<string, ReviewSummary>();
  }

  const { data, error } = await supabase
    .from('tutorial_review_summaries')
    .select('tutorial_id, review_count, average_rating')
    .in('tutorial_id', [...tutorialIds]);

  if (error) {
    throw new Error(`Failed to load discover tutorial review summaries: ${error.message}`);
  }

  return createLookupMap(
    data as TutorialReviewSummaryRow[],
    (row) => row.tutorial_id,
    (row) => ({
      review_count: row.review_count,
      average_rating: row.average_rating,
    }),
  );
}

function createLookupMap<T, TValue>(
  rows: readonly T[],
  getId: (row: T) => string | null | undefined,
  mapValue: (row: T) => TValue,
) {
  return rows.reduce((lookup, row) => {
    const id = getId(row);
    if (!id) {
      return lookup;
    }
    lookup.set(id, mapValue(row));
    return lookup;
  }, new Map<string, TValue>());
}

export function normalizeDifficulty(difficulty: number | null): DifficultyLevel {
  return READABLE_DIFFICULTIES.has(difficulty ?? -1)
    ? (difficulty as DifficultyLevel)
    : 1;
}

export function normalizeReviewCount(reviewCount: number | null | undefined): number {
  if (typeof reviewCount !== 'number' || !Number.isFinite(reviewCount)) {
    return 0;
  }

  return Math.max(0, Math.round(reviewCount));
}

export function normalizeAverageRating(
  averageRating: number | null | undefined,
): number | null {
  if (typeof averageRating !== 'number' || !Number.isFinite(averageRating)) {
    return null;
  }

  return Math.max(0, Math.min(5, averageRating));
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
