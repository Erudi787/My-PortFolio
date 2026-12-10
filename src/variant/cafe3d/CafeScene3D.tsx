'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Sparkles } from '@react-three/drei';
import { Bloom, EffectComposer, N8AO, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import { RotateCcw } from 'lucide-react';
import { detectTier, type Tier } from '@/scene-core/three/capability';
import { ambience } from '@/scene-core/audio/AmbienceEngine';
import SoundToggle from '@/scene-core/audio/SoundToggle';
import { catalog } from '@/scene-core/content/catalog';
import { vocab } from '@/variant/vocab';
import { DOOR_LOOK, DOOR_OPEN_AT, DOOR_OPEN_FOR, HOLD_SECONDS, JOURNEY_SECONDS, LOOK_BEATS, PATH, START, WALK_SECONDS } from './room-data';
import MenuBook, { type BookState, CLOSED_BOOK, SECTIONS } from './MenuBook';
import Outside from './Outside';
import { preloadModels } from './Prop';
import Room from './Room';

// Start fetching the props as soon as this chunk loads.
preloadModels();

// Shared between the camera rig (inside the canvas) and the DOM overlay.
interface Journey {
  t: number;
  done: boolean;
  skip: boolean;
  /** False until the room's models and textures have loaded; the walk waits for it. */
  ready: boolean;
  /** One-shot beats, kept here so Replay can reset them. */
  chimed: boolean;
  arrived: boolean;
}

const UP = new THREE.Vector3(0, 1, 0);
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

interface RigRefs {
  journey: React.MutableRefObject<Journey>;
  door: React.MutableRefObject<number>;
  fade: React.MutableRefObject<HTMLDivElement | null>;
  title: React.MutableRefObject<HTMLDivElement | null>;
}

const smooth = (x: number) => {
  const c = Math.min(Math.max(x, 0), 1);
  return c * c * (3 - 2 * c);
};

function Rig({ refs, onArrive }: { refs: RigRefs; onArrive: () => void }) {
  const { journey, door, fade, title } = refs;
  const { camera } = useThree();
  // Window-level pointer: the overlays above the canvas would otherwise swallow it.
  const pointer = useRef({ x: 0, y: 0 }).current;
  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, [pointer]);
  const walk = useMemo(() => new THREE.CatmullRomCurve3(PATH.map((p) => new THREE.Vector3(...p))), []);
  const gaze = useMemo(() => new THREE.CatmullRomCurve3(LOOK_BEATS.map((p) => new THREE.Vector3(...p))), []);
  const start = useMemo(() => new THREE.Vector3(...START), []);
  const doorLook = useMemo(() => new THREE.Vector3(...DOOR_LOOK), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const yaw = useRef(0);

  useFrame((state, dt) => {
    const j = journey.current;
    if (!j.ready) {
      camera.position.set(...START);
      camera.lookAt(doorLook);
      return;
    }
    if (!j.done) {
      // Clamp dt so a model-load hitch or slow frames can't swallow the walk-in.
      j.t += Math.min(dt, 0.1);
      if (j.skip) j.t = JOURNEY_SECONDS;
      if (j.t >= JOURNEY_SECONDS) j.done = true;
    }

    // The door opens on the doorstep, with its chime.
    const open = j.done ? 1 : smooth((j.t - DOOR_OPEN_AT) / DOOR_OPEN_FOR);
    door.current = open;
    if (!j.chimed && j.t >= DOOR_OPEN_AT && !j.skip) {
      j.chimed = true;
      ambience.chime();
    }

    const cam = camera as THREE.PerspectiveCamera;
    let fov: number;
    let bobAmp = 0;
    if (j.t < HOLD_SECONDS) {
      // Doorstep: a slow push toward the door, eyes on the light spilling out.
      const h = smooth(j.t / HOLD_SECONDS);
      camera.position.lerpVectors(start, v.set(...PATH[0]), h);
      look.copy(doorLook);
      fov = 70;
    } else {
      const e = ease(Math.min((j.t - HOLD_SECONDS) / WALK_SECONDS, 1));
      camera.position.copy(walk.getPoint(e));
      look.copy(gaze.getPoint(e));
      fov = 70 - 14 * e;
      bobAmp = (1 - e) * (j.done ? 0 : 1);
    }
    camera.position.y += Math.sin(j.t * 6) * 0.018 * bobAmp;
    // Seated: a slow breath.
    if (j.done) camera.position.y += Math.sin(state.clock.elapsedTime * 0.9) * 0.006;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }

    // Pointer parallax once the journey is over.
    const par = j.done ? 1 : 0;
    camera.position.x += pointer.x * 0.3 * par;
    camera.position.y += pointer.y * 0.1 * par;
    look.y += pointer.y * 0.4 * par;
    // After arriving, the pointer turns the head: move to an edge to look at the walls.
    yaw.current += (-pointer.x * 1.15 * par - yaw.current) * (1 - Math.pow(0.02, dt));
    v.copy(look).sub(camera.position).applyAxisAngle(UP, yaw.current);
    look.copy(camera.position).add(v);
    camera.lookAt(look);

    // Fade up from black, and the title card over the doorstep beat.
    if (!j.done) {
      if (fade.current) fade.current.style.opacity = String(1 - smooth(j.t / 1.4));
      if (title.current) title.current.style.opacity = String(smooth((j.t - 0.5) / 0.8) * (1 - smooth((j.t - 2.6) / 0.8)));
    } else if (title.current) {
      title.current.style.opacity = '0';
    }

    if (j.done && !j.arrived) {
      j.arrived = true;
      if (fade.current) fade.current.style.opacity = '0';
      ambience.clink(); // sitting down: the cup meets the saucer
      onArrive();
    }
  });
  return null;
}

