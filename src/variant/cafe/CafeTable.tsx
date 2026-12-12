'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import ArcadeCabinet from '@/scene-core/arcade/ArcadeCabinet';
import { ambience } from '@/scene-core/audio/AmbienceEngine';
import { useSoundOn } from '@/scene-core/audio/sound-pref';
import { catalog } from '@/scene-core/content/catalog';
import { vocab } from '@/variant/vocab';
import { JukeboxPlayer } from '../cafe3d/JukeboxPlayer';
import MenuBook from '../cafe3d/MenuBook';
import { SECTIONS, type SectionId } from '../cafe3d/pages';
import type { WalkId } from '../cafe3d/room-data';
import { SurfaceCard } from '../cafe3d/Surface';
import { SKINS } from '../cafe3d/Surfaces';
import RentalArch2D from '../hybrid/RentalArch2D';
import RentalWall2D from '../hybrid/RentalWall2D';
import CafeWindow from './CafeWindow';
import TopBar from './TopBar';
import { cafeView, use3dCovers, useCafeView } from './view-store';
import './table.css';

/** Which order a path shows: /about, /projects, /projects/<slug>, ... */
export function servedAt(pathname: string): { section: SectionId | null; project: string | null } {
  const [first, second] = pathname.split('/').filter(Boolean);
  const section = SECTIONS.find((s) => s.id === first)?.id ?? null;
  return { section, project: section === 'projects' && second ? decodeURIComponent(second) : null };
}
const hrefOf = (id: SectionId) => SECTIONS.find((s) => s.id === id)!.href;
const ease = [0.2, 0.8, 0.2, 1] as const;

