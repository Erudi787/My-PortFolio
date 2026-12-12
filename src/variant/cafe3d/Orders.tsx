'use client';

import { createContext, type MutableRefObject, useContext, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Cup, useStudioEnv } from './Espresso';
import type { SectionId } from './pages';
import { Apron, baristaReach } from './People';
import Prop, { MODELS } from './Prop';
import { BREW_SECONDS, PICKUP_SPOT, SERVE_ARRIVE, SERVE_BUILT, SERVE_GONE, SERVE_PLACED, SERVE_SPOT, SERVER_FROM, SERVER_STAND } from './room-data';
import Steam from './Steam';
import { paperSlip } from './textures';

// What each section arrives as. Everything sits on a local origin at table-top
// height, about 0.35 m across, so it fits the serving spot and the tray.
//
// `build` is how far along the order is being made (0 to 1): the coffee is
// poured, pastries are set on the board one at a time, the slip is laid down.
// At 0 only the base is there (an empty cup, a bare board, a folded napkin);
// without `build` the order is finished.
type Build = React.RefObject<number> | undefined;

/**
 * The server's free hand while they finish an order at your table: where it
 * reaches this frame (the pitcher's handle, a pastry on its way to the board),
 * and where their tray is. Only the order being served at the table has it;
 * elsewhere (the pass, your own hands, the table between orders) things move
 * on their own as before.
 */
interface Hand {
  /** Null for the barista at the pass: they work at the bar, not off a tray. */
  tray: THREE.Vector3 | null;
  reach: THREE.Vector3;
  on: boolean;
}
const HandCtx = createContext<MutableRefObject<Hand> | null>(null);
/** The server's tray sliding over to the holding hand: `target` side (+1 right reaching), `x` where it is now. */
interface TraySlide {
  target: number;
  x: number;
}
const TRAY_SLIDE = 0.17;
const tmp = new THREE.Vector3();

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);
const seg = (b: number, from: number, to: number) => clamp01((b - from) / (to - from));
const ease = (x: number) => x * x * (3 - 2 * x);

function Slip({ kind, title, size, position, rotation = 0 }: { kind: 'card' | 'receipt' | 'napkin'; title: string; size: [number, number]; position: [number, number, number]; rotation?: number }) {
  const map = useMemo(() => paperSlip(kind, title), [kind, title]);
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, rotation]}>
      <planeGeometry args={size} />
      <meshStandardMaterial map={map} roughness={0.9} />
    </mesh>
  );
}

function Board({ w, d }: { w: number; d: number }) {
  return (
    <mesh position={[0, 0.01, 0]}>
      <boxGeometry args={[w, 0.02, d]} />
      <meshStandardMaterial color="#8a5a34" roughness={0.75} />
    </mesh>
  );
}

/**
 * Set down at `at` between `from` and `to`. With the server's hand (at your
 * table) it waits on their tray and is carried over; otherwise it is lowered
 * into place.
 */
function Drop({ build, from, to, at, children }: { build: Build; from: number; to: number; at: [number, number, number]; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const hand = useContext(HandCtx);
  const home = useMemo(() => new THREE.Vector3(...at), [at]);
  const onTray = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const e = seg(build?.current ?? 1, from, to);
    const h = hand?.current;
    if (h?.tray && o.parent && e < 1) {
      // The tray, in the board's own frame (a little spread so they don't stack).
      o.parent.updateWorldMatrix(true, false);
      onTray.copy(h.tray);
      o.parent.worldToLocal(onTray);
      onTray.x += at[0] * 0.45;
      onTray.z += at[2] * 0.45;
      onTray.y += 0.012;
      const k = ease(e);
      o.visible = true;
      o.position.lerpVectors(onTray, home, k);
      o.position.y += Math.sin(k * Math.PI) * 0.08;
      o.rotation.y = (1 - k) * 0.5;
      if (e > 0) {
        o.getWorldPosition(h.reach);
        h.reach.y += 0.03;
        h.on = true;
      }
      return;
    }
    o.visible = e > 0;
    o.position.copy(home);
    o.position.y += (1 - ease(e)) * 0.14;
    o.rotation.y = (1 - ease(e)) * 0.5;
    // The barista at the pass lowers it by hand.
    if (h && e > 0 && e < 1) {
      o.getWorldPosition(h.reach);
      h.reach.y += 0.03;
      h.on = true;
    }
  });
  return <group ref={g}>{children}</group>;
}

