'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Cup } from './Espresso';
import type { SectionId } from './pages';
import Prop, { MODELS } from './Prop';
import { SERVE_ARRIVE, SERVE_GONE, SERVE_PLACED, SERVE_SPOT, SERVER_FROM, SERVER_STAND } from './room-data';
import { paperSlip } from './textures';

// What each section arrives as. Everything sits on a local origin at table-top
// height, about 0.35 m across, so it fits the serving spot and the tray.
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

export function OrderItem({ section }: { section: SectionId }) {
  switch (section) {
    case 'about':
      // A house pour-over, with a card about the host.
      return (
        <group>
          <Cup position={[0.07, 0, 0.02]} rotation={0.4} steam />
          <Slip kind="card" title="About" size={[0.13, 0.11]} position={[-0.1, 0.002, 0.03]} rotation={0.3} />
        </group>
      );
    case 'experience':
      // A flat white and the bill: every job a line item.
      return (
        <group>
          <Cup position={[0.08, 0, -0.02]} rotation={-0.5} steam />
          <Slip kind="receipt" title="Experience" size={[0.07, 0.21]} position={[-0.08, 0.002, 0.02]} rotation={-0.25} />
        </group>
      );
    case 'projects':
      // A tasting board of pastries.
      return (
        <group rotation={[0, 0.35, 0]}>
          <Board w={0.34} d={0.14} />
          <Prop url={MODELS.croissant} height={0.05} position={[-0.1, 0.02, 0]} rotation={[0, 0.6, 0]} shadows={false} />
          <Prop url={MODELS.croissant} height={0.05} position={[0.0, 0.02, 0.01]} rotation={[0, 2.1, 0]} shadows={false} />
          <Prop url={MODELS.buns} height={0.06} position={[0.11, 0.02, 0]} shadows={false} />
        </group>
      );
    case 'skills':
      // A tasting flight: three small cups on a paddle.
      return (
        <group rotation={[0, -0.25, 0]}>
          <Board w={0.32} d={0.1} />
          {[-0.1, 0, 0.1].map((x) => (
            <Cup key={x} position={[x, 0.02, 0]} scale={0.62} />
          ))}
        </group>
      );
    case 'contact':
      // A napkin and a pen, to leave a note.
      return (
        <group>
          <Slip kind="napkin" title="Say hello" size={[0.17, 0.15]} position={[0, 0.002, 0]} rotation={0.2} />
          <mesh position={[0.11, 0.006, 0.02]} rotation={[Math.PI / 2, 0, 0.5]}>
            <cylinderGeometry args={[0.005, 0.005, 0.13, 8]} />
            <meshStandardMaterial color="#1f2a44" roughness={0.4} metalness={0.3} />
          </mesh>
        </group>
      );
  }
}

/** A placeholder server like the barista: walks in with a tray, sets it down, walks out. */
function ServerFigure({ walk, tray }: { walk: React.RefObject<number>; tray: React.ReactNode }) {
  const legs = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)];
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
  useFrame(({ clock }) => {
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
      <mesh position={[0, 0.92, 0.12]} material={mats.apron}>
        <boxGeometry args={[0.3, 0.5, 0.04]} />
      </mesh>
      <mesh position={[0, 1.58, 0]} material={mats.skin}>
        <sphereGeometry args={[0.105, 20, 16]} />
      </mesh>
      <mesh position={[0, 1.63, -0.01]} material={mats.hair}>
        <sphereGeometry args={[0.11, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {/* Forearms out to the tray */}
      {[-0.13, 0.13].map((x) => (
        <mesh key={x} position={[x, 1.02, 0.2]} rotation={[Math.PI / 2, 0, 0]} material={mats.shirt}>
          <capsuleGeometry args={[0.045, 0.24, 4, 10]} />
        </mesh>
      ))}
      <group position={[0, 1.06, 0.36]}>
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
 * The order on your table, and its delivery. When `ordering` is set the server
 * walks in from the counter side with it on a tray, sets it down at the serving
 * spot (`onPlaced`, the cue for the clink and the page), and walks back out
 * (`onDone`). `served` is what sits on the table between orders.
 */
export default function Delivery({
  ordering,
  served,
  onPlaced,
  onDone,
}: {
  ordering: SectionId | null;
  served: SectionId | null;
  onPlaced: (id: SectionId) => void;
  onDone: () => void;
}) {
  const t = useRef(0);
  const placed = useRef(false);
  const done = useRef(false);
  const current = useRef<SectionId | null>(null);
  const walk = useRef(0);
  const server = useRef<THREE.Group>(null);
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
    const s = server.current;
    if (!s) return;
    // A new order (checked here, not in an effect, so no frame runs on stale timing).
    if (current.current !== ordering) {
      current.current = ordering;
      t.current = 0;
      placed.current = false;
      done.current = false;
    }
    if (!ordering) {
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
    } else if (k < SERVE_PLACED) {
      s.position.copy(v.stand);
      s.rotation.y = faceIn + (faceTable - faceIn) * smooth((k - SERVE_ARRIVE) / 0.3);
    } else {
      const e = smooth((k - SERVE_PLACED) / (SERVE_GONE - SERVE_PLACED));
      s.position.lerpVectors(v.stand, v.from, e);
      s.rotation.y = faceIn + Math.PI;
      walking = e < 1 ? 1 : 0;
    }
    walk.current = walking;
    s.position.y = walking ? Math.abs(Math.sin(k * 7)) * 0.02 : 0;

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
        v.tray.set(0, 1.075, 0.36).applyMatrix4(s.matrixWorld);
        const e = smooth((k - SERVE_ARRIVE - 0.2) / (SERVE_PLACED - SERVE_ARRIVE - 0.2));
        v.p.lerpVectors(v.tray, v.spot, e);
        c.position.copy(v.p);
        c.position.y += Math.sin(e * Math.PI) * 0.1;
      } else if (k < SERVE_ARRIVE) {
        s.updateMatrixWorld();
        c.position.set(0, 1.075, 0.36).applyMatrix4(s.matrixWorld);
      }
    }
    if (!placed.current && k >= SERVE_PLACED) {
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
        <ServerFigure walk={walk} tray={null} />
      </group>
      {ordering && (
        <group ref={carried} visible={false}>
          <OrderItem section={ordering} />
        </group>
      )}
      {served && (
        <group ref={onTable} position={SERVE_SPOT}>
          <OrderItem section={served} />
        </group>
      )}
    </>
  );
}

