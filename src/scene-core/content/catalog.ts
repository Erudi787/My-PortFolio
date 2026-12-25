// Neutral view of the portfolio content. Variants map these items to their own
// words (dish/tape, menu/aisle) via src/variant/vocab.ts; they never fork the data.
import { projectsData, type Project } from '../../../lib/data';
import { experiences, type Experience } from '../../../lib/experience';
import { profile, skillGroups } from '../../../lib/profile';

export type CatalogKind = 'project' | 'experience' | 'skill-group';

// Neutral groupings for the project list. Variants name them (cafe: mains,
// specials, small plates; video store: genres) in src/variant/vocab.ts.
export type CategoryId = 'platforms' | 'client' | 'experiments';

const CATEGORY_BY_SLUG: Record<string, CategoryId> = {
  'rmmd-podcast': 'client',
  'hardtruth-preorder': 'client',
  'silent-failure-monitor': 'client',
  'ai-pollo-mood-playlist': 'experiments',
  schemaflow: 'experiments',
  'kotoba-japanese-learning': 'experiments',
  pixtag: 'experiments',
};

/** Title without its " — subtitle" tail, for cards and menu lines. */
export function shortTitle(title: string): string {
  for (const sep of [' — ', ' – ', ' - ']) {
    const idx = title.indexOf(sep);
    if (idx > 0) return title.slice(0, idx);
  }
  return title;
}

export const CATEGORY_ORDER: CategoryId[] = ['client', 'platforms', 'experiments'];

export interface CatalogItem {
  id: string;
  kind: CatalogKind;
  title: string;
  /** One-line secondary text (company, group description, ...). */
  subtitle?: string;
  blurb: string;
  tags: string[];
  /** Display year or period, when there is one. */
  when?: string;
  /** Thumbnail path under /public, when the item has one. */
  image?: string;
  /** Project grouping; only set on projects. */
  category?: CategoryId;
  /** Route for the full page. Experience and skill groups have none. */
  href?: string;
}

// Newest first. Same-year ties: higher id = added later = more recent.
// Same rule as the home highlights and /projects.
export function sortProjects(list: Project[]): Project[] {
  return [...list].sort((a, b) => {
    const ay = a.year ? parseInt(a.year, 10) : 0;
    const by = b.year ? parseInt(b.year, 10) : 0;
    return by - ay || parseInt(b.id, 10) - parseInt(a.id, 10);
  });
}

function projectItem(p: Project): CatalogItem {
  return {
    id: p.slug,
    kind: 'project',
    title: p.title,
    subtitle: p.myRole,
    blurb: p.shortDescription,
    tags: p.tags,
    when: p.year,
    image: p.imageUrl,
    category: CATEGORY_BY_SLUG[p.slug] ?? 'platforms',
    href: `/projects/${p.slug}`,
  };
}

function experienceItem(e: Experience): CatalogItem {
  return {
    id: `experience-${e.id}`,
    kind: 'experience',
    title: e.title,
    subtitle: `${e.company} · ${e.location}`,
    blurb: e.description[0] ?? '',
    tags: e.tags,
    when: e.period,
  };
}

export const catalog = {
  about: { name: profile.name, headline: profile.headline, location: profile.location, bio: profile.bio },
  capabilities: profile.capabilities,
  projects: sortProjects(projectsData).map(projectItem),
  experience: experiences.map(experienceItem),
  skills: skillGroups.map<CatalogItem>((g) => ({
    id: `skills-${g.id}`,
    kind: 'skill-group',
    title: g.title,
    blurb: g.description,
    tags: g.skills,
  })),
};

/** Full experience entry (all bullets), for views that show more than the blurb. */
export function experienceDetail(id: string): Experience | undefined {
  return experiences.find((e) => `experience-${e.id}` === id);
}