/** Slid into place from the side (a card, a receipt, a pen). */
function Slide({ build, from, to, offset = [-0.12, 0.06, 0.05], children }: { build: Build; from: number; to: number; offset?: [number, number, number]; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const e = ease(seg(build?.current ?? 1, from, to));
    o.visible = e > 0;
    o.position.set(offset[0] * (1 - e), offset[1] * Math.sin((1 - e) * Math.PI * 0.5), offset[2] * (1 - e));
    o.rotation.y = (1 - e) * 0.6;
  });
  return <group ref={g}>{children}</group>;
}

/** Opened out flat from folded (the napkin). */
function Unfold({ build, from, to, children }: { build: Build; from: number; to: number; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const e = ease(seg(build?.current ?? 1, from, to));
    o.scale.set(0.35 + 0.65 * e, 1, 0.5 + 0.5 * e);
  });
  return <group ref={g}>{children}</group>;
}

// Inner radius of the cup at a height above the saucer (matches cupProfile).
const cupRadius = (y: number) => (y < 0.038 ? 0.03 + ((y - 0.014) / 0.024) * 0.008 : 0.038 + ((y - 0.038) / 0.03) * 0.006);

/** A cup filled from a small pitcher between `from` and `to`, then it steams. */
function BrewCup({ position, rotation = 0, scale = 1, steam = false, build, from, to }: { position: [number, number, number]; rotation?: number; scale?: number; steam?: boolean; build: Build; from: number; to: number }) {
  const env = useStudioEnv();
  const hand = useContext(HandCtx);
  const coffee = useRef<THREE.Mesh>(null);
  const stream = useRef<THREE.Mesh>(null);
  const pitcher = useRef<THREE.Group>(null);
  const wisp = useRef<THREE.Group>(null);
  const steel = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d9dde0', metalness: 1, roughness: 0.22, envMap: env, envMapIntensity: 1, side: THREE.DoubleSide }), [env]);
  const SPOUT = 0.24;
  useFrame(() => {
    const b = build?.current ?? 1;
    const f = seg(b, from, to);
    // The pitcher comes in a moment before the pour and leaves just after,
    // and is always gone by the end of the build (the last cup of the flight
    // pours almost to the end, and the build stops at exactly 1).
    const out = Math.min(to + 0.08, 1);
    const leave = out > to ? seg(b, to, out) : b >= to ? 1 : 0;
    // Never before the build starts: an order poured from the very start
    // (from < 0.08) would otherwise show the pitcher, and the server's hand on
    // it, while the order is still on its way over on the tray.
    const near = b > 0 ? seg(b, Math.max(from - 0.08, 0), from) * (1 - leave) : 0;
    const y = 0.014 + 0.054 * f;
    if (coffee.current) {
      coffee.current.visible = f > 0.01;
      coffee.current.position.y = y;
      coffee.current.scale.setScalar(cupRadius(y) / 0.04);
    }
    if (stream.current) {
      stream.current.visible = f > 0 && f < 1;
      const len = SPOUT - y;
      stream.current.scale.y = len;
      stream.current.position.y = y + len / 2;
    }
    if (pitcher.current) {
      pitcher.current.visible = near > 0.01;
      // Pivot on the rim: upright and higher on the way in, tipped over the cup to pour.
      pitcher.current.position.y = SPOUT + (1 - near) * 0.12;
      pitcher.current.rotation.z = 0.3 + 1.57 * near;
      // At your table the server holds it, by its handle.
      const h = hand?.current;
      if (h && near > 0.01) {
        pitcher.current.localToWorld(h.reach.set(0.054, -0.04, 0));
        h.on = true;
      }
    }
    if (wisp.current) wisp.current.visible = f >= 1;
  });
  return (
    <group position={position} rotation={[0, rotation, 0]} scale={scale}>
      <Cup position={[0, 0, 0]} liquid={false} />
      <mesh ref={coffee} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <circleGeometry args={[0.04, 24]} />
        <meshStandardMaterial color="#3a2214" roughness={0.3} />
      </mesh>
      <mesh ref={stream} visible={false}>
        <cylinderGeometry args={[0.0035, 0.0045, 1, 6]} />
        <meshStandardMaterial color="#4a2a16" roughness={0.25} />
      </mesh>
      {/* Small pitcher: its rim is the pivot, so tipped over it pours on the centre */}
      <group ref={pitcher} position={[0, SPOUT, 0]} visible={false}>
        <mesh position={[0, -0.04, 0]} material={steel}>
          <cylinderGeometry args={[0.028, 0.034, 0.08, 16, 1, true]} />
        </mesh>
        <mesh position={[0, -0.08, 0]} rotation={[Math.PI / 2, 0, 0]} material={steel}>
          <circleGeometry args={[0.034, 16]} />
        </mesh>
        <mesh position={[0.034, -0.04, 0]} rotation={[0, 0, -Math.PI / 2]} material={steel}>
          <torusGeometry args={[0.018, 0.004, 6, 12, Math.PI]} />
        </mesh>
      </group>
      {steam && (
        <group ref={wisp} visible={false}>
          <Steam position={[0, 0.08, 0]} count={36} height={0.3} size={0.11} />
        </group>
      )}
    </group>
  );
}

