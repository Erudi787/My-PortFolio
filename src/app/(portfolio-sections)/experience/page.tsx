import type { Metadata } from 'next';
import { Experience } from '@/variant';

export const metadata: Metadata = {
  title: 'Experience',
  description: 'Work experience of Elwison Denampo — freelance and contract full-stack roles shipping real systems.',
};

export default function ExperiencePage() {
  return <Experience />;
}
