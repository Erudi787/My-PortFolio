'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import { RotateCcw } from 'lucide-react';
import { ambience } from '@/scene-core/audio/AmbienceEngine';
import SoundToggle from '@/scene-core/audio/SoundToggle';
import { catalog } from '@/scene-core/content/catalog';
import { useScene } from '@/scene-core/scene/useScene';
import { detectTier, type Tier } from '@/scene-core/three/capability';
import { vocab } from '@/variant/vocab';
import WindowPicker from '../cafe3d/WindowPicker';
import Shop from './Shop';
import { DOOR_LOOK, DOOR_OPEN_AT, DOOR_OPEN_FOR, HOLD_SECONDS, JOURNEY_SECONDS, LOOK_BEATS, PATH, SEAT_LOOK, SEAT_POS, START, WALK_SECONDS } from './store-data';
import Street from './Street';

// The video store in 3D. Step one of the build: the street at dusk (or night),
// the shopfront, the door with its bell, the walk in past the counter and the
// shelves, and the couch in front of the TV. Shelves, tapes and reading on the
// TV come next.

interface Journey {
  t: number;
  done: boolean;
  skip: boolean;
  ready: boolean;
  belled: boolean;
  arrived: boolean;
}

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const smooth = (x: number) => {
  const c = Math.min(Math.max(x, 0), 1);
  return c * c * (3 - 2 * c);
};
const UP = new THREE.Vector3(0, 1, 0);

function Rig({
  journey,
  door,
  fade,
  onArrive,
  onIndoors,
}: {
  journey: React.MutableRefObject<Journey>;
  door: React.MutableRefObject<number>;
  fade: React.MutableRefObject<HTMLDivElement | null>;
  onArrive: () => void;
  onIndoors: (indoors: boolean) => void;
}) {
  const { camera } = useThree();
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
  const inside = useRef<boolean | null>(null);

  useFrame((state, dt) => {
    const j = journey.current;
    if (!j.ready) {
      camera.position.copy(start);
      camera.lookAt(doorLook);
      return;
    }
    if (!j.done) {
      j.t += Math.min(dt, 0.1);
      if (j.skip) j.t = JOURNEY_SECONDS;
      if (j.t >= JOURNEY_SECONDS) j.done = true;
    }
    door.current = j.done ? 1 : smooth((j.t - DOOR_OPEN_AT) / DOOR_OPEN_FOR);
    if (!j.belled && j.t >= DOOR_OPEN_AT && !j.skip) {
      j.belled = true;
      ambience.chime();
    }
    const indoors = j.done || j.t > HOLD_SECONDS + 1.4;
    if (inside.current !== indoors) {
      inside.current = indoors;
      ambience.setIndoors(indoors);
      onIndoors(indoors);
    }

    const cam = camera as THREE.PerspectiveCamera;
    let fov = 62;
    let bob = 0;
    if (!j.done && j.t < HOLD_SECONDS) {
      // On the pavement, taking the shop in while the door swings open.
      const h = smooth(j.t / HOLD_SECONDS);
      camera.position.lerpVectors(start, v.set(...PATH[0]), h);
      look.copy(doorLook).lerp(v.set(...LOOK_BEATS[0]), h * 0.3);
      fov = 62;
    } else if (!j.done) {
      const e = ease(Math.min((j.t - HOLD_SECONDS) / WALK_SECONDS, 1));
      camera.position.copy(walk.getPoint(e));
      look.copy(gaze.getPoint(e));
      fov = 62 - 8 * e;
      bob = 1 - e;
    } else {
      camera.position.set(...SEAT_POS);
      look.set(...SEAT_LOOK);
      fov = 54;
    }
    camera.position.y += Math.sin(j.t * 6) * 0.018 * bob;
    if (j.done) camera.position.y += Math.sin(state.clock.elapsedTime * 0.9) * 0.006;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    // Seated: the pointer turns your head a little.
    const par = j.done ? 1 : 0;
    camera.position.x += pointer.x * 0.2 * par;
    look.y += pointer.y * 0.35 * par;
    yaw.current += (-pointer.x * 0.9 * par - yaw.current) * (1 - Math.pow(0.02, dt));
    v.copy(look).sub(camera.position).applyAxisAngle(UP, yaw.current);
    look.copy(camera.position).add(v);
    camera.lookAt(look);

    if (!j.done && fade.current) fade.current.style.opacity = String(1 - smooth(j.t / 0.9));
    if (j.done && !j.arrived) {
      j.arrived = true;
      if (fade.current) fade.current.style.opacity = '0';
      onArrive();
    }
  });
  return null;
}

/** Marks the scene ready once React has committed it and a frame has rendered. */
function Ready({ onReady }: { onReady: () => void }) {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    onReady();
  });
  return null;
}

