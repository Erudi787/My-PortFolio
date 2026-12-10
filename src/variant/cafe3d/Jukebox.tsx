'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { EyeOff, Music2, Pause, Play, Shuffle } from 'lucide-react';
import { JUKEBOX } from './room-data';
import playlist from './playlist.json';

// The jukebox on the left wall. It plays the YouTube playlist in a random
// order (see scripts/sync-playlist.mjs for the list), starting on the doorstep.
//
// YouTube's rules for embedded players shape the rest: the player stays on
// screen while it plays (at least 200 x 200 px, nothing drawn over it), and it
// only starts by itself once it is in view. So walking away from the jukebox
// docks the player in a corner instead of hiding it, and "Hide" pauses it.
// https://developers.google.com/youtube/terms/required-minimum-functionality

type Track = { id: string; title: string; artist: string };
const TRACKS: Track[] = playlist.tracks;

/* ------------------------------------------------------------------ model */

/**
 * Arched cabinet, neon tubes, a record turning behind the glass while it plays.
 * No light of its own (an extra light costs every lit surface in the room);
 * the tubes glow through bloom.
 */
export function JukeboxModel({ playing }: { playing: boolean }) {
  const disc = useRef<THREE.Mesh>(null);
  const tubes = useRef<THREE.MeshStandardMaterial[]>([]);
  const spin = useRef(0);
  const grille = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 96;
    const g = c.getContext('2d')!;
    g.fillStyle = '#2a120c';
    g.fillRect(0, 0, 128, 96);
    g.strokeStyle = '#c9a25a';
    g.lineWidth = 3;
    for (let x = 10; x < 128; x += 12) {
      g.beginPath();
      g.moveTo(x, 6);
      g.lineTo(x, 90);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  useFrame(({ clock }, dt) => {
    // Spin up and run down like a turntable.
    spin.current += ((playing ? 1 : 0) - spin.current) * Math.min(dt * 1.5, 1);
    if (disc.current) disc.current.rotation.z -= dt * 3.5 * spin.current;
    const t = clock.elapsedTime;
    const pulse = playing ? 0.75 + 0.25 * Math.sin(t * 2.2) : 0.45;
    tubes.current.forEach((m, i) => {
      if (!m) return;
      // The tubes drift through warm colours while music plays.
      const hue = playing ? (0.02 + 0.06 * Math.sin(t * 0.4 + i * 1.3) + 1) % 1 : 0.07;
      m.emissive.setHSL(hue, 0.95, 0.55);
      m.emissiveIntensity = 2.2 * pulse;
    });
  });

  const tube = (i: number) => (m: THREE.MeshStandardMaterial | null) => {
    if (m) tubes.current[i] = m;
  };

  return (
    <group position={[JUKEBOX.x, 0, JUKEBOX.z]} rotation={[0, Math.PI / 2, 0]}>
      {/* Body and arched top */}
      <RoundedBox args={[0.74, 1.05, 0.5]} radius={0.04} smoothness={3} position={[0, 0.525, 0]} receiveShadow>
        <meshStandardMaterial color="#5b2a17" roughness={0.45} />
      </RoundedBox>
      <mesh position={[0, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.37, 0.37, 0.5, 32, 1, false, -Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color="#6b3420" roughness={0.45} />
      </mesh>
      {/* Neon tubes up the sides and over the arch */}
      {[-0.33, 0.33].map((x, i) => (
        <mesh key={x} position={[x, 0.6, 0.255]}>
          <capsuleGeometry args={[0.022, 0.86, 4, 10]} />
          <meshStandardMaterial ref={tube(i)} color="#2a0a04" emissive="#ff8a3d" emissiveIntensity={1.5} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 1.05, 0.255]}>
        <torusGeometry args={[0.33, 0.022, 10, 40, Math.PI]} />
        <meshStandardMaterial ref={tube(2)} color="#2a0a04" emissive="#ff8a3d" emissiveIntensity={1.5} toneMapped={false} />
      </mesh>
      {/* Window with the record turning behind it */}
      <mesh position={[0, 1.02, 0.252]}>
        <circleGeometry args={[0.27, 40, 0, Math.PI]} />
        <meshStandardMaterial color="#120806" roughness={0.2} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.82, 0.252]}>
        <planeGeometry args={[0.54, 0.4]} />
        <meshStandardMaterial color="#120806" roughness={0.2} metalness={0.3} />
      </mesh>
      <mesh ref={disc} position={[0, 0.92, 0.258]}>
        <circleGeometry args={[0.17, 40]} />
        <meshStandardMaterial color="#0b0b0b" roughness={0.55} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.92, 0.26]}>
        <circleGeometry args={[0.055, 24]} />
        <meshStandardMaterial color="#d9452e" roughness={0.6} />
      </mesh>
      {/* Selector strip and the speaker grille */}
      <mesh position={[0, 0.6, 0.252]}>
        <planeGeometry args={[0.54, 0.06]} />
        <meshStandardMaterial color="#f3e3bf" emissive="#f3d9a0" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0, 0.33, 0.252]}>
        <planeGeometry args={[0.54, 0.38]} />
        <meshStandardMaterial map={grille} roughness={0.6} metalness={0.2} />
      </mesh>
    </group>
  );
}


