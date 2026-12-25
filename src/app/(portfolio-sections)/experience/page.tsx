import type { Metadata } from 'next';
import { Experience } from '@/variant';
import { pageMetadata } from '../../../../lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'Experience',
  description:
    'Work experience of Elwison Denampo — freelance and contract full-stack roles shipping real systems.',
  path: '/experience',
});

export default function ExperiencePage() {
  return <Experience />;
}
