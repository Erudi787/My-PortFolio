import type { Metadata } from 'next';
import SkillsSection from '@/components/sections/SkillsSection';

export const metadata: Metadata = {
  title: 'Skills',
  description: 'Technical repertoire — frontend, backend, database, and tooling.',
};

export default function SkillsPage() {
  return (
    <div className="pt-16">
      <h1 className="sr-only">Skills</h1>
      <SkillsSection />
    </div>
  );
}