/* ----------------------------------------------------------------- player */

// The few parts of the YouTube IFrame Player API used here.
interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  loadVideoById: (id: string) => void;
  setVolume: (volume: number) => void;
  destroy: () => void;
}
interface YTEvent {
  data: number;
}
interface YTApi {
  Player: new (
    el: HTMLElement,
    opts: {
      host?: string;
      width: string;
      height: string;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events: { onReady: () => void; onStateChange: (e: YTEvent) => void; onError: (e: YTEvent) => void };
    },
  ) => YTPlayer;
}
const PLAYING = 1;
const ENDED = 0;

// YouTube's player script, loaded once when you come in.
let apiPromise: Promise<YTApi> | null = null;
function loadApi(): Promise<YTApi> {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve) => {
    const w = window as unknown as { YT?: YTApi & { loaded?: number }; onYouTubeIframeAPIReady?: () => void };
    if (w.YT?.loaded) return resolve(w.YT);
    w.onYouTubeIframeAPIReady = () => resolve(w.YT!);
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    document.body.appendChild(s);
  });
  return apiPromise;
}

/** A random track: not one of the last few played, nor one that would not play. */
function pick(recent: string[], bad: Set<string>): Track | null {
  const ok = TRACKS.filter((t) => !bad.has(t.id));
  if (!ok.length) return null;
  const fresh = ok.filter((t) => !recent.includes(t.id));
  const from = fresh.length ? fresh : ok;
  return from[Math.floor(Math.random() * from.length)];
}

