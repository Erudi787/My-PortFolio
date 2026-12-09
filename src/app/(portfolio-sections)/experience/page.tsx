import type { Metadata } from 'next';
import WorkExperienceSection from '@/components/sections/WorkExperienceSection';

export const metadata: Metadata = {
  title: 'Experience',
  description: 'Work experience of Elwison Denampo — freelance and contract full-stack roles shipping real systems.',
};

export default function ExperiencePage() {
  return (
    <div className="pt-16">
      <h1 className="sr-only">Work experience</h1>
      <WorkExperienceSection />
    </div>
  );
}