export function OrderItem({ section, build }: { section: SectionId; build?: Build }) {
  switch (section) {
    case 'about':
      // A house pour-over, with a card about the host.
      return (
        <group>
          <BrewCup position={[0.07, 0, 0.02]} rotation={0.4} steam build={build} from={0.05} to={0.65} />
          <Slide build={build} from={0.62} to={1}>
            <Slip kind="card" title="About" size={[0.13, 0.11]} position={[-0.1, 0.002, 0.03]} rotation={0.3} />
          </Slide>
        </group>
      );
    case 'experience':
      // A flat white and the bill: every job a line item.
      return (
        <group>
          <BrewCup position={[0.08, 0, -0.02]} rotation={-0.5} steam build={build} from={0.05} to={0.6} />
          <Slide build={build} from={0.58} to={1}>
            <Slip kind="receipt" title="Experience" size={[0.07, 0.21]} position={[-0.08, 0.002, 0.02]} rotation={-0.25} />
          </Slide>
        </group>
      );
    case 'projects':
      // A tasting board, the pastries set on it one at a time.
      return (
        <group rotation={[0, 0.35, 0]}>
          <Board w={0.4} d={0.18} />
          <Drop build={build} from={0.05} to={0.38} at={[-0.115, 0.02, 0]}>
            <Prop url={MODELS.croissant} height={0.06} fit={0.13} rotation={[0, 0.6, 0]} shadows={false} />
          </Drop>
          <Drop build={build} from={0.35} to={0.68} at={[0.0, 0.02, 0.01]}>
            <Prop url={MODELS.croissant} height={0.06} fit={0.13} rotation={[0, 2.1, 0]} shadows={false} />
          </Drop>
          <Drop build={build} from={0.65} to={0.98} at={[0.12, 0.02, 0]}>
            <Prop url={MODELS.buns} height={0.07} fit={0.12} shadows={false} />
          </Drop>
        </group>
      );
    case 'skills':
      // A plate of pastries, set down one at a time.
      return (
        <group rotation={[0, -0.25, 0]}>
          <mesh position={[0, 0.006, 0]}>
            <cylinderGeometry args={[0.14, 0.11, 0.012, 32]} />
            <meshStandardMaterial color="#f1ece2" roughness={0.35} />
          </mesh>
          <Drop build={build} from={0.08} to={0.5} at={[-0.05, 0.012, 0.01]}>
            <Prop url={MODELS.croissant} height={0.06} fit={0.13} rotation={[0, 1.2, 0]} shadows={false} />
          </Drop>
          <Drop build={build} from={0.5} to={0.95} at={[0.06, 0.012, -0.015]}>
            <Prop url={MODELS.buns} height={0.07} fit={0.11} shadows={false} />
          </Drop>
        </group>
      );
    case 'contact':
      // A napkin and a pen, to leave a note.
      return (
        <group>
          <Unfold build={build} from={0.05} to={0.55}>
            <Slip kind="napkin" title="Say hello" size={[0.17, 0.15]} position={[0, 0.002, 0]} rotation={0.2} />
          </Unfold>
          <Slide build={build} from={0.5} to={1} offset={[0.1, 0.05, -0.06]}>
            <mesh position={[0.11, 0.006, 0.02]} rotation={[Math.PI / 2, 0, 0.5]}>
              <cylinderGeometry args={[0.005, 0.005, 0.13, 8]} />
              <meshStandardMaterial color="#1f2a44" roughness={0.4} metalness={0.3} />
            </mesh>
          </Slide>
        </group>
      );
  }
}

