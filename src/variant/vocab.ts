// Words a variant uses for the shared content. The default vocabulary is plain;
// each variant branch replaces these strings (cafe: dish/menu, video store: tape/aisle).
export interface Vocab {
  place: string;
  sections: { about: string; experience: string; skills: string; projects: string; contact: string };
  /** What one project is called. */
  project: { singular: string; plural: string };
  /** Verb for opening a project ("Open", "Order", "Rent"). */
  openProject: string;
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
  openProject: 'View project',
};
