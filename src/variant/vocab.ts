// Words this variant (cafe) uses for the shared content. Names are working
// titles until the owner settles the cafe's name and tone.
export interface Vocab {
  place: string;
  sections: { about: string; experience: string; skills: string; projects: string; contact: string };
  /** What one project is called. */
  project: { singular: string; plural: string };
  /** Verb for opening a project ("Open", "Order", "Rent"). */
  openProject: string;
}

export const vocab: Vocab = {
  place: 'Window Seat Cafe',
  sections: {
    about: 'House story',
    experience: 'Specials',
    skills: 'Pantry',
    projects: 'Menu',
    contact: 'Reservations',
  },
  project: { singular: 'Dish', plural: 'Dishes' },
  openProject: 'Order',
};
