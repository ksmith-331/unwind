import { create } from 'zustand';

import { patternDetails } from '@/mocks/pattern-details';
import { tutorialDetails } from '@/mocks/tutorial-details';
import type { ContentProgressStatus } from '@/utils/content-detail-actions';

export type MockContentKind = 'pattern' | 'tutorial';

export type MockContentState = {
  status: ContentProgressStatus;
  isSaved: boolean;
  percentProgress?: number;
};

type MockContentStateStore = {
  contentStates: Readonly<Record<string, MockContentState>>;
  setSaved: (kind: MockContentKind, id: string, isSaved: boolean) => void;
  setProgress: (
    kind: MockContentKind,
    id: string,
    status: ContentProgressStatus,
  ) => void;
};

export function getMockContentKey(kind: MockContentKind, id: string) {
  return `${kind}:${id}`;
}

function createInitialContentStates() {
  return [
    ...Object.values(patternDetails).map((detail) => ({
      kind: 'pattern' as const,
      id: detail.patternId,
      status: detail.status,
      isSaved: detail.isSaved,
      percentProgress: detail.percentProgress,
    })),
    ...Object.values(tutorialDetails).map((detail) => ({
      kind: 'tutorial' as const,
      id: detail.tutorialId,
      status: detail.status,
      isSaved: detail.isSaved,
      percentProgress: detail.percentProgress,
    })),
  ].reduce<Record<string, MockContentState>>((states, detail) => {
    states[getMockContentKey(detail.kind, detail.id)] = {
      status: detail.status,
      isSaved: detail.isSaved,
      ...(detail.percentProgress === undefined
        ? {}
        : { percentProgress: detail.percentProgress }),
    };
    return states;
  }, {});
}

export const useMockContentState = create<MockContentStateStore>((set) => ({
  contentStates: createInitialContentStates(),
  setSaved: (kind, id, isSaved) => {
    const key = getMockContentKey(kind, id);
    set((state) => {
      const current = state.contentStates[key];
      if (!current) {
        throw new Error(`Missing mock state for ${kind} ${id}.`);
      }

      return {
        contentStates: {
          ...state.contentStates,
          [key]: { ...current, isSaved },
        },
      };
    });
  },
  setProgress: (kind, id, status) => {
    const key = getMockContentKey(kind, id);
    set((state) => {
      const current = state.contentStates[key];
      if (!current) {
        throw new Error(`Missing mock state for ${kind} ${id}.`);
      }

      const percentProgress =
        status === 'completed' ? 100 : status === 'in-progress' ? 0 : undefined;
      return {
        contentStates: {
          ...state.contentStates,
          [key]: {
            ...current,
            status,
            ...(percentProgress === undefined
              ? { percentProgress: undefined }
              : { percentProgress }),
          },
        },
      };
    });
  },
}));
