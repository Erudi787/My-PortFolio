'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Disc3, Gamepad2, Stamp } from 'lucide-react';
import ArcadeCabinet from '@/scene-core/arcade/ArcadeCabinet';
import { ambience } from '@/scene-core/audio/AmbienceEngine';
import { useSoundOn } from '@/scene-core/audio/sound-pref';
import { catalog, CATEGORY_ORDER } from '@/scene-core/content/catalog';
import { vocab } from '@/variant/vocab';
import { JukeboxPlayer } from '../cafe3d/JukeboxPlayer';
import CafeWindow from '../cafe/CafeWindow';
import { cafeView, use3dCovers, useCafeView } from '../cafe/view-store';
import AisleUi from '../store3d/AisleUi';
import Crt from '../store3d/Crt';
import Membership from '../store3d/Membership';
import { GENRE_COLOR } from '../store3d/store-content';
import { AISLE_STOPS, type AisleId, PICKS, type SectionId, type SpotId, type StopId } from '../store3d/store-data';
import { hrefOf, projectHref, servedAt } from './served';
import StoreTopBar from './StoreTopBar';
import './couch.css';

const isAisle = (id: StopId | null): id is AisleId => !!id && id in AISLE_STOPS;

/** The other corners of the shop, as offered from the couch. */
const AROUND: { id: SpotId; label: string; icon: typeof Disc3 }[] = [
  { id: 'records', label: 'Records', icon: Disc3 },
  { id: 'counter', label: 'Membership', icon: Stamp },
  { id: 'arcade', label: 'Arcade', icon: Gamepad2 },
];

/** How long a tape takes from the rack into the VCR before the TV comes on. */
const LOAD_MS = 950;

