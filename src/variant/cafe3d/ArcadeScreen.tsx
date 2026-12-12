'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { Html } from '@react-three/drei';
import type { PacmanControls } from '@/components/PacmanGame';
import { ARCADE_SCREEN, ARCADE_SCREEN_POS } from './room-data';

// Pac-Man played on the cabinet's own screen. The game's DOM is laid onto the
// screen plane (drei <Html transform>), so keys, swipes, focus and the screen
// reader text all still work, and it sits in the room instead of over it.

const PacmanGame = dynamic(() => import('@/components/PacmanGame'), {
  ssr: false,
  loading: () => <p className="py-24 text-center font-mono text-xs uppercase tracking-[0.3em] text-white/70">Insert coin…</p>,
});

/** CSS width of the game on the screen; drei maps distanceFactor / 400 m to 1 px. */
const CONTENT_W = 340;

// Arcade colours for the game, which reads its palette from CSS variables.
const PALETTE = {
  '--primary': '50 100% 55%',
  '--foreground': '0 0% 96%',
  '--muted-foreground': '230 25% 70%',
  '--background': '232 60% 4%',
  '--border': '230 80% 55%',
  '--game-wall': '230 95% 60%',
} as React.CSSProperties;

/**
 * The game on a cabinet's screen. Defaults to the cafe's cabinet; the video
 * store passes its own screen's centre, turn and size.
 */
export function ArcadeScreen({
  playing,
  muted,
  controls,
  position = ARCADE_SCREEN_POS,
  rotation = [0, Math.PI / 2, 0],
  size = ARCADE_SCREEN,
}: {
  playing: boolean;
  muted: boolean;
  controls: React.MutableRefObject<PacmanControls | null>;
  position?: [number, number, number];
  rotation?: [number, number, number];
  size?: { w: number; h: number };
}) {
  if (!playing) return null;
  return (
    <Html transform position={position} rotation={rotation} distanceFactor={(400 * size.w) / CONTENT_W} zIndexRange={[10, 0]}>
      <div
        className="flex flex-col items-center justify-center overflow-hidden bg-[hsl(232_60%_4%)] px-3 py-3 text-white"
        style={{ ...PALETTE, width: CONTENT_W, height: (CONTENT_W * size.h) / size.w, boxShadow: 'inset 0 0 40px rgba(60,90,255,0.25)' }}
      >
        <PacmanGame cabinet cellSize={15} initialMuted={muted} controls={controls} />
      </div>
    </Html>
  );
}

const pad =
  'flex h-12 w-12 items-center justify-center rounded-full border border-white/30 bg-black/50 text-white/90 backdrop-blur active:bg-white/20';

/** Under the screen: how to play, a pad on touch screens, and the way back to your seat. */
export function ArcadePanel({ playing, controls, onLeave }: { playing: boolean; controls: React.MutableRefObject<PacmanControls | null>; onLeave: () => void }) {
  const [coarse, setCoarse] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const apply = () => setCoarse(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);
  // Esc steps away from the cabinet (Space pauses).
  useEffect(() => {
    if (!playing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onLeave();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playing, onLeave]);
  if (!playing) return null;
  const steer = (d: 'up' | 'down' | 'left' | 'right') => (e: React.PointerEvent) => {
    e.preventDefault();
    controls.current?.steer(d);
  };
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 px-4 pb-[calc(1rem+var(--juke-bar,0px))] sm:pb-[calc(1.5rem+var(--juke-bar,0px))]">
      {coarse && (
        <div className="pointer-events-auto grid grid-cols-3 grid-rows-3 gap-1.5" style={{ touchAction: 'none' }}>
          <span />
          <button type="button" aria-label="Up" className={pad} onPointerDown={steer('up')}>▲</button>
          <span />
          <button type="button" aria-label="Left" className={pad} onPointerDown={steer('left')}>◀</button>
          <button
            type="button"
            aria-label="Pause"
            className={pad}
            onPointerDown={(e) => {
              e.preventDefault();
              controls.current?.pause();
            }}
          >
            ❚❚
          </button>
          <button type="button" aria-label="Right" className={pad} onPointerDown={steer('right')}>▶</button>
          <span />
          <button type="button" aria-label="Down" className={pad} onPointerDown={steer('down')}>▼</button>
          <span />
        </div>
      )}
      <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-white/20 bg-black/55 px-4 py-2 text-sm text-white/85 backdrop-blur">
        <span className="hidden font-mono text-[11px] uppercase tracking-[0.2em] text-white/60 sm:inline">Arrows or WASD · Space pauses</span>
        <button type="button" onClick={onLeave} className="rounded-full px-2 font-serif italic text-amber-50 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-white">
          Step away{coarse ? '' : ' (Esc)'}
        </button>
      </div>
    </div>
  );
}
