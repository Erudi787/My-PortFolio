'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Fragment, type MouseEvent } from 'react';
import { Box } from 'lucide-react';
import SoundToggle from '@/scene-core/audio/SoundToggle';
import { catalog } from '@/scene-core/content/catalog';
import { useCapability } from '@/scene-core/three/capability';
import { vocab } from '@/variant/vocab';
import WindowPicker from '../cafe3d/WindowPicker';
import { cafeView } from '../cafe/view-store';
import { PICKS, type SectionId } from '../store3d/store-data';
import { hrefOf } from './served';

/** The corners of the shop the bar offers directly. */
export type Corner = 'records' | 'arcade';

const navBtn =
  'shrink-0 rounded-full px-3 py-1.5 text-sm text-[#efe6d2]/85 transition-colors hover:bg-[#efe6d2]/10 hover:text-[#efe6d2] focus-visible:outline-2 focus-visible:outline-white';
const here = { background: 'rgba(239,230,210,0.16)', color: '#efe6d2' };

/** A plain click (not a new tab or window): the store handles it in place. */
const plainClick = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

// The bar across the top of the 2D video store, like the one in the 3D shop:
// the name, the tapes, the turntable and the arcade, the window, sound, and
// the way into the 3D shop where the browser can run it. Tape links are real
// links (for search engines and new tabs); on the couch a plain click plays
// the tape instead of jumping to the page.
export default function StoreTopBar({
  current = null,
  onPlay,
  onCorner,
  corner = null,
  onHome,
}: {
  current?: SectionId | null;
  onPlay?: (id: SectionId) => void;
  onCorner?: (id: Corner) => void;
  /** The turntable or the arcade, when one is up. */
  corner?: Corner | null;
  onHome?: () => void;
}) {
  const router = useRouter();
  const cap = useCapability();

  return (
    <header
      className="absolute inset-x-0 top-0 z-30 flex h-14 items-center gap-1.5 px-2 sm:gap-2 sm:px-5"
      style={{ background: 'linear-gradient(180deg, rgba(20,10,30,0.8), rgba(20,10,30,0))' }}
    >
      <Link
        href="/"
        onClick={(e) => {
          if (onHome && plainClick(e)) {
            e.preventDefault();
            onHome();
          }
        }}
        className="mr-auto min-w-0 rounded px-1 text-left text-[#efe6d2] focus-visible:outline-2 focus-visible:outline-white"
      >
        <span className="block truncate text-base font-black uppercase leading-tight tracking-wide sm:text-lg">{catalog.about.name}</span>
        <span className="hidden text-[0.65rem] font-bold uppercase tracking-[0.3em] text-[#d1a447] sm:block">{vocab.place} · Video</span>
      </Link>
      <nav aria-label="Sections" className="hidden items-center xl:flex">
        {PICKS.map((s) => (
          <Fragment key={s.id}>
            {s.id === 'contact' && onCorner && (
              <>
                <button type="button" onClick={() => onCorner('records')} className={navBtn} style={corner === 'records' ? here : undefined}>
                  Records
                </button>
                <button type="button" onClick={() => onCorner('arcade')} className={navBtn} style={corner === 'arcade' ? here : undefined}>
                  Arcade
                </button>
              </>
            )}
            <Link
              href={hrefOf(s.id)}
              aria-current={current === s.id ? 'page' : undefined}
              onClick={(e) => {
                if (onPlay && plainClick(e)) {
                  e.preventDefault();
                  onPlay(s.id);
                }
              }}
              className={
                s.id === 'contact'
                  ? 'ml-1 rounded-sm border-2 border-[#d1a447] px-3 py-1 text-sm font-bold uppercase tracking-wide text-[#efe6d2] hover:bg-[#d1a447]/15 focus-visible:outline-2 focus-visible:outline-white'
                  : navBtn
              }
              style={current === s.id ? here : undefined}
            >
              {vocab.sections[s.id]}
            </Link>
          </Fragment>
        ))}
      </nav>
      <WindowPicker />
      <SoundToggle className="[&>span]:sr-only sm:[&>span]:not-sr-only border-[#efe6d2]/25 bg-[#2a1d16]/45 text-[#efe6d2]/85 backdrop-blur hover:border-[#efe6d2]/60" />
      {cap === 'yes' && (
        <button
          type="button"
          onClick={() => {
            cafeView.enter3d();
            router.push('/', { scroll: false });
          }}
          className={`${navBtn} inline-flex items-center gap-1.5`}
          title="Walk into the 3D video store"
        >
          <Box size={15} aria-hidden="true" />
          <span className="hidden sm:inline">3D</span>
          <span className="sr-only sm:hidden">Walk into the 3D video store</span>
        </button>
      )}
    </header>
  );
}
