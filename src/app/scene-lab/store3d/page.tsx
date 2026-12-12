import type { Metadata } from 'next';
import Store3DLab from '@/variant/store3d/Store3DLab';

export const metadata: Metadata = {
  title: 'Video store 3D (spike)',
  robots: { index: false, follow: false },
};

export default function Store3DPage() {
  return <Store3DLab />;
}
