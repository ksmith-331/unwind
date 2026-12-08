import { patternDetails } from '@/mocks/pattern-details';
import { projectItems } from '@/mocks/project-items';
import { savedProjectItems } from '@/mocks/saved-project-items';
import { useMockContentState, getMockContentKey } from '@/mocks/content-state';
import { tutorialDetails } from '@/mocks/tutorial-details';
import type { ProjectItem } from '@/types/project-item';

type ContentStateMap = ReturnType<
  typeof useMockContentState.getState
>['contentStates'];

const patternProjectItems: readonly ProjectItem[] = Object.values(
  patternDetails,
).map((detail) => ({
  id: detail.patternId,
  kind: 'pattern',
  title: detail.title,
  thumbnail: detail.media,
  status: detail.status,
  isSaved: detail.isSaved,
  ...(detail.percentProgress === undefined
    ? {}
    : { progress: detail.percentProgress }),
}));

const tutorialProjectItems: readonly ProjectItem[] = Object.values(
  tutorialDetails,
).map((detail) => ({
  id: detail.tutorialId,
  kind: 'tutorial',
  title: detail.title,
  thumbnail: detail.media,
  status: detail.status,
  isSaved: detail.isSaved,
  ...(detail.percentProgress === undefined
    ? {}
    : { progress: detail.percentProgress }),
}));

const detailProjectItems = [...patternProjectItems, ...tutorialProjectItems];
const detailIds = new Set(detailProjectItems.map((item) => item.id));

function withCurrentState(item: ProjectItem, states: ContentStateMap) {
  const state = states[getMockContentKey(item.kind, item.id)];
  return state
    ? {
        ...item,
        ...state,
        ...(state.percentProgress === undefined
          ? { progress: undefined }
          : { progress: state.percentProgress }),
      }
    : item;
}

export function getInProgressProjectItems(
  states: ContentStateMap,
): ProjectItem[] {
  const detailItems = detailProjectItems
    .map((item) => withCurrentState(item, states))
    .filter((item) => item.status === 'in-progress');
  const additionalItems = projectItems.filter((item) => !detailIds.has(item.id));
  return [...detailItems, ...additionalItems];
}

export function getSavedProjectItems(states: ContentStateMap): ProjectItem[] {
  const detailItems = detailProjectItems
    .map((item) => withCurrentState(item, states))
    .filter((item) => item.isSaved);
  const additionalItems = savedProjectItems.filter(
    (item) => !detailIds.has(item.id),
  );
  return [...detailItems, ...additionalItems];
}
