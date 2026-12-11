import { PICKS, type SectionId } from '../store3d/store-data';

// Every tape has its own address (/about, /projects/<slug>, ...): the 2D
// store plays what the address names on the TV.

/** Which tape an address plays: /about, /projects, /projects/<slug>, ... */
export function servedAt(pathname: string): { section: SectionId | null; project: string | null } {
  const [first, second] = pathname.split('/').filter(Boolean);
  const section = PICKS.find((p) => p.id === first)?.id ?? null;
  return { section, project: section === 'projects' && second ? decodeURIComponent(second) : null };
}

export const hrefOf = (id: SectionId) => `/${id}`;
export const projectHref = (slug: string) => `/projects/${encodeURIComponent(slug)}`;
