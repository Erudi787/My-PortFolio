'use client';

import { Fragment, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Bloom, EffectComposer, N8AO, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import { RotateCcw } from 'lucide-react';
import { detectTier, type Tier } from '@/scene-core/three/capability';
import { clearEnter3d } from '@/scene-core/three/enter3d';
import type { PacmanControls } from '@/components/PacmanGame';
import { ambience } from '@/scene-core/audio/AmbienceEngine';
import SoundToggle from '@/scene-core/audio/SoundToggle';
import { useSoundOn } from '@/scene-core/audio/sound-pref';
import { catalog } from '@/scene-core/content/catalog';
import { vocab } from '@/variant/vocab';
import { ARCH, CORNER_STATIONS, CORNER_VCR } from '../hybrid3d/corner-data';
import RentalCorner, { AnnexStandIn, CornerLights, TvDeck } from '../hybrid3d/RentalCorner';
import AisleUi from '../store3d/AisleUi';
import { type Browse, INSERT_SECONDS } from '../store3d/Aisles';
import Crt from '../store3d/Crt';
import type { Play } from '../store3d/PlayDeck';
import { type AisleId, LOAD } from '../store3d/store-data';
import {
  ARCADE_PLAY_FOV,
  ARCADE_SCREEN,
  ARCADE_SCREEN_POS,
  DOOR_LOOK,
  DOOR_OPEN_AT,
  DOOR_OPEN_FOR,
  HOLD_SECONDS,
  JOURNEY_SECONDS,
  LOOK_BEATS,
  BREW_SECONDS,
  PATH,
  PICKUP_SECONDS,
  SERVE_SPOT,
  SHORTCUTS,
  START,
  STATIONS,
  type StationId,
  type StationTable,
  WALK_SECONDS,
  type WalkId,
} from './room-data';
import { ArcadePanel, ArcadeScreen } from './ArcadeScreen';
import { JukeboxModel } from './Jukebox';
import { JukeboxPlayer } from './JukeboxPlayer';
import MenuBook from './MenuBook';
import Motes from './Motes';
import Delivery from './Orders';
import { SECTIONS, type SectionId } from './pages';
import Surface, { type Reading } from './Surface';
import Outside from './Outside';
import { preloadModels } from './Prop';
import Room from './Room';
import TableMenu from './TableMenu';
import WindowPicker from './WindowPicker';

// Start fetching the props as soon as this chunk loads.
preloadModels();

// Shared between the camera rig (inside the canvas) and the DOM overlay.
interface Journey {
  t: number;
  done: boolean;
  skip: boolean;
  /** False until the room's models and textures have loaded; the walk waits for it. */
  ready: boolean;
  /**
   * Waiting on the doorstep for the visitor to choose to come in. Their click
   * is also the gesture browsers want before they play sound, so the door
   * chime and the jukebox are heard from the first step.
   */
  held: boolean;
  /** The doorstep view has already faded up from black (no second fade when the walk starts). */
  lit: boolean;
  /** One-shot beats, kept here so Replay can reset them. */
  chimed: boolean;
  arrived: boolean;
  /** Once seated: where you are, and a walk to another station if one is under way. */
  station: StationId;
  /** The leg under way; `then` holds the legs after it (the corner's couch is reached through the rental wall). */
  move: { from: StationId; to: StationId; t: number; then: StationId[] } | null;
  /** 1 while an order is coming or being read: the eyes drop to the table. */
  dip: number;
}

const UP = new THREE.Vector3(0, 1, 0);
const MOTE_AREA: [number, number, number] = [6, 2.6, 10];
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

interface RigRefs {
  journey: React.MutableRefObject<Journey>;
  door: React.MutableRefObject<number>;
  fade: React.MutableRefObject<HTMLDivElement | null>;
}

/**
 * The scene's field-of-view numbers are vertical and tuned for a landscape
 * window. On a narrower one (a phone held upright) the same vertical angle
 * leaves only a sliver of the room across, so widen it to keep roughly the
 * width a landscape window sees, up to a cap that keeps perspective sane.
 */
const DESIGN_ASPECT = 16 / 9;
const MAX_FOV = 96;
function fitFov(fov: number, aspect: number) {
  if (aspect >= DESIGN_ASPECT) return fov;
  const half = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (DESIGN_ASPECT / aspect);
  return Math.min(MAX_FOV, Math.max(fov, THREE.MathUtils.radToDeg(2 * Math.atan(half))));
}

const smooth = (x: number) => {
  const c = Math.min(Math.max(x, 0), 1);
  return c * c * (3 - 2 * c);
};

/**
 * The walk from one station to another, leg by leg: up toward the seat, then
 * out to the destination. The seat is only a stop when it is where you are
 * going: passing it, you walk on by standing (see the routes in Rig).
 */
function legs(stations: StationTable, a: StationId, b: StationId): StationId[] {
  // Next door (the arcade and the jukebox): straight over, without sitting down between.
  if (SHORTCUTS.some((s) => (s.a === a && s.b === b) || (s.a === b && s.b === a))) return [b];
  const up = (s: StationId) => {
    const out: StationId[] = [s];
    while (out[out.length - 1] !== 'seat') out.push(stations[out[out.length - 1]]?.from ?? 'seat');
    return out;
  };
  const ua = up(a);
  const ub = up(b);
  const meet = ua.find((s) => ub.includes(s))!;
  const path = [...ua.slice(1, ua.indexOf(meet) + 1), ...ub.slice(0, ub.indexOf(meet)).reverse()];
  return path.filter((s, i) => s !== 'seat' || i === path.length - 1);
}

function Rig({
  refs,
  stations,
  onArrive,
  onStation,
  onIndoors,
}: {
  refs: RigRefs;
  stations: StationTable;
  onArrive: () => void;
  onStation: (at: StationId) => void;
  /** Through the door (or back out on the doorstep for a replay). */
  onIndoors: (indoors: boolean) => void;
}) {
  const { journey, door, fade } = refs;
  const { camera, gl } = useThree();
  // Window-level pointer: the overlays above the canvas would otherwise swallow it.
  const pointer = useRef({ x: 0, y: 0 }).current;
  useEffect(() => {
    // A mouse looks where it points. A finger has no hover (the last tap would
    // leave the head turned), so on a touch screen you drag the view instead:
    // it stays where you leave it, and a drag is never taken as a tap.
    const drag = { id: -1, x: 0, y: 0, moved: 0 };
    const canvas = gl.domElement;
    // The drag is ours: without this the browser takes a sideways swipe as its
    // own (back navigation, panning) and cancels the pointer mid-drag.
    const touchAction = canvas.style.touchAction;
    canvas.style.touchAction = 'none';
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || e.target !== canvas) return;
      Object.assign(drag, { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 });
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
        return;
      }
      if (e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      // Drag the room: finger right turns the head left. A full screen's width is about a quarter turn.
      // Left stops with the window in view (past it is bare wall); right goes round to the counter and the rentals.
      pointer.x = THREE.MathUtils.clamp(pointer.x - (dx / window.innerWidth) * 2.4, -0.5, 1);
      pointer.y = THREE.MathUtils.clamp(pointer.y + (dy / window.innerHeight) * 1.6, -0.6, 0.6);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId === drag.id) drag.id = -1;
    };
    // The click that ends a drag is not a tap on whatever is under the finger.
    const click = (e: MouseEvent) => {
      if (drag.moved > 12) {
        e.stopPropagation();
        e.preventDefault();
      }
      drag.moved = 0;
    };
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('click', click, true);
    return () => {
      canvas.style.touchAction = touchAction;
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('click', click, true);
    };
  }, [pointer, gl]);
  const walk = useMemo(() => new THREE.CatmullRomCurve3(PATH.map((p) => new THREE.Vector3(...p))), []);
  const gaze = useMemo(() => new THREE.CatmullRomCurve3(LOOK_BEATS.map((p) => new THREE.Vector3(...p))), []);
  const start = useMemo(() => new THREE.Vector3(...START), []);
  const doorLook = useMemo(() => new THREE.Vector3(...DOOR_LOOK), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const yaw = useRef(0);
  // Each station from the one it hangs off (the seat, mostly) and back, through its waypoints.
  const routes = useMemo(() => {
    const out = new Map<string, { curve: THREE.CatmullRomCurve3; seconds: number }>();
    for (const [id, st] of Object.entries(stations) as [StationId, NonNullable<StationTable[StationId]>][]) {
      if (id === 'seat') continue;
      const from = st.from ?? 'seat';
      const pts = [stations[from]!.pos, ...st.via, st.pos].map((p) => new THREE.Vector3(...p));
      out.set(`${from}>${id}`, { curve: new THREE.CatmullRomCurve3(pts), seconds: st.seconds });
      out.set(`${id}>${from}`, { curve: new THREE.CatmullRomCurve3([...pts].reverse()), seconds: st.seconds });
    }
    // Past the seat without sitting down: from one station off the seat to
    // another, out along the first's waypoints and in along the second's,
    // leaving out the ones beside the chair.
    const seat = stations.seat.pos;
    const away = (p: [number, number, number]) => Math.hypot(p[0] - seat[0], p[2] - seat[2]) > 0.5;
    const offSeat = (Object.keys(stations) as StationId[]).filter((id) => id !== 'seat' && !stations[id]!.from);
    for (const a of offSeat) {
      for (const b of offSeat) {
        if (a === b) continue;
        const sa = stations[a]!;
        const sb = stations[b]!;
        const pts = [sa.pos, ...[...sa.via].reverse().filter(away), ...sb.via.filter(away), sb.pos].map((p) => new THREE.Vector3(...p));
        out.set(`${a}>${b}`, { curve: new THREE.CatmullRomCurve3(pts), seconds: (sa.seconds + sb.seconds) * 0.75 });
      }
    }
    for (const sc of SHORTCUTS) {
      const pts = [stations[sc.a]!.pos, ...sc.via, stations[sc.b]!.pos].map((p) => new THREE.Vector3(...p));
      out.set(`${sc.a}>${sc.b}`, { curve: new THREE.CatmullRomCurve3(pts), seconds: sc.seconds });
      out.set(`${sc.b}>${sc.a}`, { curve: new THREE.CatmullRomCurve3([...pts].reverse()), seconds: sc.seconds });
    }
    return out;
  }, [stations]);
  const lookA = useMemo(() => new THREE.Vector3(), []);
  const dipLook = useMemo(() => new THREE.Vector3(...SERVE_SPOT), []);
  const dipV = useRef(0);
  const lookB = useMemo(() => new THREE.Vector3(), []);
  // At the arcade: lean in until the cabinet's screen fills the view.
  const screen = useMemo(() => new THREE.Vector3(...ARCADE_SCREEN_POS), []);
  const leanPos = useMemo(() => new THREE.Vector3(), []);
  const leanV = useRef(0);
  const inside = useRef<boolean | null>(null);

  useFrame((state, dt) => {
    const j = journey.current;
    if (!j.ready || j.held) {
      camera.position.set(...START);
      camera.lookAt(doorLook);
      if (j.ready && !j.lit && fade.current) {
        j.lit = true;
        fade.current.style.transition = 'opacity 0.9s ease';
        fade.current.style.opacity = '0';
      }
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

    // Through the door: from here the weather is heard through the glass.
    const indoors = j.done || j.t > HOLD_SECONDS + 1.2;
    if (inside.current !== indoors) {
      inside.current = indoors;
      ambience.setIndoors(indoors);
      onIndoors(indoors);
    }

    const cam = camera as THREE.PerspectiveCamera;
    let fov: number;
    let bobAmp = 0;
    let bobT = j.t;
    if (!j.done && j.t < HOLD_SECONDS) {
      // At the door: a small lean in while it opens.
      const h = smooth(j.t / HOLD_SECONDS);
      camera.position.lerpVectors(start, v.set(...PATH[0]), h);
      look.copy(doorLook);
      fov = fitFov(70, cam.aspect);
    } else if (!j.done) {
      const e = ease(Math.min((j.t - HOLD_SECONDS) / WALK_SECONDS, 1));
      camera.position.copy(walk.getPoint(e));
      look.copy(gaze.getPoint(e));
      fov = fitFov(70 - 14 * e, cam.aspect);
      bobAmp = 1 - e;
    } else if (j.move) {
      // Up from the chair and over to a station (or back to the seat).
      const m = j.move;
      m.t += Math.min(dt, 0.1);
      const route = routes.get(`${m.from}>${m.to}`)!;
      const k = Math.min(m.t / route.seconds, 1);
      const e = ease(k);
      const a = stations[m.from]!;
      const b = stations[m.to]!;
      camera.position.copy(route.curve.getPoint(e));
      look.lerpVectors(lookA.set(...a.look), lookB.set(...b.look), smooth(k * 1.35));
      fov = fitFov(a.fov + (b.fov - a.fov) * e, cam.aspect);
      bobAmp = Math.sin(k * Math.PI) * 0.8;
      bobT = m.t;
      // Stepping back from the screen eases out of the lean instead of jumping.
      if (leanV.current > 0.001) {
        leanV.current *= Math.pow(0.002, Math.min(dt, 0.1));
        camera.position.lerp(leanPos, leanV.current);
        look.lerp(screen, leanV.current);
        fov += (ARCADE_PLAY_FOV - fov) * leanV.current;
      }
      if (k >= 1) {
        j.station = m.to;
        const [next, ...rest] = m.then;
        j.move = next ? { from: m.to, to: next, t: 0, then: rest } : null;
        if (!next) onStation(m.to);
      }
    } else {
      const st = stations[j.station]!;
      camera.position.set(...st.pos);
      look.set(...st.look);
      fov = fitFov(st.fov, cam.aspect);
      // An order on its way, or being read: look down at the table.
      if (j.station === 'seat') {
        dipV.current += (j.dip - dipV.current) * (1 - Math.pow(0.04, dt));
        look.lerp(dipLook, dipV.current * 0.72);
        fov -= 6 * dipV.current;
      }
      if (j.station === 'arcade') {
        // Far enough back that the whole screen fits, whatever the window shape.
        const half = Math.tan(THREE.MathUtils.degToRad(ARCADE_PLAY_FOV / 2));
        const d = Math.max((ARCADE_SCREEN.h * 1.35) / (2 * half), (ARCADE_SCREEN.w * 1.2) / (2 * half * cam.aspect));
        leanPos.set(screen.x + d, screen.y, screen.z);
        leanV.current += (1 - leanV.current) * (1 - Math.pow(0.03, Math.min(dt, 0.1)));
        camera.position.lerp(leanPos, leanV.current);
        look.lerp(screen, leanV.current);
        fov += (ARCADE_PLAY_FOV - fov) * leanV.current;
      }
    }
    camera.position.y += Math.sin(bobT * 6) * 0.018 * bobAmp;
    // Settled: a slow breath.
    if (j.done && !j.move && j.station !== 'arcade') camera.position.y += Math.sin(state.clock.elapsedTime * 0.9) * 0.006;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }

    // Seated (not walking anywhere): pointer parallax, and the pointer turns the head.
    const par = j.done && !j.move && j.station === 'seat' ? 1 - dipV.current : 0;
    camera.position.x += pointer.x * 0.3 * par;
    camera.position.y += pointer.y * 0.1 * par;
    look.y += pointer.y * 0.4 * par;
    yaw.current += (-pointer.x * 1.15 * par - yaw.current) * (1 - Math.pow(0.02, dt));
    v.copy(look).sub(camera.position).applyAxisAngle(UP, yaw.current);
    look.copy(camera.position).add(v);
    camera.lookAt(look);

    // Fade up from black.
    if (!j.done && !j.lit && fade.current) fade.current.style.opacity = String(1 - smooth(j.t / 0.9));

    if (j.done && !j.arrived) {
      j.arrived = true;
      if (fade.current) fade.current.style.opacity = '0';
      ambience.clink(); // sitting down: the cup meets the saucer
      onArrive();
    }
  });
  return null;
}

