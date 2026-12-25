import type { Metadata } from 'next';
import { Skills } from '@/variant';
import { pageMetadata } from '../../../../lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'Skills',
  description:
    'Technical repertoire — frontend, backend, database, and tooling.',
  path: '/skills',
});

export default function SkillsPage() {
  return <Skills />;
}
