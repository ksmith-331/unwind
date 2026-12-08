import type { ContentMediaSource } from '@/types/content-media';

export type ProjectItem = {
  id: string;
  kind: 'pattern' | 'tutorial';
  title: string;
  thumbnail: ContentMediaSource;
  status: 'not-started' | 'in-progress' | 'completed';
  isSaved: boolean;
  progress?: number;
};
