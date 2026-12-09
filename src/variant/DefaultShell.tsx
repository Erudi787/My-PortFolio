import { Analytics } from '@vercel/analytics/next';
import Footer from '@/components/Footer';
import FloatingBackToTop from '@/components/FloatingBackToTop';
import MountainSilhouette from '@/components/MountainSilhouette';
import Navbar from '@/components/Navbar';
import Preloader from '@/components/Preloader';
import SeasonalParticles from '@/components/SeasonalParticles';
import StarBackground from '@/components/StarBackground';
import { ThemeProvider } from '@/components/ThemeProvider';
import SceneScript from '@/scene-core/scene/SceneScript';

// The site as it is today (version 4). Variant branches replace this file's
// export in ./index.ts with their own shell.
//
// SceneScript runs here too so the scene attributes exist on every page, but
// the palette (data-theme) stays with next-themes in this shell.
// `modal` is accepted for the layout's parallel-route slot but not rendered: this shell opens projects as full pages.
export default function DefaultShell({ children }: { children: React.ReactNode; modal?: React.ReactNode }) {
  return (
    <>
      <SceneScript />
      <ThemeProvider
        attribute="data-theme"
        defaultTheme="spring-night"
        themes={[
          'spring-night', 'spring-morning',
          'summer-night', 'summer-morning',
          'autumn-night', 'autumn-morning',
          'winter-night', 'winter-morning',
          'meteors-night', 'meteors-morning',
        ]}
        enableSystem={false}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md focus:outline-none"
        >
          Skip to main content
        </a>

        <Preloader />
        <StarBackground />
        <MountainSilhouette />
        <SeasonalParticles />
        <Navbar />

        <main id="main-content" className="relative z-10">
          {children}
          <Analytics />
        </main>

        <Footer />
        <FloatingBackToTop />
      </ThemeProvider>
    </>
  );
}
