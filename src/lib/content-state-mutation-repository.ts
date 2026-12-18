import { supabase } from '@/lib/supabase';
import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

export type ContentKind = 'pattern' | 'tutorial';
export type ContentStateMutationAction =
  | 'save'
  | 'remove-saved'
  | 'start'
  | 'restart'
  | 'remove-from-progress'
  | 'complete';

type ContentStateMutationVariables = {
  userId: string;
  contentId: string;
  kind: ContentKind;
  action: ContentStateMutationAction;
};

export async function mutateContentState({
  userId,
  contentId,
  kind,
  action,
}: ContentStateMutationVariables) {
  await requireAuthenticatedUser(userId);

  const isPattern = kind === 'pattern';

  switch (action) {
    case 'save':
      if (isPattern) {
        await runPatternRpc('save_pattern', contentId);
      } else {
        await runTutorialRpc('save_tutorial', contentId);
      }
      return;
    case 'remove-saved':
      if (isPattern) {
        await runPatternRpc('remove_pattern_from_saved', contentId);
      } else {
        await runTutorialRpc('remove_tutorial_from_saved', contentId);
      }
      return;
    case 'start':
      if (isPattern) {
        await runPatternRpc('start_pattern', contentId);
      } else {
        await runTutorialRpc('start_tutorial', contentId);
      }
      return;
    case 'restart':
      if (isPattern) {
        await runPatternRpc('restart_pattern', contentId);
      } else {
        await runTutorialRpc('restart_tutorial', contentId);
      }
      return;
    case 'remove-from-progress':
      if (isPattern) {
        await runPatternRpc('remove_pattern_from_progress', contentId);
      } else {
        await runTutorialRpc('remove_tutorial_from_progress', contentId);
      }
      return;
    case 'complete':
      if (isPattern) {
        await runPatternRpc('complete_pattern', contentId);
      } else {
        await runTutorialRpc('complete_tutorial', contentId);
      }
      return;
  }
}

async function runPatternRpc(
  rpcName:
    | 'save_pattern'
    | 'remove_pattern_from_saved'
    | 'start_pattern'
    | 'restart_pattern'
    | 'remove_pattern_from_progress'
    | 'complete_pattern',
  patternId: string,
) {
  const { error } = await supabase.rpc(rpcName, { pattern_id: patternId });
  if (error) {
    throw new Error(`Failed to ${rpcName.replace(/_/g, ' ')}: ${error.message}`);
  }
}

async function runTutorialRpc(
  rpcName:
    | 'save_tutorial'
    | 'remove_tutorial_from_saved'
    | 'start_tutorial'
    | 'restart_tutorial'
    | 'remove_tutorial_from_progress'
    | 'complete_tutorial',
  tutorialId: string,
) {
  const { error } = await supabase.rpc(rpcName, { tutorial_id: tutorialId });
  if (error) {
    throw new Error(`Failed to ${rpcName.replace(/_/g, ' ')}: ${error.message}`);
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
