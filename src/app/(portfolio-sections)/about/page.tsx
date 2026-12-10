import type { Metadata } from 'next';
import { About } from '@/variant';

export const metadata: Metadata = {
  title: 'About',
  description: 'Learn about Elwison Denampo, a full-stack developer building production systems.',
};

export default function AboutPage() {
  return <About />;
}
