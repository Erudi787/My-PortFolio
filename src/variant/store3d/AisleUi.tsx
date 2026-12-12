'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { ArrowLeft, Play } from 'lucide-react';
import { CATEGORY_ORDER, shortTitle } from '@/scene-core/content/catalog';
import { vocab } from '@/variant/vocab';
import { projectsData } from '../../../lib/data';
import { aisleProjects, GENRE_COLOR } from './store-content';
import type { AisleId } from './store-data';

// Standing in a genre aisle: the tapes on the shelf as a list (the 3D boxes
// are clickable too), and, with one in your hands, its back cover.

const INK = '#2a1d16';
const PAPER = '#efe6d2';

function BackCover({ slug, color, onPlay, onPutBack, inScene }: { slug: string; color: string; onPlay: () => void; onPutBack: () => void; inScene: boolean }) {
  const p = projectsData.find((x) => x.slug === slug);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
  }, [slug]);
  if (!p) return null;
  const title = shortTitle(p.title);
  return (
    <section
      aria-label={`${title}, back cover`}
      className="pointer-events-auto flex max-h-full w-full flex-col overflow-hidden rounded-sm border-2 shadow-[0_24px_48px_rgba(0,0,0,0.5)] sm:w-[25rem]"
      style={{ borderColor: INK, background: INK, color: PAPER, animation: 'back-in 0.45s cubic-bezier(.2,.8,.2,1) both' }}
    >
      <style>{'@keyframes back-in{from{opacity:0;transform:translateX(24px) rotate(1.5deg)}to{opacity:1;transform:none}}'}</style>
      <header className="px-4 py-3" style={{ background: color, color: INK }}>
        <p className="text-[0.65rem] font-black uppercase tracking-[0.3em]">{p.year} · {p.myRole}</p>
        <h2 className="mt-0.5 text-2xl font-black uppercase leading-none">{title}</h2>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {p.pullQuote && <p className="mb-2 text-lg font-bold italic leading-snug" style={{ color }}>&ldquo;{p.pullQuote}&rdquo;</p>}
        <p className="text-sm leading-relaxed">{p.shortDescription}</p>
        {p.imageUrl && (
          <div className="relative mt-3 aspect-video w-full overflow-hidden border-2" style={{ borderColor: PAPER }}>
            <Image src={p.imageUrl} alt={`${title}, main screen`} fill sizes="400px" className="object-cover" />
          </div>
        )}
        <p className="mt-3 text-[0.65rem] font-black uppercase tracking-[0.3em]" style={{ color }}>Starring</p>
        <p className="text-sm leading-relaxed">{p.techStack.slice(0, 8).join(' · ')}</p>
        <div className="mt-3 flex items-end justify-between gap-3" aria-hidden="true">
          <div className="h-10 w-32 p-1" style={{ background: PAPER }}>
            <div className="h-full w-full bg-[repeating-linear-gradient(90deg,#2a1d16_0_2px,#efe6d2_2px_3px,#2a1d16_3px_4px,#efe6d2_4px_7px)]" />
          </div>
          <span className="border-2 px-2 py-0.5 text-sm font-black" style={{ borderColor: color, color }}>PG-13</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 border-t-2 px-4 py-3" style={{ borderColor: 'rgba(244,239,230,0.15)' }}>
        <button ref={first} type="button" onClick={onPlay} className="inline-flex items-center gap-1.5 rounded-sm border-2 px-3 py-1.5 text-sm font-black uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" style={{ background: color, color: INK, borderColor: INK }}>
          <Play size={14} aria-hidden="true" /> Play it on the TV
        </button>
        {inScene ? (
          // In 3D the TV plays the whole case study: going to its page would leave the room.
          <button type="button" onClick={onPlay} className="rounded-sm border-2 px-3 py-1.5 text-sm font-bold hover:bg-[#efe6d2]/10 focus-visible:outline-2 focus-visible:outline-white" style={{ borderColor: PAPER }}>
            Full case study
          </button>
        ) : (
          <Link href={`/projects/${p.slug}`} className="rounded-sm border-2 px-3 py-1.5 text-sm font-bold hover:bg-[#efe6d2]/10 focus-visible:outline-2 focus-visible:outline-white" style={{ borderColor: PAPER }}>
            Full case study
          </Link>
        )}
        <button type="button" onClick={onPutBack} className="rounded-sm px-3 py-1.5 text-sm underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-white">
          Put it back
        </button>
      </div>
    </section>
  );
}

