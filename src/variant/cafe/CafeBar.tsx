'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import SoundToggle from '@/scene-core/audio/SoundToggle';
import { replayGate } from '@/scene-core/gate/IntroGate';
import SceneControls from '@/scene-core/scene/SceneControls';
import { vocab } from '../vocab';

const LINKS = [
  { href: '/about', label: vocab.sections.about },
  { href: '/experience', label: vocab.sections.experience },
  { href: '/skills', label: vocab.sections.skills },
  { href: '/projects', label: vocab.sections.projects },
  { href: '/contact', label: vocab.sections.contact },
];

// Sticky strip under the window: place name, section links, window dial
// (season / weather / time), sound toggle.
export default function CafeBar() {
  const pathname = usePathname();
  return (
    <div className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
      <div className="container mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2">
        <Link href="/" className="text-lg font-bold">
          {vocab.place}
        </Link>
        <nav aria-label="Sections" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {LINKS.map((l) => {
            const current = pathname === l.href || pathname.startsWith(`${l.href}/`);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={current ? 'page' : undefined}
                className={current ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <details>
            <summary className="cursor-pointer list-none rounded-full border border-border px-3 py-1.5 text-sm hover:border-primary">
              Window dial
            </summary>
            <div className="absolute left-3 right-3 top-full mt-1 space-y-4 rounded-2xl border border-border bg-card p-4 shadow-xl sm:left-auto sm:right-4 sm:w-[26rem]">
              <SceneControls />
              <div>
                <button
                  type="button"
                  onClick={replayGate}
                  className="rounded-full border border-border px-3 py-1.5 text-sm hover:border-primary"
                >
                  Replay entrance
                </button>
              </div>
            </div>
          </details>
          <SoundToggle />
        </div>
      </div>
    </div>
  );
}
