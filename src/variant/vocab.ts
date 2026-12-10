import type { CategoryId } from '@/scene-core/content/catalog';

// Words this variant (cafe) uses for the shared content. Names are working
// titles until the owner settles the tone. `place` is the label over the whole
// site (header, signs, menu cover), not a name for the cafe.
export interface Vocab {
  place: string;
  sections: { about: string; experience: string; skills: string; projects: string; contact: string };
  /** What one project is called. */
  project: { singular: string; plural: string };
  /** Verb for opening a project ("Open", "Order", "Rent"). */
  openProject: string;
  /** Names for the project groupings. */
  categories: Record<CategoryId, string>;
  /** One line under the project list heading. */
  projectsIntro: string;
}

export const vocab: Vocab = {
  place: 'Portfolio',
  sections: {
    about: 'About',
    experience: 'Experience',
    skills: 'Skills',
    projects: 'Projects',
    contact: 'Contact',
  },
  project: { singular: 'Project', plural: 'Projects' },
  openProject: 'View',
  categories: {
    client: 'Client work',
    platforms: 'Platforms',
    experiments: 'Experiments',
  },
  projectsIntro: 'Selected work, grouped by kind. Tap a project to open it.',
};
