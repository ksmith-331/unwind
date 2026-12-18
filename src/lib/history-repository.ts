import { getContentMedia } from '@/mocks/content-media';
import { supabase } from '@/lib/supabase';
import type { Enums, Tables } from '@/types/database.types';
import type { DifficultyLevel } from '@/types/pattern-preview';
import type { HistoryItemPreview } from '@/types/history-item-preview';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

type HistoryStatus = Enums<'history_status'>;

type HistoryRow = Pick<
  Tables<'history_items'>,
  'id' | 'status' | 'pattern_id' | 'tutorial_id'
> & {
  pattern: Pick<Tables<'patterns'>, 'id' | 'name' | 'difficulty' | 'archived_at'> | null;
  tutorial: Pick<
    Tables<'tutorials'>,
    'id' | 'name' | 'difficulty' | 'archived_at'
  > | null;
};

const READABLE_DIFFICULTIES = new Set<number>([1, 2, 3]);

export async function fetchHistoryPreviews(userId: string): Promise<HistoryItemPreview[]> {
  await requireAuthenticatedUser(userId);

  const { data: rows, error } = await supabase
    .from('history_items')
    .select(
      'id, status, pattern_id, tutorial_id, pattern:patterns(id, name, difficulty, archived_at), tutorial:tutorials(id, name, difficulty, archived_at)',
    )
    .eq('user_id', userId)
    .order('started_at', { ascending: false })
    .order('id', { ascending: false });

  if (error) {
    throw new Error(`Failed to load history: ${error.message}`);
  }

  return (rows as HistoryRow[])
    .map(mapHistoryPreview)
    .filter((preview): preview is HistoryItemPreview => preview !== null);
}

function mapHistoryPreview(row: HistoryRow): HistoryItemPreview | null {
  if (row.pattern_id && row.pattern && row.pattern.archived_at === null) {
    return {
      historyId: row.id,
      contentId: row.pattern.id,
      kind: 'pattern',
      title: row.pattern.name,
      difficulty: normalizeDifficulty(row.pattern.difficulty),
      isComplete: row.status === 'COMPLETED',
      thumbnail: getContentMedia('pattern', row.pattern.id),
    };
  }

  if (row.tutorial_id && row.tutorial && row.tutorial.archived_at === null) {
    return {
      historyId: row.id,
      contentId: row.tutorial.id,
      kind: 'tutorial',
      title: row.tutorial.name,
      difficulty: normalizeDifficulty(row.tutorial.difficulty),
      isComplete: row.status === 'COMPLETED',
      thumbnail: getContentMedia('tutorial', row.tutorial.id),
    };
  }

  return null;
}

function normalizeDifficulty(difficulty: number | null): DifficultyLevel {
  return READABLE_DIFFICULTIES.has(difficulty ?? -1)
    ? (difficulty as DifficultyLevel)
    : 1;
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