export default function CafeScene3D({ onExit, instant = false, exitLabel = 'Leave' }: { onExit?: () => void; instant?: boolean; exitLabel?: string }) {
  // ?t0=<seconds> starts the walk-in part-way (handy for reviewing a view mid-aisle).
  const journey = useRef<Journey>({
    t: instant ? JOURNEY_SECONDS : Number(new URLSearchParams(window.location.search).get('t0')) || 0,
    done: false,
    skip: false,
    ready: false,
    chimed: false,
    arrived: false,
  });
  const door = useRef(0);
  const fade = useRef<HTMLDivElement | null>(null);
  const title = useRef<HTMLDivElement | null>(null);
  const farewell = useRef<HTMLDivElement | null>(null);
  const [arrived, setArrived] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [book, setBook] = useState<BookState>(CLOSED_BOOK);
  const reading = book.open;
  const [leaving, setLeaving] = useState(false);
  const [tier, setTier] = useState<Tier>('low');
  useEffect(() => setTier(detectTier()), []);

  // Esc skips the walk-in.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !journey.current.done) journey.current.skip = true;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Leaving: the room dims to black with the bell, then hands back to the page.
  const leave = () => {
    if (leaving) return;
    setLeaving(true);
    ambience.chime();
    if (fade.current) {
      fade.current.style.transition = 'opacity 1.1s ease';
      fade.current.style.opacity = '1';
    }
    if (farewell.current) farewell.current.style.opacity = '1';
    window.setTimeout(() => onExit?.(), 1500);
  };

  // Replay: back out to the doorstep and walk in again.
  const replay = () => {
    setBook(CLOSED_BOOK);
    setArrived(false);
    if (fade.current) {
      fade.current.style.transition = 'none';
      fade.current.style.opacity = '1';
    }
    Object.assign(journey.current, { t: 0, done: false, skip: false, chimed: false, arrived: false });
  };

  const seated = arrived && !leaving;
  const navBtn = 'rounded-full px-3 py-1.5 text-sm text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white';

  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.body), []);
  if (!host) return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] bg-black" data-cafe3d={arrived ? 'arrived' : loaded ? 'walking' : 'loading'}>
      <div className="absolute inset-0" style={{ filter: reading ? 'blur(3px) brightness(0.72)' : 'none', transition: 'filter 0.6s ease' }}>
      <Canvas
        camera={{ fov: 70, near: 0.1, far: 220, position: START }}
        dpr={tier === 'high' ? [1, 1.5] : [1, 1.25]}
        shadows={tier === 'high' ? 'soft' : false}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          // Tone mapping happens in the post-processing chain.
          gl.toneMapping = THREE.NoToneMapping;
        }}
      >
        <Rig refs={{ journey, door, fade, title }} onArrive={() => setArrived(true)} />
        <Outside />
        <Suspense fallback={null}>
          <Room tier={tier} doorRef={door} onReady={() => {
            journey.current.ready = true;
            setLoaded(true);
          }} />
        </Suspense>
        <Sparkles count={tier === 'high' ? 90 : 40} scale={[6, 2.4, 10]} position={[0, 1.5, 0]} size={2.2} speed={0.15} opacity={0.5} color="#ffe3b0" />
        <EffectComposer multisampling={0} enableNormalPass={false}>
          {tier === 'high' ? <N8AO aoRadius={0.7} distanceFalloff={1} intensity={2.2} quality="performance" halfRes /> : <></>}
          <Bloom intensity={0.55} luminanceThreshold={0.8} luminanceSmoothing={0.25} mipmapBlur />
          <Vignette offset={0.25} darkness={0.55} />
          <Noise opacity={0.04} blendFunction={BlendFunction.SOFT_LIGHT} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      </Canvas>
      </div>

      {/* Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)' }}
      />

      {/* Black at the start and the end; the title card sits on the doorstep beat */}
      <div
        ref={fade}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-black"
        style={{ opacity: 1, transition: instant ? 'opacity 0.8s ease' : 'none' }}
      />
      <div
        ref={title}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
        style={{ opacity: 0 }}
      >
        <p className="font-serif text-xs uppercase tracking-[0.4em] text-white/70">Welcome to</p>
        <p className="mt-2 font-serif text-5xl text-white md:text-6xl">{vocab.place}</p>
      </div>
      <div
        ref={farewell}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        style={{ opacity: 0, transition: 'opacity 0.9s ease 0.3s' }}
      >
        <p className="font-serif text-3xl text-white">Come back any time.</p>
      </div>

      {/* Seated: who you came to see, over the window view */}
      <div
        aria-hidden={!seated || reading}
        className="pointer-events-none absolute left-0 top-[22%] max-w-xl px-6 sm:px-12"
        style={{
          opacity: seated && !reading ? 1 : 0,
          transform: seated && !reading ? 'none' : 'translateY(12px)',
          transition: 'opacity 1s ease 0.2s, transform 1s ease 0.2s',
          textShadow: '0 2px 24px rgba(0,0,0,0.75)',
        }}
      >
        <p className="font-serif text-[0.65rem] uppercase tracking-[0.25em] sm:text-xs sm:tracking-[0.35em] text-amber-100/80">{vocab.place} · Table for one</p>
        <h1 className="mt-3 font-serif text-5xl leading-[1.05] text-white sm:text-7xl">{catalog.about.name}</h1>
        <p className="mt-3 text-lg text-white/85">{catalog.about.headline}</p>
        <p className="mt-6 font-serif text-base italic text-amber-50/80">Open the menu on the table<span className="hidden md:inline">, or pick a page above</span>.</p>
      </div>

      <MenuBook visible={seated} book={book} onBook={setBook} />

      {/* Top bar once seated: plain links that open the book at a page */}
      <header
        inert={!seated}
        className="absolute inset-x-0 top-0 flex h-14 items-center gap-2 px-3 sm:px-5"
        style={{
          background: 'linear-gradient(180deg, rgba(10,6,4,0.75), rgba(10,6,4,0))',
          opacity: seated ? 1 : 0,
          transition: 'opacity 0.9s ease',
        }}
      >
        <button type="button" onClick={() => setBook(CLOSED_BOOK)} className="mr-auto rounded px-1 text-left text-white focus-visible:outline-2 focus-visible:outline-white">
          <span className="block whitespace-nowrap font-serif text-base leading-tight sm:text-lg">{catalog.about.name}</span>
          <span className="hidden text-[0.65rem] sm:block uppercase tracking-[0.3em] text-white/60">{vocab.place}</span>
        </button>
        <nav aria-label="Sections" className="hidden items-center md:flex">
          {SECTIONS.map((s) => {
            const here = book.open && book.page === s.id;
            return (
              <button
                key={s.id}
                type="button"
                aria-current={here ? 'page' : undefined}
                onClick={() => setBook({ open: true, page: s.id, project: null })}
                className={s.id === 'contact' ? 'ml-1 rounded-full border border-amber-100/60 px-4 py-1.5 text-sm text-amber-50 hover:bg-amber-50/10 focus-visible:outline-2 focus-visible:outline-white' : navBtn}
                style={here ? { background: 'rgba(255,255,255,0.14)', color: '#fff' } : undefined}
              >
                {s.label}
              </button>
            );
          })}
        </nav>
        <SoundToggle className="[&>span]:sr-only sm:[&>span]:not-sr-only border-white/25 bg-black/30 text-white/85 backdrop-blur hover:border-white/60" />
        <button type="button" onClick={replay} className={`${navBtn} inline-flex items-center gap-1.5`} title="Replay the walk-in">
          <RotateCcw size={15} aria-hidden="true" />
          <span className="hidden sm:inline">Replay</span>
          <span className="sr-only sm:hidden">Replay the walk-in</span>
        </button>
        {onExit && (
          <button type="button" onClick={leave} className={navBtn}>
            {exitLabel}
          </button>
        )}
      </header>

      {!arrived && (
        <button
          type="button"
          onClick={() => (journey.current.skip = true)}
          className="absolute right-4 top-4 rounded-full border border-border bg-background/70 px-4 py-2 text-sm backdrop-blur hover:border-primary"
        >
          Skip walk-in <kbd className="ml-1 rounded border border-border px-1 text-xs">Esc</kbd>
        </button>
      )}
      {onExit && !arrived && (
        <button
          type="button"
          onClick={leave}
          className="absolute left-4 top-4 rounded-full border border-border bg-background/70 px-4 py-2 text-sm backdrop-blur hover:border-primary"
        >
          {exitLabel}
        </button>
      )}

    </div>,
    host,
  );
}
