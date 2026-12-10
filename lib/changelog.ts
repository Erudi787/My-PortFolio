// lib/changelog.ts — every shipped version of this site, oldest first.
// Dates are when the look replaced the previous one on master. `commit` is the
// last commit of that era and the target of the matching git tag (v1, v2, ...).
// To ship a new version: append an entry (and set `to` on the one before it);
// the footer and /changelog pick it up automatically.

export const REPO_URL = 'https://github.com/Erudi787/My-PortFolio';

export interface SiteVersion {
  version: number;
  tag: string;
  name: string;
  from: string; // ISO date this version went live
  to?: string; // ISO date the next version replaced it; omitted while live
  summary: string;
  highlights: string[];
  commit: string; // short hash of the era's last commit (the tag target)
}

export interface ExploredDesign {
  branch: string;
  date: string; // ISO date of the branch's last commit
  note: string;
}

export const siteVersions: SiteVersion[] = [
  {
    version: 1,
    tag: 'v1',
    name: 'The first draft',
    from: '2025-05-13',
    to: '2026-02-25',
    summary:
      'The original portfolio, scaffolded with Create Next App: a simple light and dark layout with project case studies and a contact form.',
    highlights: [
      'Rubik type on a plain white and near-black palette, with a "Hi, I\'m Elwison Denampo" hero.',
      'Project case studies with image carousels and a click-to-zoom lightbox.',
      'A contact form backed by an email API.',
      'Projects over the first months: Sync(), BSDOC, Wildchat, FutureThink Edge and Book Buddi.',
    ],
    commit: 'b770482',
  },
  {
    version: 2,
    tag: 'v2',
    name: 'The overhaul',
    from: '2026-02-25',
    to: '2026-05-23',
    summary:
      'A ground-up rebuild of the interface with a new hero, a deep dark base and an interactive skills section.',
    highlights: [
      'Inter and Outfit type on a deep #030712 dark base.',
      'A skills section you can filter by category.',
      'SchemaFlow added to the projects.',
      'A React Server Components security patch merged along the way.',
    ],
    commit: '33dfb3a',
  },
  {
    version: 3,
    tag: 'v3',
    name: 'High-end hybrid',
    from: '2026-05-23',
    to: '2026-06-16',
    summary:
      'A dark-first reset built on the high-end design, then blended with signature elements from the bold exploration.',
    highlights: [
      'Inter display type, JetBrains Mono accents and a single Fraunces italic moment per page, with an iris accent colour.',
      'A full-bleed hero with a tilted product mockup (LaChowOS in the final cut).',
      'Five named colour themes, each in a light and a dark mode, with a dot-row picker.',
      'Shipped through two pull requests from the hybrid branch.',
    ],
    commit: '9199316',
  },
  {
    version: 4,
    tag: 'v4',
    name: 'Seasons and Pac-Man',
    from: '2026-06-16',
    to: '2026-12-11',
    summary:
      'A seasonal theme system, bracketed section labels and a playable Pac-Man on the hero.',
    highlights: [
      'Spring, summer, autumn, winter and a meteor-shower night, each in a morning and a night mode, with falling petals, fireflies, leaves and snow.',
      'A Pac-Man game on the hero, rebuilt in September on canvas so it plays on touch and desktop, with synthesized sound.',
      'Bracketed § section labels, dedicated contact and projects pages, and a themed scrollbar.',
      'New case studies: the Rena Malik podcast, The Hard Truth funnel, the Silent-Failure Monitor and kotoba.',
    ],
    commit: 'd575130',
  },
  {
    version: 5,
    tag: 'v5',
    name: 'The cafe',
    from: '2026-12-11',
    summary:
      'The current design: a cafe you walk into in 3D, or sit down in as a 2D table by the window, where each section is an order brought to your table.',
    highlights: [
      'A three.js cafe with a walk-in from the doorstep, a menu book to navigate, and your first order made at the bar while you watch.',
      'Each section is served on something different: the bill, a card, a tasting board, a chalkboard and a napkin.',
      'A jukebox playing a YouTube playlist in random order, live weather and seasons out of the window, and Pac-Man on the arcade cabinet.',
      'A matching 2D cafe with animated orders for browsers without WebGL, and for search engines.',
    ],
    commit: '29d4cb2',
  },
];

// Designs that were built on a branch but never merged into master.
export const exploredDesigns: ExploredDesign[] = [
  {
    branch: 'design/editorial-premium',
    date: '2026-05-23',
    note: 'An editorial, premium-feeling redesign. Set aside before the high-end reset that became v3.',
  },
  {
    branch: 'design/bold',
    date: '2026-05-23',
    note: 'A brutalist, indie-hacker take. Its signature elements were folded into the v3 hybrid.',
  },
  {
    branch: 'design/cosmic-hybrid',
    date: '2026-06-06',
    note: 'The hybrid with a star backdrop, a preloader and glowing call-to-action buttons.',
  },
];

export const currentVersion = siteVersions[siteVersions.length - 1];