export default function AisleUi({
  aisle,
  inspect,
  onInspect,
  onPlay,
  onCouch,
  onAisle,
  backLabel = 'Back to the couch',
  inScene = false,
}: {
  aisle: AisleId;
  inspect: string | null;
  onInspect: (slug: string | null) => void;
  onPlay: (slug: string) => void;
  onCouch: () => void;
  /** Browse another genre from where you stand (one wall of all three, as in the hybrid's rental corner). */
  onAisle?: (id: AisleId) => void;
  /** The way back out, for rooms where it is not the couch. */
  backLabel?: string;
  /** In a 3D room: the case study plays on the TV rather than opening its page (which leaves 3D). */
  inScene?: boolean;
}) {
  const list = aisleProjects(aisle);
  const color = GENRE_COLOR[aisle];

  // Esc: put the tape back first, then head back to the couch.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('.yarl__root')) return;
      if (inspect) onInspect(null);
      else onCouch();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inspect, onInspect, onCouch]);

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 top-14 flex flex-col justify-end gap-3 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-8" data-aisle={aisle}>
      <nav aria-label={`${vocab.categories[aisle]} aisle`} className="pointer-events-auto max-w-md">
        {onAisle ? (
          <ul className="mb-2 flex flex-wrap gap-1.5" aria-label="Genres">
            {CATEGORY_ORDER.map((c) => (
              <li key={c}>
                <button
                  type="button"
                  aria-pressed={c === aisle}
                  onClick={() => onAisle(c)}
                  className="px-2 py-0.5 text-[0.7rem] font-black uppercase tracking-[0.25em] transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  style={{ background: GENRE_COLOR[c], color: INK, opacity: c === aisle ? 1 : 0.55, transform: c === aisle ? 'rotate(-2deg)' : undefined }}
                >
                  {vocab.categories[c]}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mb-2 inline-block -rotate-2 px-2 py-0.5 text-[0.7rem] font-black uppercase tracking-[0.25em]" style={{ background: color, color: INK }}>
            Aisle · {vocab.categories[aisle]}
          </p>
        )}
        <ul className="flex flex-wrap gap-2">
          {list.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={inspect === p.id}
                onClick={() => onInspect(inspect === p.id ? null : p.id)}
                className="rounded-sm border-2 px-3 py-1.5 text-left text-sm font-black uppercase tracking-wide shadow-[0_2px_0_rgba(42,29,22,0.6),0_6px_14px_rgba(0,0,0,0.28)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                style={{ borderColor: INK, background: inspect === p.id ? color : PAPER, color: INK }}
              >
                {shortTitle(p.title)}
              </button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={onCouch} className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#efe6d2]/30 bg-[#2a1d16]/55 px-3 py-1.5 text-sm text-[#efe6d2] backdrop-blur hover:bg-[#2a1d16]/75 focus-visible:outline-2 focus-visible:outline-white">
          <ArrowLeft size={14} aria-hidden="true" /> {backLabel}
        </button>
      </nav>
      {inspect && (
        <div className="order-first flex max-h-[55%] min-h-0 sm:order-none sm:max-h-full sm:items-center sm:self-stretch">
          <BackCover slug={inspect} color={color} onPlay={() => onPlay(inspect)} onPutBack={() => onInspect(null)} inScene={inScene} />
        </div>
      )}
    </div>
  );
}
