import type { Metadata } from 'next';

// Home is a variant seam: each design branch points Home at its own page.
export { Home as default } from '@/variant';

export const metadata: Metadata = { alternates: { canonical: '/' } };
