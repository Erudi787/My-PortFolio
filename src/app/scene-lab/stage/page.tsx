import type { Metadata } from 'next';
import StageLab from '@/scene-core/StageLab';

export const metadata: Metadata = {
  title: 'Stage lab',
  robots: { index: false, follow: false },
};

export default function StageLabPage() {
  return <StageLab />;
}