/** A placeholder server like the barista: walks in with a tray, sets it down, walks out. */
function ServerFigure({
  walk,
  tray,
  forearms,
  slide,
}: {
  walk: React.RefObject<number>;
  tray: React.ReactNode;
  forearms?: MutableRefObject<(THREE.Mesh | null)[]>;
  slide?: MutableRefObject<TraySlide>;
}) {
  const legs = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)];
  const trayRef = useRef<THREE.Group>(null);
  const mats = useMemo(
    () => ({
      skin: new THREE.MeshStandardMaterial({ color: '#a8775a', roughness: 0.65 }),
      hair: new THREE.MeshStandardMaterial({ color: '#1d1510', roughness: 0.8 }),
      shirt: new THREE.MeshStandardMaterial({ color: '#e6dccb', roughness: 0.8 }),
      apron: new THREE.MeshStandardMaterial({ color: '#7a4a2c', roughness: 0.85 }),
      dark: new THREE.MeshStandardMaterial({ color: '#3a3430', roughness: 0.8 }),
    }),
    [],
  );
  useFrame(({ clock }, dt) => {
    // The tray eases over to the holding hand while the other one reaches.
    if (slide && trayRef.current) {
      const sl = slide.current;
      sl.x += (-sl.target * TRAY_SLIDE - sl.x) * Math.min(1, dt * 6);
      trayRef.current.position.x = sl.x;
    }
    const swing = Math.sin(clock.elapsedTime * 7) * 0.4 * (walk.current ?? 0);
    if (legs[0].current) legs[0].current.rotation.x = swing;
    if (legs[1].current) legs[1].current.rotation.x = -swing;
  });
  return (
    <group>
      {[-0.08, 0.08].map((x, i) => (
        <mesh key={x} ref={legs[i]} position={[x, 0.42, 0]} material={mats.dark}>
          <capsuleGeometry args={[0.065, 0.62, 4, 10]} />
        </mesh>
      ))}
      <mesh position={[0, 1.12, 0]} material={mats.shirt}>
        <capsuleGeometry args={[0.17, 0.42, 6, 14]} />
      </mesh>
      <Apron top={1.0} radius={0.17} color="#7a4a2c" />
      <mesh position={[0, 1.58, 0]} material={mats.skin}>
        <sphereGeometry args={[0.105, 20, 16]} />
      </mesh>
      <mesh position={[0, 1.63, -0.01]} material={mats.hair}>
        <sphereGeometry args={[0.11, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {/* Forearms out to the tray (the one nearer the work leaves it to reach: see ReachingArm) */}
      {[-0.13, 0.13].map((x, i) => (
        <mesh
          key={x}
          ref={(m) => {
            if (forearms) forearms.current[i] = m;
          }}
          position={[x, 1.02, 0.2]}
          rotation={[Math.PI / 2, 0, 0]}
          material={mats.shirt}
        >
          <capsuleGeometry args={[0.045, 0.24, 4, 10]} />
        </mesh>
      ))}
      <group ref={trayRef} position={[0, 1.06, 0.36]}>
        <mesh>
          <cylinderGeometry args={[0.22, 0.22, 0.015, 28]} />
          <meshStandardMaterial color="#3a2a1e" roughness={0.5} metalness={0.2} />
        </mesh>
        {tray}
      </group>
    </group>
  );
}

const smooth = (x: number) => {
  const c = Math.min(Math.max(x, 0), 1);
  return c * c * (3 - 2 * c);
};

/**
 * The server's arm, from the shoulder nearer the work to wherever their hand is
 * this frame (pouring, or carrying a pastry over). Drawn in world space; it
 * lives inside the moving order so it runs after the order has said where the
 * hand is, then clears it for the next frame.
 */
function ReachingArm({
  hand,
  server,
  forearms,
  tray,
  barista = false,
}: {
  hand: MutableRefObject<Hand>;
  server?: React.RefObject<THREE.Group | null>;
  /** The server's own forearms (left, right): the reaching side's is hidden, so there are never three hands. */
  forearms?: MutableRefObject<(THREE.Mesh | null)[]>;
  /** Which side is reaching (+1 right, -1 left, 0 none): the tray moves over to the holding hand, out of the arm's way. */
  tray?: MutableRefObject<TraySlide>;
  /** The barista at the pass: reach from their shoulder, and their own arm steps aside. */
  barista?: boolean;
}) {
  const upper = useRef<THREE.Mesh>(null);
  const fore = useRef<THREE.Mesh>(null);
  const palm = useRef<THREE.Mesh>(null);
  const v = useMemo(
    () => ({
      a: new THREE.Vector3(),
      b: new THREE.Vector3(),
      elbow: new THREE.Vector3(),
      bend: new THREE.Vector3(),
      dir: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      up: new THREE.Vector3(0, 1, 0),
    }),
    [],
  );
  const skin = useMemo(() => new THREE.MeshStandardMaterial({ color: '#a8775a', roughness: 0.65 }), []);
  const sleeve = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e6dccb', roughness: 0.8 }), []);
  // Gone with the order: both forearms back on the tray, the tray back in the middle.
  useEffect(
    () => () => {
      forearms?.current.forEach((f) => {
        if (f) f.visible = true;
      });
      if (tray) tray.current.target = 0;
      if (barista) baristaReach.busy = false;
    },
    [forearms, tray, barista],
  );
  // A segment of the arm (a unit-height cylinder) laid from one world point to another.
  const lay = (m: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3) => {
    const parent = m.parent!;
    v.dir.subVectors(to, from);
    const len = Math.max(v.dir.length(), 0.02);
    v.q.setFromUnitVectors(v.up, v.dir.normalize());
    parent.getWorldQuaternion(m.quaternion).invert().multiply(v.q);
    m.position.copy(parent.worldToLocal(tmp.copy(from).lerp(to, 0.5)));
    m.scale.set(1, len, 1);
  };
  useFrame(() => {
    const h = hand.current;
    const s = server?.current;
    const u = upper.current;
    const f = fore.current;
    const p = palm.current;
    if (!u || !f || !p) return;
    const on = h.on && (barista || !!s?.visible);
    h.on = false;
    u.visible = f.visible = p.visible = on;
    if (barista) baristaReach.busy = on;
    const [left, right] = forearms?.current ?? [];
    if (left) left.visible = true;
    if (right) right.visible = true;
    if (tray) tray.current.target = 0;
    if (!on || !u.parent) return;
    let shoulder: THREE.Vector3;
    if (barista || !s) {
      if (!barista) return;
      shoulder = v.a.copy(baristaReach.shoulder);
      v.bend.set(0, -1, 0);
    } else {
      // The nearer shoulder.
      s.updateMatrixWorld();
      v.a.set(0.19, 1.34, 0.04).applyMatrix4(s.matrixWorld);
      v.b.set(-0.19, 1.34, 0.04).applyMatrix4(s.matrixWorld);
      const rightSide = v.a.distanceToSquared(h.reach) < v.b.distanceToSquared(h.reach);
      shoulder = rightSide ? v.a : v.b;
      // That arm comes off the tray to do the work; the other one holds it, and
      // takes the tray over to its own side so the reach doesn't go through it.
      if (rightSide && right) right.visible = false;
      if (!rightSide && left) left.visible = false;
      if (tray) tray.current.target = rightSide ? 1 : -1;
      // The elbow bends out to that side and down, away from the tray.
      v.bend.set(rightSide ? 1 : -1, -1, 0).transformDirection(s.matrixWorld);
    }
    // Two segments of UPPER each: when the reach is shorter than the arm, the
    // elbow comes out along the bend, square to the line from shoulder to hand.
    const UPPER = 0.32;
    v.dir.subVectors(h.reach, shoulder);
    const d = v.dir.length();
    v.dir.normalize();
    v.bend.addScaledVector(v.dir, -v.bend.dot(v.dir)).normalize();
    const out = d < UPPER * 2 ? Math.sqrt(UPPER * UPPER - (d / 2) * (d / 2)) : 0;
    v.elbow.copy(shoulder).lerp(h.reach, 0.5).addScaledVector(v.bend, out);
    u.parent.updateWorldMatrix(true, false);
    lay(u, shoulder, v.elbow);
    lay(f, v.elbow, h.reach);
    p.position.copy(u.parent.worldToLocal(tmp.copy(h.reach)));
  });
  return (
    <>
      <mesh ref={upper} visible={false} material={sleeve}>
        <cylinderGeometry args={[0.042, 0.037, 1, 10]} />
      </mesh>
      <mesh ref={fore} visible={false} material={sleeve}>
        <cylinderGeometry args={[0.037, 0.032, 1, 10]} />
      </mesh>
      <mesh ref={palm} visible={false} material={skin}>
        <sphereGeometry args={[0.035, 12, 10]} />
      </mesh>
    </>
  );
}

/** Your first order, carried back from the bar in front of you. */
function InHands({ section }: { section: SectionId }) {
  const { camera } = useThree();
  const g = useRef<THREE.Group>(null);
  const fwd = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (!g.current) return;
    camera.getWorldDirection(fwd);
    fwd.y = 0;
    fwd.normalize();
    g.current.position.copy(camera.position).addScaledVector(fwd, 0.55);
    g.current.position.y -= 0.27;
    g.current.rotation.y = Math.atan2(fwd.x, fwd.z);
  });
  return (
    <group ref={g}>
      <OrderItem section={section} />
    </group>
  );
}

