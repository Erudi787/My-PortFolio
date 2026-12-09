import { Analytics } from '@vercel/analytics/next';
import Footer from '@/components/Footer';
import FloatingBackToTop from '@/components/FloatingBackToTop';
import AmbienceController from '@/scene-core/audio/AmbienceController';
import SceneScript from '@/scene-core/scene/SceneScript';
import CafeBar from './CafeBar';
import CafeGate from './CafeGate';
import CafeWindow from './CafeWindow';

// Cafe shell: the scene state owns the palette (no next-themes), the window
// sits at the top of every page, and a sticky bar carries navigation and the
// window dial.
export default function CafeShell({ children, modal }: { children: React.ReactNode; modal?: React.ReactNode }) {
  return (
    <>
      <SceneScript ownsTheme />
      <AmbienceController />
      {/* Before the skip link, so the first Tab after the gate closes reaches it. */}
      <CafeGate />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md focus:outline-none"
      >
        Skip to main content
      </a>
      <CafeWindow />
      <div className="cafe-sill" aria-hidden="true" />
      <CafeBar />
      <main id="main-content" className="relative z-10 min-h-[60vh]">
        {children}
        <Analytics />
      </main>
      {modal}
      <Footer />
      <FloatingBackToTop />
    </>
  );
}
