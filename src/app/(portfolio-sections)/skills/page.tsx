import type { Metadata } from 'next';
import { Skills } from '@/variant';

export const metadata: Metadata = {
  title: 'Skills',
  description: 'Technical repertoire — frontend, backend, database, and tooling.',
};

export default function SkillsPage() {
  return <Skills />;
}
