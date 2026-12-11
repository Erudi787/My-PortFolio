import { catalog, type CategoryId } from '@/scene-core/content/catalog';
import type { AisleId } from './store-data';

// Store content shared by the 3D shop and the flat (2D) one. Kept free of
// three.js so the 2D store's bundle does not pull it in.

/** Each genre's colour: its shelf sign, its tapes' labels and its chips. */
export const GENRE_COLOR: Record<CategoryId, string> = { client: '#d1a447', platforms: '#b5615a', experiments: '#5f8f88' };

/** Tapes in one aisle, in shelf order. */
export function aisleProjects(id: AisleId) {
  return catalog.projects.filter((p) => p.category === id);
}

/** A tape with no screenshot shows its title's initials instead (up to three). */
export const initialsOf = (title: string) =>
  title
    .split(/[\s-]+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 3)
    .toUpperCase();