// The 2D video store: on the couch in front of the TV, the same visit as the
// 3D shop without the walking. Play a tape from the Staff Picks and it slides
// into the VCR and plays on the TV; eject it to look round the shop again. The
// aisles, the turntable, the counter and the arcade open where you sit. Every
// tape has its own address (/about, /projects/<slug>, ...), so the pages are
// still pages: they load straight onto the TV, and links and search work.
export default function StoreCouch() {
  const pathname = usePathname();
  const router = useRouter();
  const { section, project } = servedAt(pathname);
  const home = pathname === '/';
  // On the home page the 3D shop covers this (or is about to): stay quiet.
  const covered = use3dCovers() && home;
  // The 3D shop is on screen over this: out of reach for keyboards and screen readers.
  const hidden = useCafeView().in3d && home;
  const reduce = useReducedMotion();
  const soundOn = useSoundOn();

  // A tape on its way from the rack into the VCR.
  const [loading, setLoading] = useState<SectionId | null>(null);
  // The tape is coming out: the picture collapses, then the address goes home.
  const [ejecting, setEjecting] = useState(false);
  // An aisle or a corner of the shop that is open, and the tape in your hands in an aisle.
  const [panel, setPanel] = useState<StopId | null>(null);
  const [inspect, setInspect] = useState<string | null>(null);
  // Where to go once the tape is out (asked for from the TV).
  const after = useRef<StopId | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [docked, setDocked] = useState(false);
  // The turntable is browser-only (YouTube's player, the screen size).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const timers = useRef<number[]>([]);
  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  useEffect(() => {
    // The address changed: whatever was loading is now playing (or gone).
    setLoading(null);
    setEjecting(false);
    if (!section) return;
    // A tape is in (a link may have brought it): nothing else stays open.
    setPanel(null);
    setInspect(null);
    // Watching here: going home should not drop you into the 3D walk-in.
    cafeView.stay2d();
  }, [section, project]);

  // Inside, the weather is heard through the glass, and under the music.
  useEffect(() => {
    if (covered) return;
    ambience.setIndoors(true);
    return () => ambience.setIndoors(false);
  }, [covered]);
  useEffect(() => {
    if (covered) return;
    ambience.duck(spinning ? 0.55 : 1);
    return () => ambience.duck(1);
  }, [covered, spinning]);
  // The CRT powers on with a tape in.
  const watching = !!section;
  useEffect(() => {
    if (watching) ambience.crt(true);
  }, [watching]);

  /** Play a tape (or a project's tape): into the VCR, then onto the TV. */
  const play = useCallback(
    (id: SectionId, slug: string | null = null) => {
      setPanel(null);
      setInspect(null);
      const href = slug ? projectHref(slug) : hrefOf(id);
      if (section || reduce) {
        // Already watching: the next tape goes straight in.
        router.push(href, { scroll: false });
        return;
      }
      if (loading) return;
      clearTimers();
      setLoading(id);
      timers.current.push(
        window.setTimeout(() => ambience.clunk(), LOAD_MS * 0.6),
        window.setTimeout(() => router.push(href, { scroll: false }), LOAD_MS),
      );
    },
    [section, reduce, loading, router],
  );

  const onProject = useCallback((slug: string | null) => router.push(slug ? projectHref(slug) : hrefOf('projects'), { scroll: false }), [router]);
  const eject = useCallback(() => {
    ambience.crt(false);
    setEjecting(true);
  }, []);
  /** The picture has collapsed: back to the room, and on to wherever was asked for. */
  const gone = useCallback(() => {
    const to = after.current;
    after.current = null;
    router.push('/', { scroll: false });
    if (to) setPanel(to);
  }, [router]);
  /** Somewhere in the shop: from the TV the tape comes out first. */
  const open = useCallback(
    (to: StopId) => {
      if (section) {
        after.current = to;
        eject();
        return;
      }
      setInspect(null);
      setPanel((p) => (p === to ? null : to));
    },
    [section, eject],
  );
  const leave = useCallback(() => {
    setInspect(null);
    setPanel(null);
  }, []);

  const reading = !!section;
  const idle = !reading && !panel && !loading;
  // The room softens while you watch or stand somewhere, like the 3D one.
  const soft = reading || (!!panel && panel !== 'records');
  const label = (id: SectionId) => vocab.sections[id];

  return (
    <div
      id={hidden ? undefined : 'main-content'}
      inert={hidden}
      aria-hidden={hidden || undefined}
      className="couch2d relative h-dvh overflow-hidden"
      // Room the turntable's now-playing bar takes along the bottom.
      style={{ '--juke-bar': docked ? '3.5rem' : '0px' } as React.CSSProperties}
      data-store2d={reading ? 'watching' : loading ? 'loading' : panel ?? 'couch'}
    >
      <motion.div
        aria-hidden="true"
        className="couch-room"
        animate={{ filter: soft ? 'blur(3px) brightness(0.6)' : 'blur(0px) brightness(1)' }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <div className="couch-wall" />
        <div className="couch-tube" />
        <div className="couch-window">
          {covered ? null : (
            <CafeWindow>
              <Alley />
            </CafeWindow>
          )}
          <div className="couch-bar v" />
          <div className="couch-bar h" />
        </div>
        <div className="couch-sill" />
        <div className="couch-clock">
          <i className="couch-hand h" />
          <i className="couch-hand m" />
        </div>

        {/* The shelves: one bay per genre, each with its sign */}
        <div className="couch-shelves">
          {CATEGORY_ORDER.map((c) => (
            <button key={c} type="button" tabIndex={-1} className="couch-bay" style={{ '--genre': GENRE_COLOR[c] } as React.CSSProperties} onClick={() => idle && open(c)}>
              <span className="couch-sign">{vocab.categories[c]}</span>
            </button>
          ))}
        </div>

        <button type="button" tabIndex={-1} className="couch-arcade" onClick={() => idle && open('arcade')}>
          <span className="couch-marquee">Arcade</span>
          <span className="couch-arcade-screen" />
          <span className="couch-arcade-panel" />
        </button>

        {/* The TV on its stand, the VCR on the shelf under it */}
        <div className="couch-stand">
          <div className="couch-tv">
            <div className="couch-screen" data-on={reading || loading ? 'yes' : 'no'} />
            <div className="couch-knobs">
              <i />
              <i />
            </div>
          </div>
          <div className="couch-vcr">
            <span className="couch-slot" />
            <span className="couch-led">{reading ? 'PLAY' : '12:00'}</span>
            <AnimatePresence>
              {loading && (
                <motion.span
                  key={loading}
                  className="couch-flying"
                  style={{ '--tape': PICKS.find((p) => p.id === loading)!.bg } as React.CSSProperties}
                  initial={{ opacity: 0, y: '-260%', rotate: -12, scale: 1.25 }}
                  animate={{ opacity: [0, 1, 1, 0], y: ['-260%', '-120%', '-10%', '0%'], rotate: [-12, -3, 0, 0], scale: [1.25, 1.05, 1, 0.96] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: LOAD_MS / 1000, times: [0, 0.35, 0.75, 1], ease: 'easeInOut' }}
                />
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Staff Picks: the section tapes, face out */}
        <div className="couch-rack">
          <span className="couch-rack-sign">Staff Picks</span>
          {PICKS.map((p) => (
            <button
              key={p.id}
              type="button"
              tabIndex={-1}
              className="couch-tape"
              data-out={loading === p.id || section === p.id ? 'yes' : undefined}
              style={{ '--tape': p.bg } as React.CSSProperties}
              onClick={() => idle && play(p.id)}
            >
              <span>{label(p.id)}</span>
            </button>
          ))}
        </div>

        <button type="button" tabIndex={-1} className="couch-records" onClick={() => idle && open('records')} data-spinning={spinning ? 'yes' : undefined}>
          <span className="couch-platter" />
          <span className="couch-crate" />
        </button>

        <div className="couch-table">
          <Popcorn />
          <Seasonal />
        </div>
        <Umbrella />
        <div className="couch-night" />
      </motion.div>

      {/* On the couch: who runs the shop, and what to watch */}
      <AnimatePresence>
        {!reading && !panel && (
          <motion.div
            key="hello"
            className="couch-hello"
            initial={false}
            animate={{ opacity: loading ? 0.35 : 1, y: 0 }}
            exit={{ opacity: 0, y: -12, transition: { duration: 0.3 } }}
            inert={!idle}
          >
            <p className="inline-block -rotate-2 bg-[#d1a447] px-2 py-0.5 text-[0.7rem] font-black uppercase tracking-[0.25em] text-[#2a1d16]">Now showing</p>
            <h1 className="couch-name mt-3 text-4xl font-black uppercase leading-none sm:text-6xl">{catalog.about.name}</h1>
            <p className="couch-headline mt-2 text-base sm:text-lg">{catalog.about.headline}</p>

            <nav aria-label="Staff Picks" className="mt-5">
              <p className="mb-2 inline-block rotate-1 bg-[#2a1d16] px-2 py-0.5 text-[0.7rem] font-black uppercase tracking-[0.25em] text-[#efe6d2]">Staff Picks · play a tape</p>
              <ul className="flex flex-wrap gap-2">
                {PICKS.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => play(s.id)}
                      className="rounded-sm border-2 border-[#2a1d16] px-3 py-1.5 text-sm font-black uppercase tracking-wide text-[#2a1d16] shadow-[0_2px_0_rgba(42,29,22,0.6),0_6px_14px_rgba(0,0,0,0.28)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      style={{ background: s.bg }}
                    >
                      {label(s.id)}
                    </button>
                  </li>
                ))}
              </ul>
              <ul className="mt-3 flex flex-wrap gap-2" aria-label="Aisles">
                {CATEGORY_ORDER.map((c) => (
                  <li key={c}>
                    <button
                      type="button"
                      onClick={() => open(c)}
                      className="rounded-full border-2 bg-[#2a1d16]/80 px-3 py-1 text-sm font-bold text-[#efe6d2] backdrop-blur transition-colors hover:bg-[#2a1d16] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      style={{ borderColor: GENRE_COLOR[c] }}
                    >
                      {vocab.categories[c]}
                    </button>
                  </li>
                ))}
              </ul>
              <ul className="mt-2 flex flex-wrap gap-2" aria-label="Around the shop">
                {AROUND.map(({ id, label: name, icon: Icon }) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => open(id)}
                      className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#efe6d2]/40 bg-[#2a1d16]/80 px-3 py-1 text-sm font-bold text-[#efe6d2] backdrop-blur transition-colors hover:border-[#efe6d2] hover:bg-[#2a1d16] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <Icon size={14} aria-hidden="true" />
                      {name}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Playing: the tape on the TV, clear of the turntable's now-playing bar */}
      {section && (
        <div className="couch-reader">
          <h1 className="sr-only">
            {label(section)} · {catalog.about.name}
          </h1>
          <Crt section={section} project={project} on={!ejecting} onProject={onProject} onChange={(id) => router.push(hrefOf(id), { scroll: false })} onEject={eject} onGone={gone} onGo={open} />
        </div>
      )}

      {/* An aisle or the counter: kept clear of the turntable's bar (or its put-away button), so the way back stays in reach */}
      {(isAisle(panel) || panel === 'counter') && (
        <div className="couch-panel">
          {isAisle(panel) && <AisleUi aisle={panel} inspect={inspect} onInspect={setInspect} onPlay={(slug) => play('projects', slug)} onCouch={leave} />}
          {panel === 'counter' && <Membership onLeave={leave} />}
        </div>
      )}

      <StoreTopBar
        current={section}
        onPlay={(id) => play(id)}
        onCorner={open}
        corner={panel === 'records' || panel === 'arcade' ? panel : null}
        onHome={() => {
          leave();
          if (section) eject();
        }}
      />

      {mounted && !covered && (
        <JukeboxPlayer
          name="Turntable"
          open={panel === 'records'}
          autoStart
          indoors
          soundOn={soundOn}
          onPlaying={setSpinning}
          onLeave={leave}
          onDock={setDocked}
        />
      )}
      <ArcadeCabinet trigger={false} open={panel === 'arcade'} onOpenChange={(o) => (o ? setPanel('arcade') : leave())} />

      {!covered && <div className="couch-fade" aria-hidden="true" />}
    </div>
  );
}

/** Across the alley: a brick wall, a window lit at night, a drainpipe. */
function Alley() {
  return (
    <div className="couch-alley">
      <span className="couch-alley-window" />
      <span className="couch-pipe" />
    </div>
  );
}

/** A bowl of popcorn on the coffee table. */
function Popcorn() {
  return (
    <svg className="couch-popcorn" viewBox="0 0 120 90" aria-hidden="true">
      <g fill="#f6ecd0" stroke="#e0c890" strokeWidth="1.5">
        <circle cx="34" cy="38" r="11" />
        <circle cx="52" cy="30" r="12" />
        <circle cx="70" cy="33" r="11" />
        <circle cx="86" cy="40" r="10" />
        <circle cx="46" cy="44" r="10" />
        <circle cx="64" cy="44" r="11" />
        <circle cx="60" cy="24" r="9" />
      </g>
      <path d="M18 46h84l-10 36a8 8 0 0 1-8 6H36a8 8 0 0 1-8-6z" fill="#b5615a" />
      <path d="M26 54h68M30 68h60" stroke="#efe6d2" strokeWidth="5" opacity="0.85" />
    </svg>
  );
}

/** The season's thing on the coffee table; CSS shows the one for data-season. */
function Seasonal() {
  return (
    <div className="couch-season">
      {/* Spring: a jar of blossom */}
      <svg data-for="spring" aria-hidden="true" viewBox="0 0 80 110">
        <g stroke="#6b5a3a" strokeWidth="2" fill="none">
          <path d="M40 70C38 50 30 36 22 26M40 70c2-22 8-34 18-44M40 70V22" />
        </g>
        <g fill="#f1c6cf">
          <circle cx="22" cy="24" r="7" />
          <circle cx="58" cy="25" r="7" />
          <circle cx="40" cy="18" r="7" />
          <circle cx="30" cy="38" r="5" />
          <circle cx="52" cy="40" r="5" />
        </g>
        <path d="M24 68h32l-4 36H28z" fill="#bcd3d0" opacity="0.85" />
      </svg>
      {/* Summer: iced tea with a straw */}
      <svg data-for="summer" aria-hidden="true" viewBox="0 0 80 110">
        <path d="M46 14l-6 50" stroke="#c0703f" strokeWidth="4" />
        <path d="M20 40h40l-5 64H25z" fill="#d79a52" opacity="0.9" />
        <path d="M20 40h40l-1 10H21z" fill="#efe6d2" opacity="0.7" />
        <rect x="28" y="54" width="10" height="10" fill="#f6efe2" opacity="0.6" />
        <rect x="42" y="64" width="9" height="9" fill="#f6efe2" opacity="0.55" />
        <circle cx="58" cy="42" r="8" fill="#e6c84f" />
      </svg>
      {/* Autumn: a small pumpkin */}
      <svg data-for="autumn" aria-hidden="true" viewBox="0 0 80 110">
        <path d="M40 46c2-10 6-14 12-16" stroke="#4f6b3a" strokeWidth="4" fill="none" />
        <ellipse cx="40" cy="78" rx="32" ry="26" fill="#c0703f" />
        <ellipse cx="40" cy="78" rx="14" ry="26" fill="#cf7f46" />
        <path d="M26 56c-6 12-6 32 0 44M54 56c6 12 6 32 0 44" stroke="#a65a30" strokeWidth="2" fill="none" />
      </svg>
      {/* Winter: a steaming mug */}
      <svg data-for="winter" aria-hidden="true" viewBox="0 0 80 110">
        <g className="couch-steam">
          <path d="M30 44c-5-7 5-12 0-20" />
          <path d="M42 42c-5-7 5-12 0-20" />
        </g>
        <path d="M16 54h44v40a8 8 0 0 1-8 8H24a8 8 0 0 1-8-8z" fill="#a6463a" />
        <path d="M60 62c12 0 12 22 0 22" stroke="#a6463a" strokeWidth="6" fill="none" />
        <ellipse cx="38" cy="54" rx="22" ry="5" fill="#4a2a1a" />
      </svg>
    </div>
  );
}

/** Left by the TV stand on a wet day, dripping onto the floor. */
function Umbrella() {
  return (
    <svg className="couch-umbrella" viewBox="0 0 60 150" aria-hidden="true">
      <ellipse cx="30" cy="144" rx="26" ry="5" fill="#5f5650" opacity="0.6" />
      <path d="M30 6v120c0 10 12 10 12 0" stroke="#2a1d16" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M30 14C22 40 18 80 24 118h12c6-38 2-78-6-104z" fill="#5f8f88" />
      <path d="M30 14c-2 30-2 70 0 104" stroke="#4a7069" strokeWidth="2" fill="none" />
      <circle className="couch-drip" cx="28" cy="122" r="2.2" fill="#b8c4d2" />
    </svg>
  );
}
