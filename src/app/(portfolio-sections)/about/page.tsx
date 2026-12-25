import type { Metadata } from 'next';
import { About } from '@/variant';
import { pageMetadata } from '../../../../lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'About',
  description:
    'Learn about Elwison Denampo, a full-stack developer building production systems.',
  path: '/about',
});

export default function AboutPage() {
  return <About />;
}
