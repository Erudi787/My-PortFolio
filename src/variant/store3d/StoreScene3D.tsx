'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Bloom, EffectComposer, N8AO, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import { Disc3, Gamepad2, RotateCcw, Stamp } from 'lucide-react';
import type { PacmanControls } from '@/components/PacmanGame';
import { ambience } from '@/scene-core/audio/AmbienceEngine';
import SoundToggle from '@/scene-core/audio/SoundToggle';
import { useSoundOn } from '@/scene-core/audio/sound-pref';
import { catalog, CATEGORY_ORDER } from '@/scene-core/content/catalog';
import { precompile } from '@/scene-core/three/precompile';
import { useScene } from '@/scene-core/scene/useScene';
import { detectTier, type Tier } from '@/scene-core/three/capability';
import { clearEnter3d } from '@/scene-core/three/enter3d';
import { vocab } from '@/variant/vocab';
import { ArcadePanel, ArcadeScreen } from '../cafe3d/ArcadeScreen';
import { JukeboxPlayer } from '../cafe3d/JukeboxPlayer';
import WindowPicker from '../cafe3d/WindowPicker';
import AisleUi from './AisleUi';
import Aisles, { type Browse } from './Aisles';
import { GENRE_COLOR } from './store-content';
import Corners from './Corners';
import Crt from './Crt';
import Lights from './Lights';
import Membership from './Membership';
import { PickRack, type Play, RESTING, TvStatic } from './PlayDeck';
import Shop from './Shop';
import {
  AISLE_STOPS,
  type AisleId,
  CABINET_SCREEN,
  CABINET_SCREEN_POS,
  DOOR_LOOK,
  DOOR_OPEN_AT,
  DOOR_OPEN_FOR,
  HOLD_SECONDS,
  JOURNEY_SECONDS,
  LEAVE_SECONDS,
  LOAD,
  LOOK_BEATS,
  PATH,
  PICKS,
  SCREEN,
  SEAT_LOOK,
  SEAT_POS,
  type SectionId,
  type SpotId,
  SPOTS,
  START,
  type StopId,
  TV_FRONT,
  VCR_SLOT,
  VISIT_SECONDS,
  WALK_SECONDS,
} from './store-data';
import Street from './Street';
import Weather from './Weather';

// The video store in 3D: the street at dusk (or night), the shopfront, the
// door with its bell, the walk in past the counter and the shelves, and the
// couch in front of the TV. Seated, you play a section's tape from the Staff
// Picks rack and lean in to watch it on the CRT.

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
const V = (p: [number, number, number]) => new THREE.Vector3(...p);
const SEAT = V(SEAT_POS);
const SEAT_AT = V(SEAT_LOOK);
const FRONT = V(TV_FRONT);
const SCREEN_AT = V(SCREEN);
const SLOT_AT = V(VCR_SLOT);

/** Getting up from the couch to go somewhere in the shop (an aisle, the turntable, the counter, the arcade), and coming back. */
interface Visit {
  phase: 'none' | 'going' | 'there' | 'back';
  t: number;
  to: StopId | null;
}
const isAisle = (id: StopId): id is AisleId => id in AISLE_STOPS;

