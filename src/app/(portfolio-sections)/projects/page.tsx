import type { Metadata } from 'next';
import { Projects } from '@/variant';

export const metadata: Metadata = {
  title: 'Projects',
  description:
    'The full archive of projects shipped by Elwison Denampo — production systems, side experiments, and case studies.',
};

// The archive is a variant seam: each design presents the same projects its own way.
export default function ProjectsPage() {
  return <Projects />;
}
