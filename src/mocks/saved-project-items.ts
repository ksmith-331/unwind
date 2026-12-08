import type { ProjectItem } from '@/types/project-item';
import { getContentMedia } from '@/mocks/content-media';

// Development-only examples; these are not fetched or persisted.
export const savedProjectItems = [
  {
    id: 'pattern-patchwork',
    kind: 'pattern',
    status: 'not-started',
    isSaved: true,
    title: 'Patchwork',
    thumbnail: getContentMedia('pattern', 'pattern-patchwork'),
  },
  {
    id: 'pattern-killer-whale',
    kind: 'pattern',
    status: 'not-started',
    isSaved: true,
    title: 'Killer Whale',
    thumbnail: getContentMedia('pattern', 'pattern-killer-whale'),
  },
] satisfies readonly ProjectItem[];
