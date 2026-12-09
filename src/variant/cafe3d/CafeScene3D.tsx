'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Sparkles } from '@react-three/drei';
import { Bloom, EffectComposer, N8AO, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import { detectTier, type Tier } from '@/scene-core/three/capability';
import ArcadeCabinet from '@/scene-core/arcade/ArcadeCabinet';
import { HOTSPOTS, JOURNEY_SECONDS, PATH } from './room-data';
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

function Rig({ journey, onArrive, hotspotEls }: { journey: React.MutableRefObject<Journey>; onArrive: () => void; hotspotEls: React.MutableRefObject<Record<string, HTMLElement | null>> }) {
  const { camera, size } = useThree();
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
  const curve = useMemo(() => new THREE.CatmullRomCurve3(PATH.map((p) => new THREE.Vector3(...p))), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const lookStart = useMemo(() => new THREE.Vector3(0, 1.4, -1), []);
  const lookEnd = useMemo(() => new THREE.Vector3(0, 1.75, -8), []);
  const arrived = useRef(false);
  const yaw = useRef(0);

  useFrame((_, dt) => {
    const j = journey.current;
    if (!j.done) {
      // Clamp dt so a model-load hitch or slow frames can't swallow the walk-in.
      j.t += Math.min(dt, 0.1);
      if (j.skip) j.t = JOURNEY_SECONDS;
      if (j.t >= JOURNEY_SECONDS) {
        j.done = true;
      }
    }
    const p = Math.min(j.t / JOURNEY_SECONDS, 1);
    const e = ease(p);
    camera.position.copy(curve.getPoint(e));
    // A little walking bob while moving, fading out on arrival.
    camera.position.y += Math.sin(j.t * 6) * 0.018 * (1 - e) * (j.done ? 0 : 1);
    look.lerpVectors(lookStart, lookEnd, Math.min(e * 1.3, 1));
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
    if (j.done && !arrived.current) {
      arrived.current = true;
      onArrive();
    }

    // Keep the DOM hotspot buttons glued to their 3D anchors.
    camera.updateMatrixWorld();
    for (const h of HOTSPOTS) {
      const el = hotspotEls.current[h.id];
      if (!el) continue;
      v.set(...h.pos).project(camera);
      const visible = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, -50%)`;
      el.style.visibility = visible ? 'visible' : 'hidden';
    }
  });
  return null;
}

export default function CafeScene3D({ onExit }: { onExit?: () => void }) {
  // ?t0=<seconds> starts the walk-in part-way (handy for reviewing a view mid-aisle).
  const journey = useRef<Journey>({ t: Number(new URLSearchParams(window.location.search).get('t0')) || 0, done: false, skip: false });
  const hotspotEls = useRef<Record<string, HTMLElement | null>>({});
  const [arrived, setArrived] = useState(false);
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

  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.body), []);
  if (!host) return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] bg-black" data-cafe3d={arrived ? 'arrived' : 'walking'}>
      <Canvas
        camera={{ fov: 58, near: 0.1, far: 220, position: PATH[0] }}
        dpr={tier === 'high' ? [1, 1.5] : [1, 1.25]}
        shadows={tier === 'high' ? 'soft' : false}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          // Tone mapping happens in the post-processing chain.
          gl.toneMapping = THREE.NoToneMapping;
        }}
      >
        <Rig journey={journey} onArrive={() => setArrived(true)} hotspotEls={hotspotEls} />
        <Outside />
        <Suspense fallback={null}>
          <Room tier={tier} />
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

      {/* Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)' }}
      />

      {/* Hotspots: real links and buttons, positioned over their 3D anchors */}
      <ul className="absolute inset-0 m-0 list-none p-0" style={{ opacity: arrived ? 1 : 0, transition: 'opacity 0.8s ease', pointerEvents: arrived ? 'auto' : 'none' }}>
        {HOTSPOTS.map((h) => (
          <li
            key={h.id}
            ref={(el) => {
              hotspotEls.current[h.id] = el;
            }}
            className="absolute left-0 top-0 will-change-transform"
          >
            {h.href === 'arcade' ? (
              <ArcadeCabinet className="bg-background/80 text-sm backdrop-blur">{h.label}</ArcadeCabinet>
            ) : (
              <Link
                href={h.href}
                className="inline-flex items-center rounded-full border border-primary bg-background/80 px-3 py-1.5 text-sm font-medium text-foreground backdrop-blur transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {h.label}
              </Link>
            )}
          </li>
        ))}
      </ul>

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
          onClick={onExit}
          className="absolute left-4 top-4 rounded-full border border-border bg-background/70 px-4 py-2 text-sm backdrop-blur hover:border-primary"
        >
          ← Back to 2D
        </button>
      )}

      {/* Always-visible way around the cafe: the same destinations as the in-scene labels */}
      <nav
        aria-label="Around the cafe"
        className="absolute inset-x-0 bottom-4 flex flex-wrap justify-center gap-2 px-4"
        style={{ opacity: arrived ? 1 : 0, transition: 'opacity 0.8s ease', pointerEvents: arrived ? 'auto' : 'none' }}
      >
        {HOTSPOTS.map((h) =>
          h.href === 'arcade' ? (
            <ArcadeCabinet key={h.id} className="bg-background/80 text-sm backdrop-blur">{h.label}</ArcadeCabinet>
          ) : (
            <Link
              key={h.id}
              href={h.href}
              className="rounded-full border border-border bg-background/80 px-4 py-2 text-sm backdrop-blur hover:border-primary hover:text-primary"
            >
              {h.label}
            </Link>
          ),
        )}
      </nav>
    </div>,
    host,
  );
}
