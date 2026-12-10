'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Fragment, type MouseEvent } from 'react';
import { Box } from 'lucide-react';
import SoundToggle from '@/scene-core/audio/SoundToggle';
import { useCapability } from '@/scene-core/three/capability';
import { vocab } from '@/variant/vocab';
import { catalog } from '@/scene-core/content/catalog';
import { SECTIONS, type SectionId } from '../cafe3d/pages';
import type { WalkId } from '../cafe3d/room-data';
import WindowPicker from '../cafe3d/WindowPicker';
import { cafeView } from './view-store';

const navBtn =
  'rounded-full px-3 py-1.5 text-sm text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white';
const here = { background: 'rgba(255,255,255,0.14)', color: '#fff' };

/** A plain click (not a new tab or window): the table handles it in place. */
const plainClick = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

// The bar across the top of the 2D cafe, like the one in the 3D room: the
// name, the sections, the arcade and the jukebox, the window, sound, and the
// way into the 3D room where the browser can run it. Section links are real
// links (for search engines and new tabs); on the table a plain click places
// the order instead of jumping to the page.
export default function TopBar({
  current = null,
  onOrder,
  onWalk,
  walk = null,
  onHome,
}: {
  current?: SectionId | null;
  onOrder?: (id: SectionId) => void;
  onWalk?: (id: WalkId) => void;
  /** The arcade or jukebox, when one is up. */
  walk?: WalkId | null;
  onHome?: () => void;
}) {
  const router = useRouter();
  const cap = useCapability();

  return (
    <header
      className="absolute inset-x-0 top-0 z-30 flex h-14 items-center gap-2 px-3 sm:px-5"
      style={{ background: 'linear-gradient(180deg, rgba(10,6,4,0.78), rgba(10,6,4,0))' }}
    >
      <Link
        href="/"
        onClick={(e) => {
          if (onHome && plainClick(e)) {
            e.preventDefault();
            onHome();
          }
        }}
        className="mr-auto rounded px-1 text-left text-white focus-visible:outline-2 focus-visible:outline-white"
      >
        <span className="block whitespace-nowrap font-serif text-base leading-tight sm:text-lg">{catalog.about.name}</span>
        <span className="hidden text-[0.65rem] uppercase tracking-[0.3em] text-white/60 sm:block">{vocab.place}</span>
      </Link>
      <nav aria-label="Sections" className="hidden items-center md:flex">
        {SECTIONS.map((s) => (
          <Fragment key={s.id}>
            {s.id === 'contact' && onWalk && (
              <>
                <button type="button" onClick={() => onWalk('arcade')} className={navBtn} style={walk === 'arcade' ? here : undefined}>
                  Arcade
                </button>
                <button type="button" onClick={() => onWalk('jukebox')} className={navBtn} style={walk === 'jukebox' ? here : undefined}>
                  Jukebox
                </button>
              </>
            )}
            <Link
              href={s.href}
              aria-current={current === s.id ? 'page' : undefined}
              onClick={(e) => {
                if (onOrder && plainClick(e)) {
                  e.preventDefault();
                  onOrder(s.id);
                }
              }}
              className={
                s.id === 'contact'
                  ? 'ml-1 rounded-full border border-amber-100/60 px-4 py-1.5 text-sm text-amber-50 hover:bg-amber-50/10 focus-visible:outline-2 focus-visible:outline-white'
                  : navBtn
              }
              style={current === s.id ? here : undefined}
            >
              {s.label}
            </Link>
          </Fragment>
        ))}
      </nav>
      <WindowPicker />
      <SoundToggle className="[&>span]:sr-only sm:[&>span]:not-sr-only border-white/25 bg-black/30 text-white/85 backdrop-blur hover:border-white/60" />
      {cap === 'yes' && (
        <button
          type="button"
          onClick={() => {
            cafeView.enter3d();
            router.push('/', { scroll: false });
          }}
          className={`${navBtn} inline-flex items-center gap-1.5`}
          title="Walk into the 3D cafe"
        >
          <Box size={15} aria-hidden="true" />
          <span className="hidden sm:inline">3D</span>
          <span className="sr-only sm:hidden">Walk into the 3D cafe</span>
        </button>
      )}
    </header>
  );
}
