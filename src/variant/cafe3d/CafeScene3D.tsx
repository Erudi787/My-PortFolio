'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Sparkles } from '@react-three/drei';
import { Bloom, EffectComposer, N8AO, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import { detectTier, type Tier } from '@/scene-core/three/capability';
import { ambience } from '@/scene-core/audio/AmbienceEngine';
import { vocab } from '@/variant/vocab';
import { DOOR_LOOK, DOOR_OPEN_AT, DOOR_OPEN_FOR, HOLD_SECONDS, JOURNEY_SECONDS, LOOK_BEATS, PATH, START, WALK_SECONDS } from './room-data';
import MenuBook from './MenuBook';
import Outside from './Outside';
import Room from './Room';

// Shared between the camera rig (inside the canvas) and the DOM overlay.
interface Journey {
  t: number;
  done: boolean;
  skip: boolean;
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
  const arrived = useRef(false);
  const chimed = useRef(false);
  const yaw = useRef(0);

  useFrame((state, dt) => {
    const j = journey.current;
    if (!j.done) {
      // Clamp dt so a model-load hitch or slow frames can't swallow the walk-in.
      j.t += Math.min(dt, 0.1);
      if (j.skip) j.t = JOURNEY_SECONDS;
      if (j.t >= JOURNEY_SECONDS) j.done = true;
    }

    // The door opens on the doorstep, with its chime.
    const open = j.done ? 1 : smooth((j.t - DOOR_OPEN_AT) / DOOR_OPEN_FOR);
    door.current = open;
    if (!chimed.current && j.t >= DOOR_OPEN_AT && !j.skip) {
      chimed.current = true;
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

    if (j.done && !arrived.current) {
      arrived.current = true;
      if (fade.current) fade.current.style.opacity = '0';
      onArrive();
    }
  });
  return null;
}

export default function CafeScene3D({ onExit, instant = false, exitLabel = 'Leave' }: { onExit?: () => void; instant?: boolean; exitLabel?: string }) {
  // ?t0=<seconds> starts the walk-in part-way (handy for reviewing a view mid-aisle).
  const journey = useRef<Journey>({ t: instant ? JOURNEY_SECONDS : Number(new URLSearchParams(window.location.search).get('t0')) || 0, done: false, skip: false });
  const door = useRef(0);
  const fade = useRef<HTMLDivElement | null>(null);
  const title = useRef<HTMLDivElement | null>(null);
  const farewell = useRef<HTMLDivElement | null>(null);
  const [arrived, setArrived] = useState(false);
  const [reading, setReading] = useState(false);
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

  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.body), []);
  if (!host) return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] bg-black" data-cafe3d={arrived ? 'arrived' : 'walking'}>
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
          <Room tier={tier} doorRef={door} />
        </Suspense>
        <Sparkles count={tier === 'high' ? 90 : 40} scale={[5, 2.6, 15]} position={[0, 1.6, 1]} size={2.2} speed={0.15} opacity={0.5} color="#ffe3b0" />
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

      <MenuBook visible={arrived && !leaving} onReadingChange={setReading} />

      {!arrived && (
        <button
          type="button"
          onClick={() => (journey.current.skip = true)}
          className="absolute right-4 top-4 rounded-full border border-border bg-background/70 px-4 py-2 text-sm backdrop-blur hover:border-primary"
        >
          Skip walk-in <kbd className="ml-1 rounded border border-border px-1 text-xs">Esc</kbd>
        </button>
      )}
      {onExit && (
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
