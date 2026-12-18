import { getContentMedia } from '@/mocks/content-media';
import { supabase } from '@/lib/supabase';
import type { Enums, Tables } from '@/types/database.types';
import type { ProjectItem } from '@/types/project-item';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

type ProjectStatus = Enums<'project_status'>;
type PatternRow = Pick<
  Tables<'patterns'>,
  'id' | 'name' | 'difficulty' | 'preview_media_path'
>;
type TutorialRow = Pick<
  Tables<'tutorials'>,
  'id' | 'name' | 'difficulty' | 'preview_media_path'
>;
type UserPatternRow = Pick<
  Tables<'user_patterns'>,
  'status' | 'percent_progress' | 'saved_at'
> & {
  pattern: PatternRow | null;
};
type UserTutorialRow = Pick<
  Tables<'user_tutorials'>,
  'status' | 'percent_progress' | 'saved_at'
> & {
  tutorial: TutorialRow | null;
};

const READABLE_DIFFICULTIES = new Set([1, 2, 3]);

export async function fetchInProgressProjectItems(
  userId: string,
): Promise<ProjectItem[]> {
  await requireAuthenticatedUser(userId);

  const [patternRows, tutorialRows] = await Promise.all([
    fetchInProgressPatterns(userId),
    fetchInProgressTutorials(userId),
  ]);

  return [
    ...patternRows.map(mapInProgressPatternItem),
    ...tutorialRows.map(mapInProgressTutorialItem),
  ];
}

export async function fetchSavedProjectItems(
  userId: string,
): Promise<ProjectItem[]> {
  await requireAuthenticatedUser(userId);

  const [patternRows, tutorialRows] = await Promise.all([
    fetchSavedPatterns(userId),
    fetchSavedTutorials(userId),
  ]);

  return [
    ...patternRows.map(mapSavedPatternItem),
    ...tutorialRows.map(mapSavedTutorialItem),
  ];
}

async function fetchInProgressPatterns(userId: string): Promise<UserPatternRow[]> {
  const { data, error } = await supabase
    .from('user_patterns')
    .select(
      'status, percent_progress, saved_at, pattern:patterns!inner(id, name, difficulty, preview_media_path)',
    )
    .eq('user_id', userId)
    .eq('status', 'IN_PROGRESS')
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load in-progress patterns: ${error.message}`);
  }

  return data as UserPatternRow[];
}

async function fetchInProgressTutorials(
  userId: string,
): Promise<UserTutorialRow[]> {
  const { data, error } = await supabase
    .from('user_tutorials')
    .select(
      'status, percent_progress, saved_at, tutorial:tutorials!inner(id, name, difficulty, preview_media_path)',
    )
    .eq('user_id', userId)
    .eq('status', 'IN_PROGRESS')
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load in-progress tutorials: ${error.message}`);
  }

  return data as UserTutorialRow[];
}

async function fetchSavedPatterns(userId: string): Promise<UserPatternRow[]> {
  const { data, error } = await supabase
    .from('user_patterns')
    .select(
      'status, percent_progress, saved_at, pattern:patterns!inner(id, name, difficulty, preview_media_path)',
    )
    .eq('user_id', userId)
    .not('saved_at', 'is', null)
    .order('saved_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load saved patterns: ${error.message}`);
  }

  return data as UserPatternRow[];
}

async function fetchSavedTutorials(userId: string): Promise<UserTutorialRow[]> {
  const { data, error } = await supabase
    .from('user_tutorials')
    .select(
      'status, percent_progress, saved_at, tutorial:tutorials!inner(id, name, difficulty, preview_media_path)',
    )
    .eq('user_id', userId)
    .not('saved_at', 'is', null)
    .order('saved_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load saved tutorials: ${error.message}`);
  }

  return data as UserTutorialRow[];
}

function mapInProgressPatternItem(row: UserPatternRow): ProjectItem {
  const pattern = row.pattern;
  assertProjectRow(pattern, 'pattern');
  normalizeDifficulty(pattern.difficulty);

  return {
    id: pattern.id,
    kind: 'pattern',
    title: pattern.name,
    thumbnail: getContentMedia('pattern', pattern.id),
    status: mapProjectStatus(row.status),
    isSaved: row.saved_at !== null,
    progress: normalizeProgress(row.status, row.percent_progress),
  };
}

function mapInProgressTutorialItem(row: UserTutorialRow): ProjectItem {
  const tutorial = row.tutorial;
  assertProjectRow(tutorial, 'tutorial');
  normalizeDifficulty(tutorial.difficulty);

  return {
    id: tutorial.id,
    kind: 'tutorial',
    title: tutorial.name,
    thumbnail: getContentMedia('tutorial', tutorial.id),
    status: mapProjectStatus(row.status),
    isSaved: row.saved_at !== null,
    progress: normalizeProgress(row.status, row.percent_progress),
  };
}

function mapSavedPatternItem(row: UserPatternRow): ProjectItem {
  const pattern = row.pattern;
  assertProjectRow(pattern, 'pattern');
  normalizeDifficulty(pattern.difficulty);

  return {
    id: pattern.id,
    kind: 'pattern',
    title: pattern.name,
    thumbnail: getContentMedia('pattern', pattern.id),
    status: mapProjectStatus(row.status),
    isSaved: true,
    progress: normalizeProgress(row.status, row.percent_progress),
  };
}

function mapSavedTutorialItem(row: UserTutorialRow): ProjectItem {
  const tutorial = row.tutorial;
  assertProjectRow(tutorial, 'tutorial');
  normalizeDifficulty(tutorial.difficulty);

  return {
    id: tutorial.id,
    kind: 'tutorial',
    title: tutorial.name,
    thumbnail: getContentMedia('tutorial', tutorial.id),
    status: mapProjectStatus(row.status),
    isSaved: true,
    progress: normalizeProgress(row.status, row.percent_progress),
  };
}

function mapProjectStatus(status: ProjectStatus): ProjectItem['status'] {
  switch (status) {
    case 'NOT_STARTED':
      return 'not-started';
    case 'IN_PROGRESS':
      return 'in-progress';
    case 'COMPLETED':
      return 'completed';
  }
}

function normalizeProgress(
  status: ProjectStatus,
  percentProgress: number,
): number | undefined {
  if (status !== 'IN_PROGRESS') {
    return undefined;
  }

  if (!Number.isFinite(percentProgress)) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round(percentProgress)));
}

function normalizeDifficulty(difficulty: number | null): number | null {
  if (difficulty === null) {
    return null;
  }

  return READABLE_DIFFICULTIES.has(difficulty) ? difficulty : null;
}

function assertProjectRow<T>(
  row: T | null,
  kind: 'pattern' | 'tutorial',
): asserts row is T {
  if (!row) {
    throw new Error(`Missing readable ${kind} row for user content state.`);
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