/**
 * The doorstep: the room is loaded and the door is in front of you. Coming in
 * is the visitor's choice, and that click lets the browser play the chime and
 * the jukebox (sound cannot start before one).
 */
function Doorstep({ onEnter }: { onEnter: () => void }) {
  return (
    <div className="absolute inset-x-0 bottom-[12%] flex flex-col items-center px-6 text-center" style={{ animation: 'cafe-doorstep 0.9s ease both' }}>
      <p className="font-serif text-4xl leading-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)] sm:text-5xl">{catalog.about.name}</p>
      <p className="mt-2 text-base text-white/85 drop-shadow-[0_1px_8px_rgba(0,0,0,0.6)]">{catalog.about.headline}</p>
      <button
        type="button"
        autoFocus
        onClick={onEnter}
        className="mt-7 rounded-full bg-amber-50 px-7 py-3 font-serif text-lg text-stone-900 shadow-lg transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white active:scale-[0.98]"
      >
        Step inside
      </button>
      <SoundToggle className="mt-4 border-white/25 bg-black/30 text-sm text-white/85 backdrop-blur hover:border-white/60" />
      <style>{'@keyframes cafe-doorstep{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}'}</style>
    </div>
  );
}

export default function CafeScene3D({
  onExit,
  instant = false,
  exitLabel = 'Leave',
  hybrid = false,
}: {
  onExit?: () => void;
  instant?: boolean;
  exitLabel?: string;
  /** The hybrid design: an arch in the right wall onto a video-rental corner. */
  hybrid?: boolean;
}) {
  const stations = useMemo<StationTable>(() => (hybrid ? { ...STATIONS, ...CORNER_STATIONS } : STATIONS), [hybrid]);
  // The rental corner: the tape in your hands, the genre on the panel, and the TV.
  const browse = useRef<Browse>({ inspect: null, t: 0, vcr: CORNER_VCR, insert: 0 });
  const play = useRef<Play>({ phase: 'idle', t: 0, section: null });
  const [inspect, setInspect] = useState<string | null>(null);
  const [genre, setGenre] = useState<AisleId>('client');
  const [tv, setTv] = useState<'off' | 'on' | 'ejecting'>('off');
  const [tape, setTape] = useState<string | null>(null);
  const tvTimer = useRef(0);
  const inspectTape = (slug: string | null) => {
    browse.current.inspect = slug;
    setInspect(slug);
  };
  /** The set goes dark (walking off, or a replay): no picture, no snow. */
  const tvOff = () => {
    window.clearTimeout(tvTimer.current);
    if (play.current.phase === 'watching') ambience.crt(false);
    Object.assign(play.current, { phase: 'idle', t: 0 });
    browse.current.insert = 0;
    setTv('off');
  };
  // ?t0=<seconds> starts the walk-in part-way (handy for reviewing a view mid-aisle).
  const t0 = Number(new URLSearchParams(window.location.search).get('t0')) || 0;
  const journey = useRef<Journey>({
    t: instant ? JOURNEY_SECONDS : t0,
    done: false,
    skip: false,
    ready: false,
    // Coming back to a room already walked into this visit, or a review link
    // that starts mid-walk: straight in, no doorstep.
    held: !instant && !t0,
    lit: false,
    chimed: false,
    arrived: false,
    station: 'seat',
    move: null,
    dip: 0,
  });
  const door = useRef(0);
  const fade = useRef<HTMLDivElement | null>(null);
  const farewell = useRef<HTMLDivElement | null>(null);
  const [arrived, setArrived] = useState(false);
  const [loaded, setLoaded] = useState(false);
  // The menu in your hands; the section you are reading; the order on its way;
  // what sits on the table; and the sections already served this visit.
  const [menuOpen, setMenuOpen] = useState(false);
  const [reading, setReading] = useState<Reading | null>(null);
  const [ordering, setOrdering] = useState<SectionId | null>(null);
  const [served, setServed] = useState<SectionId | null>(null);
  const [visited, setVisited] = useState<ReadonlySet<SectionId>>(() => new Set());
  const readTimer = useRef(0);
  /** A new order placed while the server is still out: brought next. */
  const pending = useRef<SectionId | null>(null);
  // The first order of a visit you fetch yourself: walk to the bar, the
  // barista pulls it (steam, hiss), it is set on the pass, you carry it back.
  const [pickup, setPickup] = useState<SectionId | null>(null);
  const [carrying, setCarrying] = useState<SectionId | null>(null);
  const walkUp = useRef<SectionId | null>(null);
  const walkedUp = useRef(false);
  const brew = useRef(0);
  const barTimers = useRef<number[]>([]);
  const clearBar = () => {
    barTimers.current.forEach((t) => window.clearTimeout(t));
    barTimers.current = [];
  };
  const hasOrder = !!(ordering || reading);
  useEffect(() => {
    journey.current.dip = hasOrder ? 1 : 0;
  }, [hasOrder]);
  useEffect(
    () => () => {
      window.clearTimeout(readTimer.current);
      clearBar();
    },
    [],
  );
  const [leaving, setLeaving] = useState(false);
  // Away from the seat (walking, or at the arcade).
  const [station, setStation] = useState<StationId>('seat');
  const [moving, setMoving] = useState(false);
  const [arcadeOpen, setArcadeOpen] = useState(false);
  // The jukebox: playing from the doorstep on; its panel shows while you stand at it.
  const [jukeboxOpen, setJukeboxOpen] = useState(false);
  const [jukePlaying, setJukePlaying] = useState(false);
  const [jukeDocked, setJukeDocked] = useState(false);
  // Through the door yet: on the doorstep the music is heard muffled from inside.
  const [indoors, setIndoors] = useState(false);
  // Music on: the room and the weather sit underneath it.
  useEffect(() => ambience.duck(jukePlaying ? 0.55 : 1), [jukePlaying]);
  useEffect(
    () => () => {
      ambience.duck(1);
      ambience.setIndoors(false);
    },
    [],
  );
  const arcadeControls = useRef<PacmanControls | null>(null);
  const soundOn = useSoundOn();
  /** Asked for while away from the seat: done once you sit back down. */
  const queued = useRef<{ kind: 'menu' } | { kind: 'section'; id: SectionId } | { kind: 'seat' } | { kind: 'walk'; id: WalkId } | null>(null);
  const [tier, setTier] = useState<Tier>('low');
  useEffect(() => setTier(detectTier()), []);

  // On the doorstep until the visitor steps inside.
  const [held, setHeld] = useState(journey.current.held);
  const enter = () => {
    journey.current.held = false;
    setHeld(false);
  };

  // Esc skips the walk-in (from the doorstep too: in and seated at once).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || journey.current.done) return;
      if (journey.current.held) {
        journey.current.held = false;
        setHeld(false);
      }
      journey.current.skip = true;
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

  const walkTo = (to: StationId) => {
    const j = journey.current;
    if (!j.done || j.move || j.station === to) return;
    setArcadeOpen(false);
    setJukeboxOpen(false);
    setMenuOpen(false);
    setReading(null);
    if (j.station === 'couch') tvOff();
    // The tape stays in your hands between the wall and the sofa; anywhere else it goes back.
    if (to !== 'rentals' && to !== 'couch') inspectTape(null);
    const [first, ...then] = legs(stations, j.station, to);
    j.move = { from: j.station, to: first, t: 0, then };
    setMoving(true);
  };
  const onStation = (at: StationId) => {
    setMoving(false);
    setStation(at);
    const fetching = walkUp.current;
    if (fetching && at === 'counter') {
      brew.current += 1; // the steam wand bursts, with its hiss
      setPickup(fetching); // made on the pass in front of you
      barTimers.current.push(
        window.setTimeout(
          () => {
            setPickup(null);
            setCarrying(fetching);
            walkTo('seat');
          },
          (BREW_SECONDS + PICKUP_SECONDS) * 1000,
        ),
      );
      return;
    }
    if (fetching && at === 'seat') {
      walkUp.current = null;
      setCarrying(null);
      ambience.clink();
      onPlaced(fetching);
      return;
    }
    // A page was chosen on the way over: turn straight back instead of playing.
    if (at !== 'seat' && queued.current) {
      walkTo('seat');
      return;
    }
    if (at === 'arcade') setArcadeOpen(true);
    if (at === 'jukebox') setJukeboxOpen(true);
    if (at === 'couch') {
      // The tape goes from your hands into the deck (clunk as it seats), snow
      // on the tube, then the picture.
      browse.current.insert = 1;
      tvTimer.current = window.setTimeout(() => {
        ambience.clunk();
        Object.assign(play.current, { phase: 'loading', t: LOAD.insert - 0.15 });
        tvTimer.current = window.setTimeout(() => {
          Object.assign(play.current, { phase: 'watching', t: 0 });
          ambience.crt(true);
          setTv('on');
        }, 750);
      }, INSERT_SECONDS * 1000);
    }
    if (at === 'seat' && queued.current) {
      const q = queued.current;
      queued.current = null;
      if (q.kind === 'menu') setMenuOpen(true);
      if (q.kind === 'section') order(q.id);
      if (q.kind === 'walk') walkTo(q.id);
    }
  };
  /** At the seat now? If not, remember what was asked and walk back first. */
  const atSeat = (intent: NonNullable<typeof queued.current>) => {
    const j = journey.current;
    if (j.station === 'seat' && !j.move) return true;
    queued.current = intent;
    if (j.station !== 'seat' && !j.move) {
      setArcadeOpen(false);
      setJukeboxOpen(false);
      walkTo('seat');
    }
    return false;
  };
  const read = (id: SectionId, delay: number) => {
    window.clearTimeout(readTimer.current);
    readTimer.current = window.setTimeout(() => setReading({ section: id, project: null }), delay);
  };
  // Choosing a section is an order. New ones are brought to the table; ones
  // you have already had this visit are simply there again.
  const order = (id: SectionId) => {
    // In the hybrid, projects are tapes in the rental corner.
    if (hybrid && id === 'projects') {
      rentals();
      return;
    }
    if (walkUp.current || !atSeat({ kind: 'section', id })) return;
    setMenuOpen(false);
    setReading(null);
    window.clearTimeout(readTimer.current);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (visited.has(id) || reduce) {
      pending.current = null;
      setServed(id);
      setVisited((v) => new Set(v).add(id));
      read(id, reduce ? 0 : 450);
    } else if (ordering) {
      pending.current = id; // the server is still out; this one comes next
    } else if (!walkedUp.current) {
      walkedUp.current = true;
      walkUp.current = id;
      walkTo('counter');
    } else {
      setOrdering(id);
    }
  };
  const onPlaced = (id: SectionId) => {
    setServed(id);
    setVisited((v) => new Set(v).add(id));
    if (!pending.current) read(id, 350);
  };
  const onDelivered = () => {
    const next = pending.current;
    pending.current = null;
    setOrdering(next);
  };
  const openMenu = () => {
    if (walkUp.current || !atSeat({ kind: 'menu' })) return;
    setReading(null);
    setMenuOpen(true);
  };
  const settle = () => {
    if (walkUp.current || !atSeat({ kind: 'seat' })) return;
    setMenuOpen(false);
    setReading(null);
  };
  // The arcade and the jukebox: a short walk from the seat, or straight along
  // the wall from the other one.
  const goTo = (id: WalkId) => {
    if (walkUp.current) return;
    const j = journey.current;
    if (j.move) return;
    if (j.station === id) {
      if (id === 'arcade') setArcadeOpen(true);
      else setJukeboxOpen(true);
    } else if (j.station !== 'seat' && legs(stations, j.station, id).includes('seat')) {
      queued.current = { kind: 'walk', id };
      walkTo('seat');
    } else {
      walkTo(id);
    }
  };

  // The rental corner: over to the wall (from wherever you are), a tape to the
  // sofa, and the TV's eject back to the wall.
  const rentals = () => {
    const j = journey.current;
    if (walkUp.current || j.move || !j.done) return;
    queued.current = null;
    if (j.station === 'couch') setTv('ejecting');
    else walkTo('rentals');
  };
  /** A tape taken off the shelf itself: the panel turns to its genre. */
  const pickFromShelf = (slug: string) => {
    const p = catalog.projects.find((x) => x.id === slug);
    if (p?.category) setGenre(p.category);
    inspectTape(slug);
  };
  const playTape = (slug: string) => {
    setTape(slug);
    inspectTape(slug);
    walkTo('couch');
  };
  const ejected = () => {
    ambience.crt(false);
    Object.assign(play.current, { phase: 'leaving', t: 0 });
    // The tape comes back out to your hands as you get up.
    browse.current.insert = 0;
    setTv('off');
    tvTimer.current = window.setTimeout(() => {
      Object.assign(play.current, { phase: 'idle', t: 0 });
      walkTo('rentals');
    }, 450);
  };
  // The TV's timers hold on to this; keep its identity steady across renders.
  const ejectedRef = useRef(ejected);
  ejectedRef.current = ejected;
  const onEjected = useCallback(() => ejectedRef.current(), []);

  // Replay: back out to the doorstep and walk in again.
  const replay = () => {
    window.clearTimeout(readTimer.current);
    clearBar();
    walkUp.current = null;
    walkedUp.current = false;
    setPickup(null);
    setCarrying(null);
    setMenuOpen(false);
    setReading(null);
    setOrdering(null);
    pending.current = null;
    setServed(null);
    setVisited(new Set());
    setArrived(false);
    setArcadeOpen(false);
    setJukeboxOpen(false);
    setMoving(false);
    setStation('seat');
    queued.current = null;
    tvOff();
    inspectTape(null);
    if (fade.current) {
      fade.current.style.transition = 'none';
      fade.current.style.opacity = '1';
    }
    Object.assign(journey.current, { t: 0, done: false, skip: false, held: false, lit: false, chimed: false, arrived: false, station: 'seat', move: null, dip: 0 });
  };

  const inRoom = arrived && !leaving;
  const seated = inRoom && station === 'seat' && !moving;
  // Free at the table: nothing in your hands and nothing on its way.
  const idle = seated && !menuOpen && !reading && !ordering;
  const navBtn = 'rounded-full px-2.5 py-1.5 text-sm sm:px-3 text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white';

  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.body), []);
  // The room is on screen (its own black first frame): lift the pre-paint cover.
  useEffect(() => {
    if (host) clearEnter3d();
  }, [host]);
  if (!host) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[60] bg-black"
      data-cafe3d={arrived ? 'arrived' : !loaded ? 'loading' : held ? 'doorstep' : 'walking'}
      data-station={moving ? 'moving' : station}
      // Room the jukebox's now-playing bar takes along the bottom; the menu,
      // the pages and the arcade controls sit above it.
      style={{ '--juke-bar': jukeDocked ? '3.5rem' : '0px' } as React.CSSProperties}
    >
      {/* Reading: the room softens once the menu is up in your hands */}
      <div className="absolute inset-0" style={{ filter: menuOpen || reading ? 'blur(3px) brightness(0.72)' : 'none', transition: `filter 0.6s ease ${menuOpen ? '0.35s' : '0s'}` }}>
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
        <Rig refs={{ journey, door, fade }} stations={stations} onArrive={() => setArrived(true)} onStation={onStation} onIndoors={setIndoors} />
        <TableMenu held={menuOpen} active={idle} onPick={openMenu} />
        <Delivery ordering={ordering} served={served} pickup={pickup} carrying={carrying} onSet={() => ambience.clink()} onPlaced={onPlaced} onDone={onDelivered} />
        <Outside />
        <JukeboxModel playing={jukePlaying} />
        <ArcadeScreen playing={arcadeOpen && station === 'arcade' && !moving} muted={!soundOn} controls={arcadeControls} />
        <Suspense fallback={null}>
          <Room tier={tier} doorRef={door} brewRef={brew} archRight={hybrid ? ARCH : undefined} onReady={() => {
            journey.current.ready = true;
            setLoaded(true);
          }} />
        </Suspense>
        {/* The corner streams in on its own, so the walk-in does not wait for it;
            until it has, plain walls stand behind the arch (never the sky). */}
        {hybrid && <CornerLights />}
        {hybrid && (
          <Suspense fallback={<AnnexStandIn />}>
            <RentalCorner browse={browse} here={station === 'rentals' && !moving ? 'all' : null} onPick={pickFromShelf} onArch={idle ? rentals : undefined}>
              <TvDeck play={play} />
            </RentalCorner>
          </Suspense>
        )}
        <Motes count={tier === 'high' ? 110 : 50} area={MOTE_AREA} center={[0, 0, 0]} />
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

      {/* Black at the start and the end */}
      <div
        ref={fade}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-black"
        style={{ opacity: 1, transition: instant ? 'opacity 0.8s ease' : 'none' }}
      />
      {/* While the room loads: a quiet line on black instead of a half-built room */}
      <p
        role="status"
        className="pointer-events-none absolute inset-x-0 bottom-[18%] text-center font-serif text-sm italic tracking-wide text-amber-50/60"
        style={{ opacity: loaded ? 0 : 1, transition: 'opacity 0.5s ease', animation: loaded ? 'none' : 'cafe-breathe 2.4s ease-in-out infinite' }}
      >
        {loaded ? '' : 'Opening up…'}
        <style>{'@keyframes cafe-breathe{0%,100%{opacity:.35}50%{opacity:1}}'}</style>
      </p>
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
        aria-hidden={!idle}
        className="pointer-events-none absolute left-0 top-[22%] max-w-xl px-6 sm:px-12"
        style={{
          opacity: idle ? 1 : 0,
          transform: idle ? 'none' : 'translateY(12px)',
          transition: 'opacity 1s ease 0.2s, transform 1s ease 0.2s',
          textShadow: '0 2px 24px rgba(0,0,0,0.75)',
        }}
      >
        <p className="font-serif text-[0.65rem] uppercase tracking-[0.25em] sm:text-xs sm:tracking-[0.35em] text-amber-100/80">{vocab.place} · Table for one</p>
        <h1 className="mt-3 font-serif text-5xl leading-[1.05] text-white sm:text-7xl">{catalog.about.name}</h1>
        <p className="mt-3 text-lg text-white/85">{catalog.about.headline}</p>
        <p className="mt-6 font-serif text-base italic text-amber-50/80">Pick up the menu on the table<span className="hidden md:inline">, or choose a page above</span>.</p>
      </div>

      <MenuBook visible={seated && !ordering && !reading} open={menuOpen} onOpenChange={setMenuOpen} onOrder={order} onWalk={goTo} visited={visited} />
      <Surface
        reading={seated ? reading : null}
        onProject={(slug) => setReading((r) => (r ? { ...r, project: slug } : r))}
        onClose={() => setReading(null)}
        onMenu={openMenu}
        onOrder={order}
      />
      {loaded && (
        <JukeboxPlayer
          open={jukeboxOpen && station === 'jukebox' && !moving}
          autoStart={loaded && !held && !leaving}
          indoors={indoors}
          onDock={setJukeDocked}
          hideBar={arcadeOpen || station === 'arcade'}
          soundOn={soundOn}
          onPlaying={setJukePlaying}
          ducked={tv === 'on'}
          onLeave={() => {
            setJukeboxOpen(false);
            walkTo('seat');
          }}
        />
      )}
      <ArcadePanel
        playing={arcadeOpen}
        controls={arcadeControls}
        onLeave={() => {
          setArcadeOpen(false);
          walkTo('seat');
        }}
      />

      {hybrid && station === 'rentals' && !moving && (
        // Clicks pass through to the tapes on the shelf; the panel's own buttons take theirs.
        <div className="pointer-events-none absolute inset-x-0 top-0" style={{ bottom: 'var(--juke-bar)' }}>
          <AisleUi
            aisle={genre}
            onAisle={setGenre}
            inspect={inspect}
            onInspect={inspectTape}
            onPlay={playTape}
            onCouch={() => walkTo('seat')}
            backLabel="Back to the table"
            inScene
          />
        </div>
      )}
      {hybrid && tv !== 'off' && tape && (
        <div className="absolute inset-x-0 top-0" style={{ bottom: 'var(--juke-bar)' }}>
          <Crt
            section="projects"
            project={tape}
            only="projects"
            on={tv === 'on'}
            onProject={(slug) => (slug ? setTape(slug) : setTv('ejecting'))}
            onChange={() => {}}
            onEject={() => setTv('ejecting')}
            onGone={onEjected}
            onGo={(to) => {
              if (to !== 'counter' && to !== 'records' && to !== 'arcade') setGenre(to as AisleId);
              setTv('ejecting');
            }}
          />
        </div>
      )}

      {/* Top bar once inside: plain links that open the book at a page (walking
          back to the seat first if you are over at the arcade) */}
      <header
        inert={!inRoom}
        className="absolute inset-x-0 top-0 flex h-14 items-center gap-1 px-2.5 sm:gap-2 sm:px-5"
        style={{
          background: 'linear-gradient(180deg, rgba(10,6,4,0.75), rgba(10,6,4,0))',
          opacity: inRoom ? 1 : 0,
          transition: 'opacity 0.9s ease',
        }}
      >
        <button type="button" onClick={settle} className="mr-auto rounded px-1 text-left text-white focus-visible:outline-2 focus-visible:outline-white">
          <span className="block whitespace-nowrap font-serif text-base leading-tight sm:text-lg">{catalog.about.name}</span>
          <span className="hidden text-[0.65rem] sm:block uppercase tracking-[0.3em] text-white/60">{vocab.place}</span>
        </button>
        <nav aria-label="Sections" className="hidden items-center md:flex">
          {SECTIONS.map((s) => {
            const here = reading?.section === s.id || (hybrid && s.id === 'projects' && (station === 'rentals' || station === 'couch'));
            return (
              <Fragment key={s.id}>
              {s.id === 'contact' && (
                <button
                  type="button"
                  aria-current={station === 'arcade' && !moving ? 'page' : undefined}
                  onClick={() => goTo('arcade')}
                  className={navBtn}
                  style={station === 'arcade' && !moving ? { background: 'rgba(255,255,255,0.14)', color: '#fff' } : undefined}
                >
                  Arcade
                </button>
              )}
              {s.id === 'contact' && (
                <button
                  type="button"
                  aria-current={station === 'jukebox' && !moving ? 'page' : undefined}
                  onClick={() => goTo('jukebox')}
                  className={navBtn}
                  style={station === 'jukebox' && !moving ? { background: 'rgba(255,255,255,0.14)', color: '#fff' } : undefined}
                >
                  Jukebox
                </button>
              )}
              <button
                key={s.id}
                type="button"
                aria-current={here ? 'page' : undefined}
                onClick={() => order(s.id)}
                className={s.id === 'contact' ? 'ml-1 rounded-full border border-amber-100/60 px-4 py-1.5 text-sm text-amber-50 hover:bg-amber-50/10 focus-visible:outline-2 focus-visible:outline-white' : navBtn}
                style={here ? { background: 'rgba(255,255,255,0.14)', color: '#fff' } : undefined}
              >
                {s.label}
              </button>
              </Fragment>
            );
          })}
        </nav>
        <WindowPicker />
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

      {loaded && held && <Doorstep onEnter={enter} />}
      {!arrived && !held && (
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
          {held && loaded ? 'Skip to the site' : exitLabel}
        </button>
      )}

    </div>,
    host,
  );
}

