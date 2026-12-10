import type { Metadata } from 'next';
import Cafe3DLab from '@/variant/cafe3d/Cafe3DLab';

export const metadata: Metadata = {
  title: 'Cafe 3D (spike)',
  robots: { index: false, follow: false },
};

export default function Cafe3DPage() {
  return <Cafe3DLab />;
}
