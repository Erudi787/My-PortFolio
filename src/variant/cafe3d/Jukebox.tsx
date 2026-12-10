'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { Music2, Pause, Play, Shuffle } from 'lucide-react';
import { JUKEBOX } from './room-data';
import playlist from './playlist.json';

// The jukebox on the left wall. Walk to it to put a song on: it picks a random
// track from the playlist (Spotify's embed has no shuffle of its own) and
// moves on to another random one when a track ends. The music keeps playing
// after you walk away, under a quieter room (see ambience.duck).

type Track = { uri: string; title: string; artist: string };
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

interface EmbedController {
  loadUri: (uri: string) => void;
  play: () => void;
  pause: () => void;
  resume: () => void;
  togglePlay: () => void;
  destroy: () => void;
  addListener: (event: string, cb: (e: { data: { isPaused: boolean; position: number; duration: number } }) => void) => void;
}
interface EmbedApi {
  createController: (el: HTMLElement, opts: { uri: string; width: string | number; height: number }, cb: (c: EmbedController) => void) => void;
}

// Spotify's iFrame API script, loaded the first time you walk to the jukebox.
let apiPromise: Promise<EmbedApi> | null = null;
function loadApi(): Promise<EmbedApi> {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve) => {
    const w = window as unknown as { onSpotifyIframeApiReady?: (api: EmbedApi) => void };
    w.onSpotifyIframeApiReady = resolve;
    const s = document.createElement('script');
    s.src = 'https://open.spotify.com/embed/iframe-api/v1';
    s.async = true;
    document.body.appendChild(s);
  });
  return apiPromise;
}

/** A random track, not one of the last few played. */
function pick(recent: string[]): Track {
  const pool = TRACKS.filter((t) => !recent.includes(t.uri));
  const from = pool.length ? pool : TRACKS;
  return from[Math.floor(Math.random() * from.length)];
}

