import type { Metadata } from 'next';
import PlainContent from '@/scene-core/a11y/PlainContent';

export const metadata: Metadata = {
  title: 'Plain content (lab)',
  robots: { index: false, follow: false },
};

// Dev surface for the server-rendered content every variant reuses.
export default function PlainLabPage() {
  return (
    <div className="container mx-auto max-w-4xl px-4 pt-28 pb-24">
      <h1 className="mb-10 text-3xl font-bold">Plain content</h1>
      <PlainContent />
    </div>
  );
}
