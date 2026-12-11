'use client';

import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { catalog } from '@/scene-core/content/catalog';
import { vocab } from '@/variant/vocab';
import { COVER, INK, Ornament, PAPER, RULE, SOFT, type SectionId } from './pages';
import { isWalk, MENU_ITEMS, type WalkId } from './room-data';

const CLOSED_STYLE = { opacity: 0, transform: 'translateY(24px)', pointerEvents: 'none' as const };

// The menu you pick up off the table. It opens to a spread: the contents on
// the left, the host on the right. Choosing a section places an order (it is
// brought to your table); the arcade gets you out of your chair.
export default function MenuBook({
  visible,
  open,
  onOpenChange,
  onOrder,
  onWalk,
  visited,
}: {
  visible: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOrder: (id: SectionId) => void;
  onWalk: (id: WalkId) => void;
  /** Sections already served this visit (marked in the contents). */
  visited: ReadonlySet<SectionId>;
}) {
  const [shown, setShown] = useState(false);
  const [coverOpen, setCoverOpen] = useState(false);
  const [coverGone, setCoverGone] = useState(false);
  // The left page only exists once the cover has swung past upright; before
  // that the closed menu is just its cover.
  const [spread, setSpread] = useState(false);
  const [coverFade, setCoverFade] = useState(false);
  const openBtn = useRef<HTMLButtonElement>(null);
  const contents = useRef<HTMLElement>(null);
  const wasOpen = useRef(open);

  // Opening: the 3D menu lifts off the table first (≈0.5 s), then the spread
  // takes over from it and the cover swings over the spine.
  useEffect(() => {
    if (!open) {
      setShown(false);
      setCoverOpen(false);
      setCoverGone(false);
      setSpread(false);
      setCoverFade(false);
      if (wasOpen.current && visible) openBtn.current?.focus();
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lift = reduce ? 0 : 480;
    let raf = 0;
    const reveal = window.setTimeout(() => {
      setShown(true);
      raf = requestAnimationFrame(() => setCoverOpen(true));
    }, lift);
    const half = window.setTimeout(() => setSpread(true), reduce ? 0 : lift + 520);
    const fade = window.setTimeout(() => setCoverFade(true), reduce ? 0 : lift + 1100);
    const gone = window.setTimeout(() => setCoverGone(true), reduce ? 0 : lift + 1400);
    contents.current?.focus({ preventScroll: true });
    return () => {
      window.clearTimeout(reveal);
      cancelAnimationFrame(raf);
      window.clearTimeout(half);
      window.clearTimeout(fade);
      window.clearTimeout(gone);
    };
  }, [open, visible]);

  // Esc puts the menu down.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('[role="dialog"]')) return; // arcade dialog owns Esc
      onOpenChange(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  return (
    <div
      inert={!visible}
      className={`absolute inset-x-0 bottom-0 flex justify-center px-2 sm:px-4 ${open ? 'top-14 items-center pb-[calc(0.5rem+var(--juke-bar,0px))] sm:pb-[calc(1rem+var(--juke-bar,0px))]' : 'top-auto pb-[calc(0.75rem+var(--juke-bar,0px))] sm:pb-[calc(1.5rem+var(--juke-bar,0px))]'}`}
      style={{ transition: 'opacity 0.9s ease, transform 0.9s ease', ...(visible ? { opacity: 1, transform: 'none' } : CLOSED_STYLE), pointerEvents: 'none' }}
    >
      {!open ? (
        // The menu itself lies on the table in the 3D room (tap it there);
        // this is the same action for keyboards, screen readers and small screens.
        <button
          ref={openBtn}
          type="button"
          onClick={() => onOpenChange(true)}
          aria-expanded={false}
          className="pointer-events-auto rounded-full border border-amber-100/40 bg-black/45 px-5 py-2 font-serif text-sm italic text-amber-50 shadow-lg backdrop-blur transition-colors hover:border-amber-100/80 hover:bg-black/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          Pick up the menu
        </button>
      ) : (
        <section
          aria-label="Menu"
          data-book-anim
          data-spread={spread ? '' : undefined}
          className="pointer-events-auto relative grid h-full w-full max-w-5xl md:grid-cols-2"
          style={{
            maxHeight: '42rem',
            perspective: '3200px',
            opacity: shown ? 1 : 0,
            transform: shown ? 'translateY(0) scale(1)' : 'translateY(40px) scale(0.94)',
            transition: 'opacity 0.45s ease, transform 0.6s cubic-bezier(.2,.8,.2,1)',
          }}
        >
          <style>{
            '[data-book-anim] [data-left]{opacity:0;transition:opacity .2s ease}[data-book-anim][data-spread] [data-left]{opacity:1}' +
              '@media (min-width:768px){[data-book-anim] [data-paper]{clip-path:inset(0 0 0 50%)}[data-book-anim][data-spread] [data-paper]{clip-path:inset(0 0 0 0)}}' +
              '@media (prefers-reduced-motion: reduce){[data-book-anim],[data-book-anim] *{animation:none!important;transition:none!important}}'
          }</style>
          {/* Paper and binding */}
          <div
            aria-hidden="true"
            data-paper
            className="absolute inset-0 rounded-sm"
            style={{ background: PAPER, boxShadow: '0 30px 90px rgba(0,0,0,0.7), 0 0 0 6px #4a1c16, 0 0 0 7px rgba(246,234,210,0.2)' }}
          />
          <div
            aria-hidden="true"
            data-left
            className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-16 -translate-x-1/2 md:block"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(90,58,34,0.16) 45%, rgba(60,36,20,0.28) 50%, rgba(90,58,34,0.16) 55%, transparent)' }}
          />

          {/* Left page: the contents. Each line is an order. */}
          <nav ref={contents} data-left tabIndex={-1} aria-label="Contents" className="relative flex min-h-0 flex-col px-6 py-6 focus:outline-none md:px-10 md:py-8" style={{ color: INK }}>
            <p className="text-center font-serif text-xs uppercase tracking-[0.3em]" style={{ color: RULE }}>{vocab.place}</p>
            <p className="mb-1 mt-1 text-center font-serif text-4xl">Menu</p>
            <p className="mb-4 text-center text-xs italic" style={{ color: SOFT }}>Order a page and it is brought to your table.</p>
            <ul className="m-0 min-h-0 flex-1 list-none space-y-1 overflow-y-auto p-0">
              {MENU_ITEMS.map((item, i) => {
                const walk = isWalk(item.href);
                const seen = !walk && visited.has(item.id as SectionId);
                let note = '';
                if (walk) note = 'walk over';
                else if (seen) note = 'on your table';
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => (isWalk(item.href) ? onWalk(item.href as WalkId) : onOrder(item.id as SectionId))}
                      className="flex w-full items-baseline gap-3 rounded-sm px-2 py-2.5 text-left [@media(max-height:820px)]:py-1.5 transition-colors hover:bg-[rgba(122,86,56,0.14)] focus-visible:outline-2"
                    >
                      <span className="w-6 shrink-0 font-mono text-xs" style={{ color: RULE }}>{String(i + 1).padStart(2, '0')}</span>
                      <span className="flex-1">
                        <span className="block font-serif text-2xl font-semibold">{item.label}</span>
                        <span className="block text-sm" style={{ color: SOFT }}>{item.blurb}</span>
                      </span>
                      <span className="shrink-0 font-serif text-xs italic" style={{ color: RULE }}>{note}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Right page: the host */}
          <div className="relative hidden min-h-0 flex-col justify-center px-10 py-8 text-center md:flex" style={{ color: INK }}>
            <p className="font-serif text-xs uppercase tracking-[0.3em]" style={{ color: RULE }}>Today&rsquo;s host</p>
            <h2 className="mt-2 font-serif text-4xl">{catalog.about.name}</h2>
            <p className="mt-2" style={{ color: SOFT }}>{catalog.about.headline}</p>
            <div className="my-5">
              <Ornament />
            </div>
            <p className="mx-auto max-w-xs text-sm" style={{ color: SOFT }}>
              Everything here is made to order. Choose a page from the contents and it comes to your table.
            </p>
          </div>

          {/* The cover, swinging open on the spine */}
          {!coverGone && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-full md:w-1/2"
              style={{
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                transform: coverOpen ? 'rotateY(-178deg)' : 'rotateY(0deg)',
                transition: 'transform 1.1s cubic-bezier(.45,.05,.25,1)',
              }}
            >
              <div
                className="absolute inset-0 flex flex-col items-center justify-center rounded-r-sm text-center"
                style={{ background: COVER, color: '#f6ead2', backfaceVisibility: 'hidden', boxShadow: 'inset 0 0 0 10px #54201a, inset 0 0 0 12px rgba(246,234,210,0.35)' }}
              >
                <span className="font-serif text-xs uppercase tracking-[0.35em] opacity-80">{vocab.place}</span>
                <span className="mt-2 font-serif text-6xl">Menu</span>
              </div>
              {/* Inside of the cover, landing on the left page. It fades to show the
                  contents; the fade sits on this face, not the turning cover,
                  because opacity there would flatten the 3D and show the front through. */}
              <div
                className="absolute inset-0 rounded-l-sm"
                style={{ background: PAPER, transform: 'rotateY(180deg)', backfaceVisibility: 'hidden', opacity: coverFade ? 0 : 1, transition: 'opacity 0.3s ease' }}
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Put the menu down"
            className="absolute right-2 top-2 z-10 rounded-full p-1.5 hover:bg-[rgba(122,86,56,0.18)] focus-visible:outline-2"
            style={{ color: INK }}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </section>
      )}
    </div>
  );
}