export function JukeboxPlayer({
  open,
  autoStart,
  indoors,
  soundOn,
  onLeave,
  onPlaying,
}: {
  /** You are standing at the jukebox: the full player is shown. */
  open: boolean;
  /** From the doorstep on: the player sits in its corner and a song starts (on the first tap or key, if the browser needs one). */
  autoStart: boolean;
  /** Inside the cafe. Out on the doorstep the music is quieter, as if through the door. */
  indoors: boolean;
  soundOn: boolean;
  onLeave: () => void;
  onPlaying: (playing: boolean) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const recent = useRef<string[]>([]);
  const bad = useRef(new Set<string>());
  const [track, setTrack] = useState<Track | null>(() => pick([], bad.current));
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  // The docked player is put away. Small screens start with it put away (a
  // 200 px player would cover the menu); a tap on "Jukebox" brings it back.
  const [tucked, setTucked] = useState(() => window.matchMedia('(max-width: 639px)').matches);
  const shown = open || (autoStart && !tucked);
  const docked = !open && shown;

  const onPlayingRef = useRef(onPlaying);
  onPlayingRef.current = onPlaying;
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;
  const shownRef = useRef(shown);
  shownRef.current = shown;
  const playingRef = useRef(false);

  // A change of track is in flight: further clicks wait until the new one
  // plays (or a few seconds pass).
  const [switching, setSwitching] = useState(false);
  const switchingRef = useRef(false);
  const switchTimer = useRef(0);
  const settle = () => {
    switchingRef.current = false;
    setSwitching(false);
    window.clearTimeout(switchTimer.current);
  };
  const started = useRef(false);
  const startTimer = useRef(0);

  const play = (t: Track | null, force = false) => {
    if (!t || !player.current || (switchingRef.current && !force)) return;
    switchingRef.current = true;
    setSwitching(true);
    window.clearTimeout(switchTimer.current);
    switchTimer.current = window.setTimeout(settle, 8000);
    recent.current = [t.id, ...recent.current].slice(0, Math.min(6, TRACKS.length - 1));
    setTrack(t);
    player.current.loadVideoById(t.id);
  };
  const playRef = useRef(play);
  playRef.current = play;

  /** First song of the visit. If the browser refuses to play without a tap, try again on the next one. */
  const start = () => {
    const p = player.current;
    if (started.current || !p || !soundRef.current || !shownRef.current) return;
    started.current = true;
    p.playVideo();
    window.clearTimeout(startTimer.current);
    startTimer.current = window.setTimeout(() => {
      if (!playingRef.current) started.current = false;
    }, 3000);
  };
  const startRef = useRef(start);
  startRef.current = start;

  const setIsPlaying = (on: boolean) => {
    if (playingRef.current === on) return;
    playingRef.current = on;
    setPlaying(on);
    onPlayingRef.current(on);
  };

  // Build the player once; it stays alive (and playing) while you walk around.
  useEffect(() => {
    const el = document.createElement('div');
    host.current?.appendChild(el);
    let dead = false;
    const first = track;
    if (!first) return;
    recent.current = [first.id];
    void loadApi().then((YT) => {
      if (dead) return;
      player.current = new YT.Player(el, {
        // The privacy-enhanced host: no YouTube cookies until a video plays.
        host: 'https://www.youtube-nocookie.com',
        width: '100%',
        height: '100%',
        videoId: first.id,
        playerVars: { playsinline: 1, rel: 0, iv_load_policy: 3, origin: window.location.origin },
        events: {
          onReady: () => {
            if (!dead) setReady(true);
          },
          onStateChange: ({ data }) => {
            if (data === PLAYING) {
              started.current = true;
              if (switchingRef.current) settle();
              setIsPlaying(true);
            } else if (data === ENDED) {
              setIsPlaying(false);
              playRef.current(pick(recent.current, bad.current));
            } else if (data !== 3) {
              // Paused, cued or unstarted (3 is buffering: no change).
              setIsPlaying(false);
            }
          },
          // Removed, private, or not allowed in other sites: skip it for this visit.
          onError: () => {
            const id = recent.current[0];
            if (id) bad.current.add(id);
            setIsPlaying(false);
            playRef.current(pick(recent.current, bad.current), true);
          },
        },
      });
    });
    return () => {
      dead = true;
      window.clearTimeout(switchTimer.current);
      window.clearTimeout(startTimer.current);
      player.current?.destroy();
      player.current = null;
      onPlayingRef.current(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- build the player once
  }, []);

  // Sound off for the site, or the player put away: the music stops too.
  useEffect(() => {
    if (!soundOn || !shown) player.current?.pauseVideo();
  }, [soundOn, shown]);

  // On the doorstep: a song goes on. Browsers only allow sound after the visitor has
  // tapped or pressed a key on the page; if they have (the way in from the
  // home page is a click), it starts now, otherwise on the first one.
  useEffect(() => {
    if (!autoStart || !ready || !soundOn || !shown) return;
    const active = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive;
    if (active) startRef.current();
    const onGesture = () => startRef.current();
    window.addEventListener('pointerdown', onGesture);
    window.addEventListener('keydown', onGesture);
    return () => {
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
    };
  }, [autoStart, ready, soundOn, shown]);

  // Esc steps away.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onLeave();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onLeave]);

  // Muffled on the doorstep, up to full as you step in (eased over a second
  // or so, like the door swinging open).
  const volume = useRef(-1);
  useEffect(() => {
    const p = player.current;
    if (!ready || !p) return;
    const target = indoors ? 100 : 35;
    if (volume.current < 0) {
      volume.current = target;
      p.setVolume(target);
      return;
    }
    const id = window.setInterval(() => {
      const v = volume.current;
      const next = Math.abs(target - v) <= 5 ? target : v + Math.sign(target - v) * 5;
      volume.current = next;
      player.current?.setVolume(next);
      if (next === target) window.clearInterval(id);
    }, 70);
    return () => window.clearInterval(id);
  }, [indoors, ready]);

  // At the jukebox you are choosing to play, so it shows even if it was put away.
  useEffect(() => {
    if (open) setTucked(false);
  }, [open]);

  const toggle = () => (playing ? player.current?.pauseVideo() : player.current?.playVideo());
  const another = () => play(pick(recent.current, bad.current));

  const btn =
    'inline-flex items-center gap-1.5 rounded-full border border-amber-100/40 px-3 py-1.5 text-sm text-amber-50 transition-colors hover:bg-amber-50/10 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-50';
  const iconBtn =
    'shrink-0 rounded-full p-1.5 text-amber-50 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-50';
  const watch = track ? `https://www.youtube.com/watch?v=${track.id}&list=${playlist.playlist}` : undefined;

  return (
    <>
      {/* One player, always in the same element so it keeps playing: the full
          jukebox when you stand at it, a docked corner card when you walk away. */}
      <section
        aria-label="Jukebox"
        aria-hidden={!shown}
        inert={!shown}
        className={
          open
            ? 'absolute bottom-3 left-1/2 w-[min(26rem,calc(100vw-1.5rem))] -translate-x-1/2 rounded-2xl border border-amber-100/25 bg-[rgba(30,14,8,0.88)] p-4 text-amber-50 shadow-2xl backdrop-blur-lg sm:bottom-6 md:left-auto md:right-6 md:translate-x-0'
            : // Phones: top right, clear of the menu at the bottom.
              'absolute right-3 top-16 w-[200px] sm:right-auto sm:top-auto overflow-hidden rounded-xl border border-amber-100/25 bg-[rgba(30,14,8,0.9)] text-amber-50 shadow-2xl backdrop-blur-lg sm:bottom-5 sm:left-5'
        }
        style={{ visibility: shown ? 'visible' : 'hidden' }}
      >
        {open && (
          <>
            <p className="font-serif text-xs uppercase tracking-[0.3em] text-amber-100/70">Jukebox</p>
            <p className="mt-1 truncate font-serif text-xl" aria-live="polite">{track?.title}</p>
            <p className="truncate text-sm text-amber-50/70">{track?.artist}</p>
            <div className="mb-3 mt-3 flex flex-wrap items-center gap-2">
              <button type="button" className={btn} disabled={!ready} onClick={toggle}>
                {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
                {playing ? 'Pause' : 'Play'}
              </button>
              <button type="button" className={btn} disabled={!ready || switching} onClick={another}>
                <Shuffle size={14} aria-hidden="true" />
                Another song
              </button>
              <button type="button" onClick={onLeave} className="ml-auto rounded-full px-2 font-serif text-sm italic text-amber-50 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-white">
                Step away
              </button>
            </div>
          </>
        )}
        {/* YouTube's player: at least 200 x 200, and nothing laid over it */}
        <div
          ref={host}
          className={open ? 'aspect-video min-h-[200px] w-full overflow-hidden rounded-xl bg-black' : 'h-[200px] w-[200px] bg-black'}
        />
        {open ? (
          <p className="mt-2 text-[11px] text-amber-50/50">
            Plays from YouTube. Songs belong to their artists;{' '}
            <a href={watch} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-amber-50/80">
              open this one on YouTube
            </a>
            .
          </p>
        ) : (
          <div className="flex items-center gap-1 py-1 pl-2.5 pr-1">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs">{track?.title}</p>
              <p className="truncate text-[11px] text-amber-50/60">{track?.artist}</p>
            </div>
            <button type="button" aria-label={playing ? 'Pause the jukebox' : 'Play the jukebox'} disabled={!ready} onClick={toggle} className={iconBtn}>
              {playing ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
            </button>
            <button type="button" aria-label="Another song" disabled={!ready || switching} onClick={another} className={iconBtn}>
              <Shuffle size={13} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Hide the jukebox (stops the music)" onClick={() => setTucked(true)} className={iconBtn}>
              <EyeOff size={13} aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {/* Put away: a small button to bring it back (and the music with it) */}
      {autoStart && !open && tucked && (
        <button
          type="button"
          onClick={() => {
            setTucked(false);
            if (soundOn) {
              started.current = true;
              player.current?.playVideo();
            }
          }}
          className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-1.5 text-xs text-white/85 backdrop-blur hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-white sm:bottom-5 sm:left-5"
        >
          <Music2 size={13} aria-hidden="true" className="text-amber-200" />
          Jukebox
        </button>
      )}
      {docked && <span className="sr-only" aria-live="polite">{playing && track ? `Now playing ${track.title} by ${track.artist}` : ''}</span>}
    </>
  );
}