export function JukeboxPlayer({
  open,
  autoStart,
  soundOn,
  onLeave,
  onPlaying,
}: {
  /** You are standing at the jukebox: the player is shown. */
  open: boolean;
  /** You have come in: start a song (on the first tap or key, if the browser needs one). */
  autoStart: boolean;
  soundOn: boolean;
  onLeave: () => void;
  onPlaying: (playing: boolean) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const ctrl = useRef<EmbedController | null>(null);
  const recent = useRef<string[]>([]);
  const ended = useRef(false);
  const last = useRef({ position: 0, duration: 0 });
  const [track, setTrack] = useState<Track>(() => pick([]));
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const onPlayingRef = useRef(onPlaying);
  onPlayingRef.current = onPlaying;
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;
  // A change of track is in flight: further clicks and end-of-track checks wait
  // until the new one reports that it is playing (or a few seconds pass).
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

  const play = (t: Track) => {
    if (switchingRef.current || !ctrl.current) return;
    switchingRef.current = true;
    setSwitching(true);
    window.clearTimeout(switchTimer.current);
    switchTimer.current = window.setTimeout(settle, 6000);
    recent.current = [t.uri, ...recent.current].slice(0, Math.min(6, TRACKS.length - 1));
    ended.current = false;
    last.current = { position: 0, duration: 0 };
    setTrack(t);
    ctrl.current.loadUri(t.uri);
    ctrl.current.play();
  };

  /** First song of the visit. If the browser refuses to play without a tap, try again on the next one. */
  const start = () => {
    const c = ctrl.current;
    if (started.current || !c || !soundRef.current) return;
    started.current = true;
    c.play();
    window.clearTimeout(startTimer.current);
    startTimer.current = window.setTimeout(() => {
      if (!last.current.duration || !playingRef.current) started.current = false;
    }, 3000);
  };
  const startRef = useRef(start);
  startRef.current = start;
  const playingRef = useRef(false);
  const playRef = useRef(play);
  playRef.current = play;

  // Build the embed once; it stays alive (and playing) while you walk around.
  useEffect(() => {
    const el = document.createElement('div');
    host.current?.appendChild(el);
    let dead = false;
    const first = track;
    recent.current = [first.uri];
    void loadApi().then((api) => {
      if (dead) return;
      api.createController(el, { uri: first.uri, width: '100%', height: 152 }, (c) => {
        if (dead) {
          c.destroy();
          return;
        }
        ctrl.current = c;
        c.addListener('ready', () => setReady(true));
        c.addListener('playback_update', (e) => {
          const { isPaused, position, duration } = e.data;
          setPlaying(!isPaused);
          playingRef.current = !isPaused;
          onPlayingRef.current(!isPaused);
          if (!isPaused) started.current = true;
          // The new track is under way: the change is done.
          if (switchingRef.current) {
            if (!isPaused && position < 5000) settle();
            last.current = { position, duration };
            return;
          }
          // A track has finished: on to another random one.
          const atEnd = duration > 0 && position >= duration - 700;
          const wrapped = isPaused && position === 0 && last.current.duration > 0 && last.current.position >= last.current.duration - 1500;
          if (!ended.current && (atEnd || wrapped)) {
            ended.current = true;
            playRef.current(pick(recent.current));
          }
          last.current = { position, duration };
        });
      });
    });
    return () => {
      dead = true;
      window.clearTimeout(switchTimer.current);
      window.clearTimeout(startTimer.current);
      ctrl.current?.destroy();
      ctrl.current = null;
      onPlayingRef.current(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- build the player once
  }, []);

  // Sound off for the site: the jukebox stops too.
  useEffect(() => {
    if (!soundOn) ctrl.current?.pause();
  }, [soundOn]);

  // Coming in: a song is already on. Browsers only allow sound after the
  // visitor has tapped or pressed a key on the page; if they have (the way in
  // from the home page is a click), it starts now, otherwise on the first one.
  useEffect(() => {
    if (!autoStart || !ready || !soundOn) return;
    const active = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive;
    if (active) startRef.current();
    const onGesture = () => startRef.current();
    window.addEventListener('pointerdown', onGesture);
    window.addEventListener('keydown', onGesture);
    return () => {
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
    };
  }, [autoStart, ready, soundOn]);

  // Esc steps away.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onLeave();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onLeave]);

  const btn =
    'inline-flex items-center gap-1.5 rounded-full border border-amber-100/40 px-3 py-1.5 text-sm text-amber-50 transition-colors hover:bg-amber-50/10 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-50';

  return (
    <>
      {/* At the jukebox: what is on, a shuffle, and Spotify's own player */}
      <section
        aria-label="Jukebox"
        aria-hidden={!open}
        inert={!open}
        className="absolute bottom-3 left-1/2 w-[min(26rem,calc(100vw-1.5rem))] -translate-x-1/2 rounded-2xl border border-amber-100/25 bg-[rgba(30,14,8,0.88)] p-4 text-amber-50 shadow-2xl backdrop-blur-lg sm:bottom-6 md:left-auto md:right-6 md:translate-x-0"
        style={{ opacity: open ? 1 : 0, pointerEvents: open ? 'auto' : 'none', transition: 'opacity 0.5s ease' }}
      >
        <p className="font-serif text-xs uppercase tracking-[0.3em] text-amber-100/70">Jukebox</p>
        <p className="mt-1 truncate font-serif text-xl" aria-live="polite">{track.title}</p>
        <p className="truncate text-sm text-amber-50/70">{track.artist}</p>
        <div className="mb-3 mt-3 flex flex-wrap items-center gap-2">
          <button type="button" className={btn} disabled={!ready} onClick={() => ctrl.current?.togglePlay()}>
            {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <button type="button" className={btn} disabled={!ready || switching} onClick={() => play(pick(recent.current))}>
            <Shuffle size={14} aria-hidden="true" />
            Another song
          </button>
          <button type="button" onClick={onLeave} className="ml-auto rounded-full px-2 font-serif text-sm italic text-amber-50 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-white">
            Step away
          </button>
        </div>
        <div ref={host} className="overflow-hidden rounded-xl" style={{ minHeight: 152 }} />
        <p className="mt-2 text-[11px] text-amber-50/50">Plays through Spotify. Without a Spotify login you hear 30-second previews.</p>
      </section>

      {/* Walked away with a song on: a small note of what is playing */}
      {!open && playing && (
        <div className="absolute left-3 top-16 flex max-w-[min(20rem,calc(100vw-1.5rem))] items-center gap-2 rounded-full border border-white/15 bg-black/50 py-1 pl-3 pr-1 text-xs text-white/85 backdrop-blur sm:left-5">
          <Music2 size={13} aria-hidden="true" className="shrink-0 text-amber-200" />
          <span className="truncate">
            {track.title} <span className="text-white/55">· {track.artist}</span>
          </span>
          <button type="button" aria-label="Pause the jukebox" onClick={() => ctrl.current?.pause()} className="shrink-0 rounded-full p-1.5 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white">
            <Pause size={12} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