export default function StoreScene3D({ onExit, exitLabel = 'Leave' }: { onExit?: () => void; exitLabel?: string }) {
  const journey = useRef<Journey>({ t: 0, done: false, skip: false, ready: false, belled: false, arrived: false });
  useEffect(() => {
    const t0 = Number(new URLSearchParams(window.location.search).get('t0'));
    if (t0 > 0) journey.current.t = t0;
  }, []);
  const door = useRef(0);
  const fade = useRef<HTMLDivElement | null>(null);
  const [tier] = useState<Tier>(() => detectTier());
  const [loaded, setLoaded] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [indoors, setIndoors] = useState(false);
  const { state } = useScene();
  const night = state.time === 'night';

  useEffect(
    () => () => {
      ambience.setIndoors(false);
    },
    [],
  );

  const replay = () => {
    setArrived(false);
    if (fade.current) fade.current.style.opacity = '1';
    Object.assign(journey.current, { t: 0, done: false, skip: false, belled: false, arrived: false });
  };

  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.body), []);
  if (!host) return null;
  const navBtn = 'rounded-full px-3 py-1.5 text-sm text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white';

  return createPortal(
    <div className="fixed inset-0 z-[60] bg-black" data-store3d={arrived ? 'arrived' : loaded ? 'walking' : 'loading'} data-indoors={indoors ? 'yes' : 'no'}>
      <Canvas
        camera={{ fov: 62, near: 0.1, far: 200, position: START }}
        dpr={tier === 'high' ? [1, 1.5] : [1, 1.25]}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NoToneMapping;
        }}
      >
        <Rig journey={journey} door={door} fade={fade} onArrive={() => setArrived(true)} onIndoors={setIndoors} />
        <Street time={state.time} door={door} />
        <Shop night={night} />
        <Ready
          onReady={() => {
            journey.current.ready = true;
            setLoaded(true);
          }}
        />
        <EffectComposer multisampling={tier === 'high' ? 4 : 0} enableNormalPass={false}>
          <Bloom intensity={0.9} luminanceThreshold={1} luminanceSmoothing={0.2} mipmapBlur />
          <Vignette offset={0.3} darkness={0.5} />
          <Noise opacity={0.035} blendFunction={BlendFunction.SOFT_LIGHT} />
          <ToneMapping mode={ToneMappingMode.NEUTRAL} />
        </EffectComposer>
      </Canvas>

      <div ref={fade} aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: 1 }} />
      <p role="status" className="pointer-events-none absolute inset-x-0 bottom-[18%] text-center text-sm font-bold uppercase tracking-[0.3em] text-[#ffd23f]" style={{ opacity: loaded ? 0 : 1, transition: 'opacity 0.5s ease' }}>
        {loaded ? '' : 'Rewinding…'}
      </p>

      {/* Top bar once inside */}
      <header
        inert={!arrived}
        className="absolute inset-x-0 top-0 flex h-14 items-center gap-2 px-3 sm:px-5"
        style={{ background: 'linear-gradient(180deg, rgba(20,10,30,0.8), rgba(20,10,30,0))', opacity: arrived ? 1 : 0, transition: 'opacity 0.9s ease' }}
      >
        <div className="mr-auto px-1 text-white">
          <span className="block whitespace-nowrap text-base font-black uppercase leading-tight tracking-wide sm:text-lg">{catalog.about.name}</span>
          <span className="hidden text-[0.65rem] font-bold uppercase tracking-[0.3em] text-[#ffd23f] sm:block">{vocab.place} · Video</span>
        </div>
        <WindowPicker />
        <SoundToggle className="[&>span]:sr-only sm:[&>span]:not-sr-only border-white/25 bg-black/30 text-white/85 backdrop-blur hover:border-white/60" />
        <button type="button" onClick={replay} className={`${navBtn} inline-flex items-center gap-1.5`} title="Replay the walk-in">
          <RotateCcw size={15} aria-hidden="true" />
          <span className="hidden sm:inline">Replay</span>
          <span className="sr-only sm:hidden">Replay the walk-in</span>
        </button>
        {onExit && (
          <button type="button" onClick={onExit} className={navBtn}>
            {exitLabel}
          </button>
        )}
      </header>

      {!arrived && loaded && (
        <button
          type="button"
          onClick={() => (journey.current.skip = true)}
          className="absolute right-3 top-3 rounded-full border border-white/25 bg-black/40 px-4 py-1.5 text-sm text-white/85 backdrop-blur hover:bg-black/60 focus-visible:outline-2 focus-visible:outline-white sm:right-5"
        >
          Skip walk-in
        </button>
      )}

      {arrived && (
        <div className="pointer-events-none absolute bottom-6 right-6 max-w-md text-right text-white sm:bottom-10 sm:right-10" style={{ textShadow: '0 2px 16px rgba(0,0,0,0.6)' }}>
          <p className="inline-block -rotate-2 bg-[#ffd23f] px-2 py-0.5 text-[0.7rem] font-black uppercase tracking-[0.25em] text-[#1b1220]">Now showing</p>
          <h1 className="mt-3 text-4xl font-black uppercase leading-none sm:text-6xl">{catalog.about.name}</h1>
          <p className="mt-2 text-lg text-white/85">{catalog.about.headline}</p>
        </div>
      )}
    </div>,
    host,
  );
}