function Rig({
  journey,
  play,
  door,
  fade,
  onArrive,
  onIndoors,
  onWatch,
  onIdle,
  visit,
  onThere,
  onBack,
}: {
  journey: React.MutableRefObject<Journey>;
  play: React.MutableRefObject<Play>;
  visit: React.MutableRefObject<Visit>;
  onThere: () => void;
  onBack: () => void;
  door: React.MutableRefObject<number>;
  fade: React.MutableRefObject<HTMLDivElement | null>;
  onArrive: () => void;
  onIndoors: (indoors: boolean) => void;
  onWatch: () => void;
  onIdle: () => void;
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
  const seatLook = useMemo(() => new THREE.Vector3(...SEAT_LOOK), []);
  const want = useMemo(() => new THREE.Vector3(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  // The walk from the couch to each stop, and where you face once there.
  const routes = useMemo(() => {
    const out = {} as Record<StopId, { curve: THREE.CatmullRomCurve3; face: THREE.Vector3 }>;
    for (const id of Object.keys(AISLE_STOPS) as AisleId[]) {
      const a = AISLE_STOPS[id];
      out[id] = { curve: new THREE.CatmullRomCurve3([SEAT, ...a.via.map(V), V(a.stand)]), face: new THREE.Vector3(a.faceX, a.base + 0.12, a.z) };
    }
    for (const id of Object.keys(SPOTS) as SpotId[]) {
      const a = SPOTS[id];
      out[id] = { curve: new THREE.CatmullRomCurve3([SEAT, ...a.via.map(V), V(a.stand)]), face: V(a.face) };
    }
    return out;
  }, []);
  const heading = useMemo(() => new THREE.Vector3(0, 0, -1), []);
  /** Walking: look level, two metres along the way you are heading (not down at your feet). */
  const ahead = (p: THREE.Vector3) => {
    v.copy(p).sub(camera.position).setY(0);
    if (v.lengthSq() > 1e-4) heading.copy(v.normalize());
    p.copy(camera.position).addScaledVector(heading, 2).setY(1.45);
  };
  const yaw = useRef(0);
  const inside = useRef<boolean | null>(null);

  useFrame((state, dt) => {
    const j = journey.current;
    if (!j.ready) {
      camera.position.copy(start);
      camera.lookAt(doorLook);
      return;
    }
    const step = Math.min(dt, 0.1);
    if (!j.done) {
      j.t += step;
      if (j.skip) j.t = JOURNEY_SECONDS;
      if (j.t >= JOURNEY_SECONDS) {
        j.done = true;
        seatLook.copy(SEAT_AT);
      }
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
      // The tubes buzz overhead once you are through the door.
      ambience.setHum(indoors ? 1 : 0);
      onIndoors(indoors);
    }

    const cam = camera as THREE.PerspectiveCamera;
    let fov = 62;
    let bob = 0;
    let par = 0;
    if (!j.done && j.t < HOLD_SECONDS) {
      // On the pavement, taking the shop in while the door swings open.
      const h = smooth(j.t / HOLD_SECONDS);
      camera.position.lerpVectors(start, v.set(...PATH[0]), h);
      look.copy(doorLook).lerp(v.set(...LOOK_BEATS[0]), h * 0.3);
    } else if (!j.done) {
      const u = Math.min((j.t - HOLD_SECONDS) / WALK_SECONDS, 1);
      const e = ease(u);
      camera.position.copy(walk.getPoint(e));
      look.copy(gaze.getPoint(e));
      // The hold ends still looking up at the nameboard: bring the eyes down
      // to the walk's gaze over its first stretch, rather than snapping them
      // there on the first step, and let the stride's bob start gently.
      const settle = smooth(u / 0.3);
      if (settle < 1) look.lerpVectors(v.copy(doorLook).lerp(gaze.points[0], 0.3), look, settle);
      fov = 62 - 8 * e;
      bob = (1 - e) * smooth(u / 0.15);
    } else {
      // Seated, or up and browsing an aisle.
      const p = play.current;
      const vz = visit.current;
      fov = 54;
      let quick = p.phase !== 'idle';
      if (vz.phase !== 'none' && vz.to) {
        const r = routes[vz.to];
        if (vz.phase === 'going' || vz.phase === 'back') vz.t += step;
        const k = ease(Math.min(vz.t / VISIT_SECONDS, 1));
        if (vz.phase === 'going') {
          r.curve.getPoint(k, camera.position);
          ahead(r.curve.getPoint(Math.min(k + 0.15, 1), want));
          want.lerp(r.face, smooth((k - 0.65) / 0.35));
          bob = Math.sin(Math.PI * k) * 0.6;
          if (vz.t >= VISIT_SECONDS) {
            vz.phase = 'there';
            vz.t = 0;
            onThere();
          }
        } else if (vz.phase === 'there') {
          camera.position.copy(r.curve.points[r.curve.points.length - 1]);
          want.copy(r.face);
          // A little head turn in the aisles; steadier at the counter and the cabinet.
          par = isAisle(vz.to) ? 0.6 : 0.2;
        } else {
          r.curve.getPoint(1 - k, camera.position);
          ahead(r.curve.getPoint(Math.max(1 - k - 0.15, 0), want));
          want.lerp(SEAT_AT, smooth((k - 0.65) / 0.35));
          bob = Math.sin(Math.PI * k) * 0.6;
          if (vz.t >= VISIT_SECONDS) {
            Object.assign(vz, { phase: 'none', t: 0, to: null });
            onBack();
          }
        }
        quick = vz.phase !== 'there';
      } else {
      // Playing a tape: watch it leave the rack, follow it to the VCR, then
      // lean in to the screen; ejecting leans you back.
      if (p.phase === 'loading' || p.phase === 'leaving') {
        // The VCR takes the tape: clunk, then the drum spins up.
        if (p.phase === 'loading' && p.t < LOAD.insert && p.t + step >= LOAD.insert) ambience.clunk();
        p.t += step;
      }
      const i = PICKS.findIndex((s) => s.id === p.section);
      if (p.phase === 'idle') {
        camera.position.copy(SEAT);
        want.copy(SEAT_AT);
        par = 1;
      } else if (p.phase === 'loading') {
        const t = p.t;
        const rack = i >= 0 ? RESTING[i].pos : SEAT_AT;
        if (t < LOAD.fly) want.copy(rack);
        else if (t < LOAD.insert) want.lerpVectors(rack, SLOT_AT, smooth((t - LOAD.fly) / (LOAD.insert - LOAD.fly)));
        else want.copy(SLOT_AT);
        if (t < LOAD.lean) camera.position.copy(SEAT);
        else {
          const k = ease(Math.min((t - LOAD.lean) / (LOAD.done - LOAD.lean), 1));
          camera.position.lerpVectors(SEAT, FRONT, k);
          want.lerpVectors(SLOT_AT, SCREEN_AT, Math.min(k * 1.6, 1));
          fov = 54 - 14 * k;
        }
        if (t >= LOAD.done) {
          p.phase = 'watching';
          p.t = 0;
          onWatch();
        }
      } else if (p.phase === 'watching') {
        camera.position.copy(FRONT);
        want.copy(SCREEN_AT);
        fov = 40;
      } else {
        const k = ease(Math.min(p.t / LEAVE_SECONDS, 1));
        camera.position.lerpVectors(FRONT, SEAT, k);
        want.lerpVectors(SCREEN_AT, SEAT_AT, k);
        fov = 40 + 14 * k;
        if (p.t >= LEAVE_SECONDS) {
          p.phase = 'idle';
          p.t = 0;
          onIdle();
        }
      }
      }
      // The head follows its target quickly but not instantly.
      seatLook.lerp(want, 1 - Math.pow(quick ? 0.0005 : 0.02, step));
      look.copy(seatLook);
    }
    camera.position.y += Math.sin((j.done ? state.clock.elapsedTime : j.t) * 6) * 0.018 * bob;
    if (j.done && play.current.phase === 'idle' && visit.current.phase === 'none') camera.position.y += Math.sin(state.clock.elapsedTime * 0.9) * 0.006;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    // Seated (or standing in an aisle) and idle: the pointer turns your head a little.
    camera.position.x += pointer.x * 0.08 * par;
    look.y += pointer.y * 0.2 * par;
    yaw.current += (-pointer.x * 0.12 * par - yaw.current) * (1 - Math.pow(0.02, step));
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

/**
 * Marks the scene ready once React has committed it and every shader in it has
 * compiled, so the walk-in never stops to compile one as it comes into view.
 */
function Ready({ onReady }: { onReady: () => void }) {
  const gl = useThree((st) => st.gl);
  const scene = useThree((st) => st.scene);
  const camera = useThree((st) => st.camera);
  const readyRef = useRef(onReady);
  readyRef.current = onReady;
  useEffect(() => {
    let live = true;
    precompile(gl, scene, camera, scene).then(() => {
      if (live) readyRef.current();
    });
    return () => {
      live = false;
    };
  }, [gl, scene, camera]);
  return null;
}

type Seat = 'idle' | 'busy' | 'watching' | 'ejecting' | 'aisle' | 'spot';

/** The other stops, as offered from the couch. */
const AROUND: { id: SpotId; label: string; icon: typeof Disc3 }[] = [
  { id: 'records', label: 'Records', icon: Disc3 },
  { id: 'counter', label: 'Membership', icon: Stamp },
  { id: 'arcade', label: 'Arcade', icon: Gamepad2 },
];

/** `instant` starts on the couch (the walk-in was already seen this visit). */
export default function StoreScene3D({ onExit, exitLabel = 'Leave', instant = false }: { onExit?: () => void; exitLabel?: string; instant?: boolean }) {
  const journey = useRef<Journey>({ t: 0, done: false, skip: instant, ready: false, belled: false, arrived: false });
  const play = useRef<Play>({ phase: 'idle', t: 0, section: null });
  const visit = useRef<Visit>({ phase: 'none', t: 0, to: null });
  const browse = useRef<Browse>({ inspect: null, t: 0 });
  // What to do once back on the couch: walk somewhere, or play a project.
  const then = useRef<{ go?: StopId; play?: string } | null>(null);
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
  // What the seated visitor is doing, and what is on the TV.
  const [seat, setSeat] = useState<Seat>('idle');
  const [section, setSection] = useState<SectionId | null>(null);
  const [project, setProject] = useState<string | null>(null);
  const [here, setHere] = useState<AisleId | null>(null);
  const [inspect, setInspect] = useState<string | null>(null);
  const [at, setAt] = useState<SpotId | null>(null);
  const [spinning, setSpinning] = useState(false);
  const arcadeControls = useRef<PacmanControls | null>(null);
  const soundOn = useSoundOn();
  const { state } = useScene();

  useEffect(
    () => () => {
      ambience.setIndoors(false);
      ambience.setHum(0);
      ambience.duck(1);
    },
    [],
  );
  // The CRT powers on as you lean in and off as the tape ejects.
  useEffect(() => {
    if (seat === 'watching') ambience.crt(true);
    else if (seat === 'ejecting') ambience.crt(false);
  }, [seat]);
  // The room sits under the music while a record plays.
  useEffect(() => ambience.duck(spinning ? 0.55 : 1), [spinning]);

  const pick = useCallback((id: SectionId, slug: string | null = null) => {
    const p = play.current;
    if (p.phase !== 'idle' || visit.current.phase !== 'none') return;
    Object.assign(p, { phase: 'loading', t: 0, section: id });
    setSection(id);
    setProject(slug);
    setSeat('busy');
  }, []);
  const go = useCallback((to: StopId) => {
    if (play.current.phase !== 'idle' || visit.current.phase !== 'none') return;
    Object.assign(visit.current, { phase: 'going', t: 0, to });
    setSeat('busy');
  }, []);
  const inspectTape = useCallback((slug: string | null) => {
    browse.current.inspect = slug;
    setInspect(slug);
  }, []);
  const couch = useCallback(() => {
    if (visit.current.phase !== 'there') return;
    inspectTape(null);
    setHere(null);
    setAt(null);
    Object.assign(visit.current, { phase: 'back', t: 0 });
    setSeat('busy');
  }, [inspectTape]);
  /** Back on the couch: carry on with whatever was asked for on the way. */
  const settled = useCallback(() => {
    setSeat('idle');
    const next = then.current;
    then.current = null;
    if (next?.go) go(next.go);
    else if (next?.play) pick('projects', next.play);
  }, [go, pick]);
  const change = useCallback((id: SectionId) => {
    play.current.section = id;
    setSection(id);
    setProject(null);
  }, []);
  const eject = useCallback(() => setSeat('ejecting'), []);
  const goFromTv = useCallback((to: StopId) => {
    then.current = { go: to };
    setSeat('ejecting');
  }, []);
  const gone = useCallback(() => {
    Object.assign(play.current, { phase: 'leaving', t: 0 });
    setSeat('busy');
  }, []);

  const replay = () => {
    setArrived(false);
    setSeat('idle');
    setSection(null);
    setHere(null);
    setAt(null);
    inspectTape(null);
    then.current = null;
    Object.assign(play.current, { phase: 'idle', t: 0, section: null });
    Object.assign(visit.current, { phase: 'none', t: 0, to: null });
    if (fade.current) fade.current.style.opacity = '1';
    Object.assign(journey.current, { t: 0, done: false, skip: false, belled: false, arrived: false });
  };

  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.body), []);
  // The room is on screen (its own black first frame): lift the pre-paint cover.
  useEffect(() => {
    if (host) clearEnter3d();
  }, [host]);
  if (!host) return null;
  const navBtn = 'shrink-0 rounded-full px-2 py-1.5 sm:px-3 text-sm text-[#efe6d2]/85 transition-colors hover:bg-[#efe6d2]/10 hover:text-[#efe6d2] focus-visible:outline-2 focus-visible:outline-white';
  const idle = arrived && seat === 'idle';
  const watching = seat === 'watching' || seat === 'ejecting';
  const arcade = seat === 'spot' && at === 'arcade';

  return createPortal(
    <div
      className="fixed inset-0 z-[60] bg-black"
      data-store3d={arrived ? 'arrived' : loaded ? 'walking' : 'loading'}
      data-indoors={indoors ? 'yes' : 'no'}
      data-seat={seat}
    >
      <Canvas
        camera={{ fov: 62, near: 0.05, far: 200, position: START }}
        dpr={tier === 'high' ? [1, 1.5] : [1, 1.25]}
        shadows={tier === 'high' ? 'soft' : false}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NoToneMapping;
        }}
      >
        <Rig
          journey={journey}
          play={play}
          door={door}
          fade={fade}
          onArrive={() => setArrived(true)}
          onIndoors={setIndoors}
          onWatch={() => setSeat('watching')}
          onIdle={settled}
          visit={visit}
          onThere={() => {
            const to = visit.current.to;
            if (to && isAisle(to)) {
              setHere(to);
              setSeat('aisle');
            } else {
              setAt(to);
              setSeat('spot');
            }
          }}
          onBack={settled}
        />
        {/* Everything waits for its textures; Ready marks the walk-in able to start once they are in */}
        <Suspense fallback={null}>
        <Street time={state.time} door={door} />
        <Weather dense={tier === 'high'} />
        <Shop />
        <PickRack play={play} interactive={idle} onPick={pick} />
        <Aisles browse={browse} here={seat === 'aisle' ? here : null} onPick={inspectTape} />
        <TvStatic play={play} />
        <Corners interactive={idle} playing={spinning} arcade={arcade} onPick={go} />
        <ArcadeScreen playing={arcade} muted={!soundOn} controls={arcadeControls} position={CABINET_SCREEN_POS} rotation={[0, 0, 0]} size={CABINET_SCREEN} />
        <Ready
          onReady={() => {
            journey.current.ready = true;
            setLoaded(true);
          }}
        />
        <Lights shadows={tier === 'high'} dust={tier === 'high' ? 110 : 50} />
        </Suspense>
        <EffectComposer multisampling={0} enableNormalPass={false}>
          {tier === 'high' ? <N8AO aoRadius={0.7} distanceFalloff={1} intensity={2.2} quality="performance" halfRes /> : <></>}
          <Bloom intensity={0.5} luminanceThreshold={0.85} luminanceSmoothing={0.25} mipmapBlur />
          <Vignette offset={0.3} darkness={0.5} />
          <Noise opacity={0.035} blendFunction={BlendFunction.SOFT_LIGHT} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      </Canvas>

      <div ref={fade} aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: 1, transition: instant ? 'opacity 0.8s ease' : 'none' }} />
      <p role="status" className="pointer-events-none absolute inset-x-0 bottom-[18%] text-center text-sm font-bold uppercase tracking-[0.3em] text-[#d1a447]" style={{ opacity: loaded ? 0 : 1, transition: 'opacity 0.5s ease' }}>
        {loaded ? '' : 'Rewinding…'}
      </p>

      {/* Top bar once inside */}
      <header
        inert={!arrived}
        className="absolute inset-x-0 top-0 z-10 flex h-14 items-center gap-1.5 px-2 sm:gap-2 sm:px-5"
        style={{ background: 'linear-gradient(180deg, rgba(20,10,30,0.8), rgba(20,10,30,0))', opacity: arrived ? 1 : 0, transition: 'opacity 0.9s ease' }}
      >
        <div className="mr-auto min-w-0 px-1 text-[#efe6d2]">
          <span className="block truncate text-base font-black uppercase leading-tight tracking-wide sm:text-lg">{catalog.about.name}</span>
          <span className="hidden text-[0.65rem] font-bold uppercase tracking-[0.3em] text-[#d1a447] sm:block">{vocab.place} · Video</span>
        </div>
        <WindowPicker />
        <SoundToggle className="[&>span]:sr-only sm:[&>span]:not-sr-only border-[#efe6d2]/25 bg-[#2a1d16]/45 text-[#efe6d2]/85 backdrop-blur hover:border-[#efe6d2]/60" />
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
          className="absolute right-3 top-3 rounded-full border border-[#efe6d2]/25 bg-[#2a1d16]/55 px-4 py-1.5 text-sm text-[#efe6d2]/85 backdrop-blur hover:bg-[#2a1d16]/75 focus-visible:outline-2 focus-visible:outline-white sm:right-5"
        >
          Skip walk-in
        </button>
      )}

      {/* Seated: the name, and the Staff Picks as buttons (the rack is clickable too) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-5 sm:p-8" style={{ opacity: idle ? 1 : 0, transition: 'opacity 0.5s ease' }} inert={!idle}>
        <nav aria-label="Staff Picks" className="pointer-events-auto">
          <p className="mb-2 inline-block -rotate-2 bg-[#d1a447] px-2 py-0.5 text-[0.7rem] font-black uppercase tracking-[0.25em] text-[#2a1d16]">Staff Picks · play a tape</p>
          <ul className="flex flex-wrap gap-2">
            {PICKS.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => pick(s.id)}
                  className="rounded-sm border-2 border-[#2a1d16] px-3 py-1.5 text-sm font-black uppercase tracking-wide text-[#2a1d16] shadow-[0_2px_0_rgba(42,29,22,0.6),0_6px_14px_rgba(0,0,0,0.28)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  style={{ background: s.bg }}
                >
                  {vocab.sections[s.id]}
                </button>
              </li>
            ))}
          </ul>
          <p className="mb-2 mt-4 inline-block rotate-1 bg-[#2a1d16] px-2 py-0.5 text-[0.7rem] font-black uppercase tracking-[0.25em] text-[#efe6d2]">Or browse the aisles</p>
          <ul className="flex flex-wrap gap-2" aria-label="Aisles">
            {CATEGORY_ORDER.map((c) => (
              <li key={c}>
                <button
                  type="button"
                  onClick={() => go(c)}
                  className="rounded-full border-2 bg-[#2a1d16]/70 px-3 py-1 text-sm font-bold text-[#efe6d2] backdrop-blur transition-colors hover:bg-[#2a1d16] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  style={{ borderColor: GENRE_COLOR[c] }}
                >
                  {vocab.categories[c]}
                </button>
              </li>
            ))}
          </ul>
          <ul className="mt-2 flex flex-wrap gap-2" aria-label="Around the shop">
            {AROUND.map(({ id, label, icon: Icon }) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => go(id)}
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#efe6d2]/40 bg-[#2a1d16]/70 px-3 py-1 text-sm font-bold text-[#efe6d2] backdrop-blur transition-colors hover:border-[#efe6d2] hover:bg-[#2a1d16] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <Icon size={14} aria-hidden="true" />
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="max-w-md text-right text-[#efe6d2] max-sm:sr-only" style={{ textShadow: '0 2px 16px rgba(0,0,0,0.6)' }}>
          <p className="inline-block -rotate-2 bg-[#d1a447] px-2 py-0.5 text-[0.7rem] font-black uppercase tracking-[0.25em] text-[#2a1d16] [text-shadow:none]">Now showing</p>
          <h1 className="mt-3 text-4xl font-black uppercase leading-none sm:text-6xl">{catalog.about.name}</h1>
          <p className="mt-2 text-lg text-[#efe6d2]/85">{catalog.about.headline}</p>
        </div>
      </div>

      {seat === 'aisle' && here && (
        <AisleUi
          aisle={here}
          inspect={inspect}
          onInspect={inspectTape}
          onPlay={(slug) => {
            then.current = { play: slug };
            couch();
          }}
          onCouch={couch}
          inScene
        />
      )}

      {watching && section && (
        <Crt section={section} project={project} on={seat === 'watching'} onProject={setProject} onChange={change} onEject={eject} onGone={gone} onGo={goFromTv} />
      )}

      {seat === 'spot' && at === 'counter' && <Membership onLeave={couch} />}
      <ArcadePanel playing={arcade} controls={arcadeControls} onLeave={couch} />
      {/* The turntable's music: docked under the header while you walk about, the full player when you stand at it */}
      <JukeboxPlayer
        name="Turntable"
        dock="top"
        open={seat === 'spot' && at === 'records'}
        autoStart={loaded}
        indoors={indoors}
        soundOn={soundOn}
        onLeave={couch}
        onPlaying={setSpinning}
      />
    </div>,
    host,
  );
}