// The 2D cafe: a table for one by the window, the same visit as the 3D room
// without the walking. Pick up the menu, order a section and it is brought to
// the table on what it is served on (the bill, a card, the tasting board, the
// chalkboard, a napkin); set it down to look out of the window again. Every
// order has its own address (/about, /projects/<slug>, ...), so the pages are
// still pages: they load straight onto the table, and links and search work.
export default function CafeTable({ hybrid = false }: { hybrid?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const { section, project } = servedAt(pathname);
  // The hybrid serves projects in the rental corner through the arch, not on the table.
  const rentals = hybrid && section === 'projects';
  const home = pathname === '/';
  // On the home page the 3D room covers this (or is about to): stay quiet.
  const covered = use3dCovers() && home;
  // The 3D room is on screen over this: out of reach for keyboards and screen readers.
  const hidden = useCafeView().in3d && home;
  const reduce = useReducedMotion();
  const soundOn = useSoundOn();

  const [menuOpen, setMenuOpen] = useState(false);
  const [ordering, setOrdering] = useState<SectionId | null>(null);
  const [visited, setVisited] = useState<Set<SectionId>>(() => new Set(section ? [section] : []));
  const [walk, setWalk] = useState<WalkId | null>(null);
  const [jukePlaying, setJukePlaying] = useState(false);
  const [jukeDocked, setJukeDocked] = useState(false);
  // Which way the next order slides in (previous / next along the menu).
  const dir = useRef(0);
  // The jukebox is browser-only (YouTube's player, the screen size).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const orderTimer = useRef(0);

  useEffect(() => {
    if (!section) return;
    setVisited((v) => (v.has(section) ? v : new Set(v).add(section)));
    // Reading here: setting it down should not drop you into the 3D walk-in.
    cafeView.stay2d();
  }, [section]);

  // Inside, the weather is heard through the glass, and under the music.
  useEffect(() => {
    if (covered) return;
    ambience.setIndoors(true);
    return () => ambience.setIndoors(false);
  }, [covered]);
  useEffect(() => {
    if (covered) return;
    ambience.duck(jukePlaying ? 0.55 : 1);
    return () => ambience.duck(1);
  }, [covered, jukePlaying]);

  useEffect(() => () => window.clearTimeout(orderTimer.current), []);

  /** Place an order: the slip goes in, and a moment later it is brought over. */
  const order = useCallback(
    (id: SectionId) => {
      setMenuOpen(false);
      setWalk(null);
      if (id === section && !project) return;
      if (hybrid && id === 'projects') {
        // Through the arch to the rental wall: no order slip.
        window.clearTimeout(orderTimer.current);
        setOrdering(null);
        router.push(hrefOf(id), { scroll: false });
        return;
      }
      window.clearTimeout(orderTimer.current);
      const from = section ? SECTIONS.findIndex((s) => s.id === section) : -1;
      const to = SECTIONS.findIndex((s) => s.id === id);
      dir.current = from < 0 ? 0 : Math.sign(to - from);
      if (section || reduce) {
        // Already reading: the next page comes straight over.
        router.push(hrefOf(id), { scroll: false });
        return;
      }
      setOrdering(id);
      ambience.chime();
      orderTimer.current = window.setTimeout(() => {
        setOrdering(null);
        router.push(hrefOf(id), { scroll: false });
      }, 1100);
    },
    [section, project, reduce, router, hybrid],
  );

  const setDown = useCallback(() => {
    dir.current = 0;
    router.push('/', { scroll: false });
  }, [router]);

  const onProject = useCallback(
    (slug: string | null) => router.push(slug ? `/projects/${encodeURIComponent(slug)}` : '/projects', { scroll: false }),
    [router],
  );

  const onWalk = useCallback((id: WalkId) => {
    setMenuOpen(false);
    setWalk((w) => (w === id ? null : id));
  }, []);

  // Esc: out of a project first, then set the order down.
  useEffect(() => {
    // In the rental corner the panel and the TV handle Esc themselves.
    if (!section || rentals) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || walk) return;
      if (document.querySelector('[role="dialog"], .yarl__root')) return; // a viewer on top owns Esc
      if (project) onProject(null);
      else setDown();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [section, project, walk, onProject, setDown, rentals]);

  const reading = !!section;
  const idle = !reading && !menuOpen && !ordering;
  const skin = section && !rentals ? SKINS[section] : null;
  const slip = ordering ? SECTIONS.find((s) => s.id === ordering)! : null;

  return (
    <div id={hidden ? undefined : 'main-content'} inert={hidden} aria-hidden={hidden || undefined} className="cafe2d relative h-dvh overflow-hidden"
      data-hybrid={hybrid || undefined}
      // Room the jukebox's now-playing bar takes along the bottom (the menu and pages sit above it).
      style={{ '--juke-bar': jukeDocked ? '3.5rem' : '0px' } as React.CSSProperties}
    >
      {/* The room: softens while you read, like the 3D one */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-0"
        animate={{ filter: menuOpen || reading || ordering ? 'blur(3px) brightness(0.7)' : 'blur(0px) brightness(1)' }}
        transition={{ duration: 0.6, ease: 'easeOut', delay: menuOpen ? 0.2 : 0 }}
      >
        <div className="cafe2d-wall" />
        <div className="cafe2d-shaft" />
        <div className="cafe2d-window">{covered ? null : <CafeWindow />}
          <div className="cafe2d-mullion v1" />
          <div className="cafe2d-mullion v2" />
          <div className="cafe2d-mullion h" />
        </div>
        <div className="cafe2d-sill" />
        <div className="cafe2d-lamp">
          <div className="cafe2d-lamp-shade" />
          <div className="cafe2d-lamp-bulb" />
        </div>
        {hybrid && <RentalArch2D onEnter={() => idle && order('projects')} />}
        <div className="cafe2d-table" />
        <Cup />
      </motion.div>

      {/* The menu on the table: lifts away when picked up */}
      <AnimatePresence>
        {idle && (
          <motion.button
            key="menu"
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => setMenuOpen(true)}
            className="cafe2d-menu flex flex-col items-center justify-center gap-1 font-serif"
            initial={false}
            exit={{ opacity: 0, y: -60, transition: { duration: 0.4, ease } }}
          >
            <span className="text-[0.55rem] uppercase tracking-[0.3em] opacity-80">{vocab.place}</span>
            <span className="text-2xl italic">Menu</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* At the table: who you are visiting */}
      <AnimatePresence>
        {idle && (
          <motion.div
            key="hello"
            className="pointer-events-none absolute left-6 top-[44%] max-w-[min(30rem,calc(100vw-3rem))] sm:left-10 md:top-[22%]"
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12, transition: { duration: 0.3 } }}
            style={{ textShadow: '0 2px 18px rgba(0,0,0,0.6)' }}
          >
            <p className="font-serif text-[0.65rem] uppercase tracking-[0.25em] text-amber-100/80 sm:text-xs sm:tracking-[0.35em]">{vocab.place} · Table for one</p>
            <h1 className="mt-3 font-serif text-5xl leading-[1.05] text-white sm:text-7xl">{catalog.about.name}</h1>
            <p className="mt-3 text-lg text-white/85">{catalog.about.headline}</p>
            <p className="mt-6 font-serif text-base italic text-amber-50/80">
              Pick up the menu on the table<span className="hidden md:inline">, or choose a page above</span>.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <MenuBook visible={!reading && !ordering && !walk} open={menuOpen} onOpenChange={setMenuOpen} onOrder={order} onWalk={onWalk} visited={visited} />

      {/* The order slip: taken, and on its way */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <AnimatePresence>
        {slip && (
          <motion.div
            key="slip"
            role="status"
            className="w-64 rounded-sm bg-[#fdfbf5] px-5 py-4 font-mono text-sm text-[#1c1a17] shadow-2xl"
            initial={{ opacity: 0, y: 30, rotate: -4, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, rotate: -1.5, scale: 1 }}
            exit={{ opacity: 0, x: 120, rotate: 6, transition: { duration: 0.35, ease: 'easeIn' } }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
          >
            <p className="text-[0.65rem] uppercase tracking-[0.25em] opacity-60">{vocab.place} · Table for one</p>
            <p className="mt-2">Order No. {String(SECTIONS.findIndex((s) => s.id === slip.id) + 1).padStart(2, '0')}</p>
            <p className="font-bold">1 × {slip.label}</p>
            <p className="mt-2 text-xs opacity-60">On its way…</p>
          </motion.div>
        )}
      </AnimatePresence>
      </div>

      {/* Served: the order on the table, clear of the jukebox button or its now-playing bar */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 top-14 flex items-center justify-center px-3 pb-[max(3.5rem,calc(0.75rem+var(--juke-bar,0px)))] sm:px-6 sm:pb-[calc(1.25rem+var(--juke-bar,0px))]">
        <AnimatePresence mode="popLayout" custom={dir.current} initial={false}>
          {section && skin && (
            <motion.article
              key={section}
              aria-label={SECTIONS.find((s) => s.id === section)!.label}
              custom={dir.current}
              className={`pointer-events-auto relative h-full w-full ${skin.maxW}`}
              style={{ maxHeight: '48rem' }}
              variants={{
                enter: (d: number) =>
                  reduce
                    ? { opacity: 0 }
                    : d === 0
                      ? { opacity: 0, y: 90, rotate: -2.5, scale: 0.96 }
                      : { opacity: 0, x: d * 160, rotate: d * 2 },
                center: { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 },
                exit: (d: number) =>
                  reduce
                    ? { opacity: 0 }
                    : d === 0
                      ? { opacity: 0, y: 70, scale: 0.97, transition: { duration: 0.35, ease: 'easeIn' } }
                      : { opacity: 0, x: d * -160, rotate: d * -2, transition: { duration: 0.35, ease: 'easeIn' } },
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ type: 'spring', stiffness: 170, damping: 22, mass: 0.9 }}
              onAnimationComplete={(def) => {
                if (def === 'center') ambience.clink();
              }}
            >
              <SurfaceCard
                section={section}
                project={project}
                onProject={onProject}
                onClose={setDown}
                onMenu={() => {
                  setDown();
                  setMenuOpen(true);
                }}
                onOrder={order}
              />
            </motion.article>
          )}
        </AnimatePresence>
      </div>

      {rentals && <RentalWall2D project={project} onProject={onProject} onTable={setDown} />}

      <TopBar current={section} onOrder={order} onWalk={onWalk} walk={walk} onHome={() => {
        setMenuOpen(false);
        setWalk(null);
        setDown();
      }} />

      {mounted && !covered && (
        <JukeboxPlayer
          open={walk === 'jukebox'}
          autoStart
          indoors
          soundOn={soundOn}
          onPlaying={setJukePlaying}
          ducked={rentals && !!project}
          onLeave={() => setWalk(null)}
          onDock={setJukeDocked}
        />
      )}
      <ArcadeCabinet trigger={false} open={walk === 'arcade'} onOpenChange={(open) => setWalk(open ? 'arcade' : null)} />

      {!covered && <div className="cafe2d-fade" aria-hidden="true" />}
    </div>
  );
}

/** Cup and saucer, steaming. */
function Cup() {
  return (
    <svg className="cafe2d-cup" viewBox="0 0 120 110" aria-hidden="true">
      <g className="cafe2d-steam">
        <path d="M48 40c-6-8 6-14 0-24" />
        <path d="M60 38c-6-8 6-14 0-24" />
        <path d="M72 40c-6-8 6-14 0-24" />
      </g>
      <ellipse cx="60" cy="96" rx="54" ry="11" fill="#e9e2d6" />
      <ellipse cx="60" cy="94" rx="40" ry="7" fill="#cfc6b8" />
      <path d="M30 52h60l-6 36a8 8 0 0 1-8 6H44a8 8 0 0 1-8-6z" fill="#f4efe6" />
      <path d="M90 60c12 0 14 16 0 18" fill="none" stroke="#f4efe6" strokeWidth="6" />
      <ellipse cx="60" cy="52" rx="30" ry="6" fill="#efe8dc" />
      <ellipse cx="60" cy="53" rx="25" ry="4.2" fill="#5a3418" />
    </svg>
  );
}
