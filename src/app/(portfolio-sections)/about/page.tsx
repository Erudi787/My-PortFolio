import type { Metadata } from 'next';
import AboutSection from '@/components/sections/AboutSection';

export const metadata: Metadata = {
  title: 'About',
  description: 'Learn about Elwison Denampo, a full-stack developer building production systems.',
};

export default function AboutPage() {
  return (
    <div className="pt-16">
      <h1 className="sr-only">About Elwison Denampo</h1>
      <AboutSection />
    </div>
  );
}
