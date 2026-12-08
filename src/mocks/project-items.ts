import type { ProjectItem } from '@/types/project-item';
import { getContentMedia } from '@/mocks/content-media';

// Development-only examples; these are not fetched or persisted.
export const projectItems = [
  {
    id: 'tutorial-double-diamond',
    kind: 'tutorial',
    status: 'in-progress',
    isSaved: false,
    title: 'Double Diamond',
    progress: 91,
    thumbnail: getContentMedia('tutorial', 'tutorial-double-diamond'),
  },
  {
    id: 'pattern-meadow-mosaic',
    kind: 'pattern',
    status: 'in-progress',
    isSaved: false,
    title: 'Meadow Mosaic',
    progress: 27,
    thumbnail: getContentMedia('pattern', 'pattern-meadow-mosaic'),
  },
  {
    id: 'tutorial-woodland-friends',
    kind: 'tutorial',
    status: 'in-progress',
    isSaved: false,
    title: 'Woodland Friends',
    progress: 4,
    thumbnail: getContentMedia('tutorial', 'tutorial-woodland-friends'),
  },
  {
    id: 'pattern-twisted-cord',
    kind: 'pattern',
    status: 'in-progress',
    isSaved: false,
    title: 'Twisted Cord',
    progress: 85,
    thumbnail: getContentMedia('pattern', 'pattern-twisted-cord'),
  },
  {
    id: 'tutorial-sunrise-chain',
    kind: 'tutorial',
    status: 'in-progress',
    isSaved: false,
    title: 'Sunrise Chain',
    progress: 53,
    thumbnail: getContentMedia('tutorial', 'tutorial-sunrise-chain'),
  },
] satisfies readonly ProjectItem[];
