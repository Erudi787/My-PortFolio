import type { MetadataRoute } from 'next';
import { projectsData } from '../../lib/data';
import { SITE_URL } from '../../lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const page = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority,
  });
  return [
    page('', 1),
    page('/about', 0.8),
    page('/experience', 0.8),
    page('/projects', 0.9),
    page('/skills', 0.6),
    page('/contact', 0.6),
    ...projectsData.map((p) => page(`/projects/${p.slug}`, 0.7)),
    page('/changelog', 0.3),
  ];
}
