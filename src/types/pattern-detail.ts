import type { DifficultyLevel, PatternPreview } from '@/types/pattern-preview';
import type { DetailAction } from '@/types/detail-action';
import type { PublicationStatus } from '@/types/publication-status';
import type { Review } from '@/types/review';

export type PatternDetailStatus = 'not-started' | 'in-progress' | 'completed';

export type PatternDetail = {
  patternId: string;
  title: string;
  creator?: string;
  type: string;
  difficulty: DifficultyLevel;
  description: string;
  reviews: readonly Review[];
  aggregateRating: number;
  reviewCount: number;
  media: PatternPreview['thumbnail'] | number;
  status: PatternDetailStatus;
  isSaved: boolean;
  isOwnedByCurrentUser: boolean;
  publicationStatus?: PublicationStatus;
  percentProgress?: number;
  canRemix?: boolean;
  remixedFromPatternId?: string;
};

export type PatternActionResolution =
  | {
      supported: true;
      actions: readonly DetailAction[];
    }
  | {
      supported: false;
      reason: string;
    };
