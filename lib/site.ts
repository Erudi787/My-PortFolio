// lib/site.ts — the site's public address and profiles, for metadata, the
// sitemap, structured data and llms.txt.
import type { Metadata } from 'next';

export const SITE_URL = 'https://erudi.vercel.app';
export const SITE_NAME = 'Elwison Denampo';

export const SOCIALS = {
  github: 'https://github.com/Erudi787',
  linkedin: 'https://www.linkedin.com/in/elwison-denampo-b2042b285/',
};

/** Title, description, canonical URL and Open Graph for one page. */
export function pageMetadata({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_US', title: `${title} | ${SITE_NAME}`, description, url: path },
    twitter: { card: 'summary_large_image', title: `${title} | ${SITE_NAME}`, description },
  };
}
