import type { CategoryId } from '@/scene-core/content/catalog';

// Words this variant (cafe) uses for the shared content. Names are working
// titles until the owner settles the cafe's name and tone.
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
  categories: {
    client: "Chef's specials",
    platforms: 'Mains',
    experiments: 'Small plates',
  },
  projectsIntro: 'Everything that has come out of the kitchen, grouped the way a menu would. Tap a dish to order it.',
};
