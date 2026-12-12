import { Analytics } from '@vercel/analytics/next';
import Footer from '@/components/Footer';
import AmbienceController from '@/scene-core/audio/AmbienceController';
import SceneScript from '@/scene-core/scene/SceneScript';
import { Enter3dScript } from '@/scene-core/three/enter3d';
import CafeFrame from './CafeFrame';

// Cafe shell: the scene state owns the palette (no next-themes) and the
// weather; the frame draws the table by the window for home and the sections.
// The project modal slot is not used: projects open on the table's tasting
// board instead (see CafeTable).
export default function CafeShell({ children, hybrid = false }: { children: React.ReactNode; modal?: React.ReactNode; hybrid?: boolean }) {
  return (
    <>
      <SceneScript ownsTheme />
      <Enter3dScript />
      <AmbienceController />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md focus:outline-none"
      >
        Skip to main content
      </a>
      <CafeFrame footer={<Footer />} hybrid={hybrid}>
        {children}
      </CafeFrame>
      <Analytics />
    </>
  );
}