/**
 * The order on your table, and its delivery. When `ordering` is set the server
 * walks in from the counter side with it on a tray, sets it down at the serving
 * spot (`onPlaced`, the cue for the clink and the page), and walks back out
 * (`onDone`). `served` is what sits on the table between orders.
 */
export default function Delivery({
  ordering,
  served,
  pickup,
  carrying,
  onSet,
  onPlaced,
  onDone,
}: {
  ordering: SectionId | null;
  served: SectionId | null;
  /** Set on the pass at the bar, waiting for you (the first order's walk-up). */
  pickup: SectionId | null;
  /** In your hands on the way back to the table. */
  carrying: SectionId | null;
  /** The base is set on the table (the clink). */
  onSet: () => void;
  /** Finished at the table: the cue for the page. */
  onPlaced: (id: SectionId) => void;
  onDone: () => void;
}) {
  // How far each order is being made: at the table after it is set down, and
  // on the pass while you wait at the bar.
  const tableBuild = useRef(0);
  const passBuild = useRef(0);
  const passFor = useRef<SectionId | null>(null);
  const set = useRef(false);
  const t = useRef(0);
  const placed = useRef(false);
  const done = useRef(false);
  const current = useRef<SectionId | null>(null);
  const walk = useRef(0);
  const hand = useRef<Hand>({ tray: new THREE.Vector3(), reach: new THREE.Vector3(), on: false });
  const server = useRef<THREE.Group>(null);
  const forearms = useRef<(THREE.Mesh | null)[]>([]);
  // The barista's hand, for the order made on the pass while you wait at the bar.
  const slide = useRef<TraySlide>({ target: 0, x: 0 });
  const passHand = useRef<Hand>({ tray: null, reach: new THREE.Vector3(), on: false });
  const carried = useRef<THREE.Group>(null);
  const onTable = useRef<THREE.Group>(null);
  const v = useMemo(
    () => ({
      from: new THREE.Vector3(SERVER_FROM[0], 0, SERVER_FROM[1]),
      stand: new THREE.Vector3(SERVER_STAND[0], 0, SERVER_STAND[1]),
      spot: new THREE.Vector3(...SERVE_SPOT),
      tray: new THREE.Vector3(),
      p: new THREE.Vector3(),
    }),
    [],
  );
  const faceIn = Math.atan2(v.stand.x - v.from.x, v.stand.z - v.from.z);
  const faceTable = Math.atan2(v.spot.x - v.stand.x, v.spot.z - v.stand.z);

  useFrame((_, dt) => {
    if (passFor.current !== pickup) {
      passFor.current = pickup;
      passBuild.current = 0;
    }
    // Idle progress rests at 0, so a new order never shows finished for a frame.
    passBuild.current = pickup ? Math.min(passBuild.current + Math.min(dt, 0.1) / BREW_SECONDS, 1) : 0;
    const s = server.current;
    if (!s) return;
    // A new order (checked here, not in an effect, so no frame runs on stale timing).
    if (current.current !== ordering) {
      current.current = ordering;
      t.current = 0;
      placed.current = false;
      set.current = false;
      done.current = false;
      tableBuild.current = 0;
    }
    if (!ordering) {
      tableBuild.current = 0;
      s.visible = false;
      if (onTable.current) onTable.current.visible = true;
      return;
    }
    t.current += Math.min(dt, 0.1);
    const k = t.current;
    s.visible = k < SERVE_GONE;
    let walking = 0;
    if (k < SERVE_ARRIVE) {
      const e = smooth(k / SERVE_ARRIVE);
      s.position.lerpVectors(v.from, v.stand, e);
      s.rotation.y = faceIn;
      walking = 1;
    } else if (k < SERVE_BUILT) {
      // Set it down, and stay to pour and plate it.
      s.position.copy(v.stand);
      s.rotation.y = faceIn + (faceTable - faceIn) * smooth((k - SERVE_ARRIVE) / 0.3);
    } else {
      const e = smooth((k - SERVE_BUILT) / (SERVE_GONE - SERVE_BUILT));
      s.position.lerpVectors(v.stand, v.from, e);
      s.rotation.y = faceIn + Math.PI;
      walking = e < 1 ? 1 : 0;
    }
    walk.current = walking;
    s.position.y = walking ? Math.abs(Math.sin(k * 7)) * 0.02 : 0;
    // Where the tray is this frame, for the hand that finishes the order.
    s.updateMatrixWorld();
    hand.current.tray?.set(slide.current.x, 1.075, 0.36).applyMatrix4(s.matrixWorld);

    // The old order is cleared when the new one arrives; the new one travels
    // from the tray to the table.
    // Swap without a gap: the carried copy stays until the table shows the new order.
    if (onTable.current) onTable.current.visible = k < SERVE_ARRIVE || served === ordering;
    const c = carried.current;
    if (c) {
      c.visible = k < SERVE_PLACED || served !== ordering;
      if (k >= SERVE_ARRIVE && k < SERVE_PLACED) {
        // Tray position in world space, then down onto the table.
        s.updateMatrixWorld();
        v.tray.set(slide.current.x, 1.075, 0.36).applyMatrix4(s.matrixWorld);
        const e = smooth((k - SERVE_ARRIVE - 0.2) / (SERVE_PLACED - SERVE_ARRIVE - 0.2));
        v.p.lerpVectors(v.tray, v.spot, e);
        c.position.copy(v.p);
        c.position.y += Math.sin(e * Math.PI) * 0.1;
      } else if (k < SERVE_ARRIVE) {
        s.updateMatrixWorld();
        c.position.set(slide.current.x, 1.075, 0.36).applyMatrix4(s.matrixWorld);
      } else {
        c.position.copy(v.spot);
      }
    }
    tableBuild.current = smooth((k - SERVE_PLACED) / (SERVE_BUILT - SERVE_PLACED));
    if (!set.current && k >= SERVE_PLACED) {
      set.current = true;
      onSet();
    }
    if (!placed.current && k >= SERVE_BUILT) {
      placed.current = true;
      onPlaced(ordering);
    }
    if (!done.current && k >= SERVE_GONE) {
      done.current = true;
      onDone();
    }
  });

  return (
    <>
      <group ref={server} visible={false}>
        <ServerFigure walk={walk} tray={null} forearms={forearms} slide={slide} />
      </group>
      {ordering && (
        <group ref={carried} visible={false}>
          <HandCtx.Provider value={hand}>
            <OrderItem section={ordering} build={tableBuild} />
          </HandCtx.Provider>
          {/* After the order, so it draws where the hand reached this frame */}
          <ReachingArm hand={hand} server={server} forearms={forearms} tray={slide} />
        </group>
      )}
      {served && !carrying && (
        <group ref={onTable} position={SERVE_SPOT}>
          <OrderItem section={served} />
        </group>
      )}
      {pickup && (
        <group position={PICKUP_SPOT} rotation={[0, -Math.PI / 2, 0]}>
          <HandCtx.Provider value={passHand}>
            <OrderItem section={pickup} build={passBuild} />
          </HandCtx.Provider>
          <ReachingArm hand={passHand} barista />
        </group>
      )}
      {carrying && <InHands section={carrying} />}
    </>
  );
}

