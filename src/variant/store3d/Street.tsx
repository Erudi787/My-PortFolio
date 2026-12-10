'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { TimeOfDay } from '@/scene-core/scene/scene-types';
import { DISPLAY, DOOR, FACADE_HEIGHT, HALF_W, SHOP, STREET } from './store-data';
import { asphalt, iconSign, paving, shopSign, shutter, windows } from './store-textures';
import { glow, TBox, TCyl, paint } from './paint';

const WALL = '#e8c9a3';
const TRIM = '#4a3326';
const KERB = 0.12;

/** Sky dome: a painted gradient, dusk by day and deep violet by night. */
function Sky({ time }: { time: TimeOfDay }) {
  const map = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 256;
    const g = c.getContext('2d')!;
    const grad = g.createLinearGradient(0, 0, 0, 256);
    if (time === 'day') {
      grad.addColorStop(0, '#5f6fd0');
      grad.addColorStop(0.45, '#a88596');
      grad.addColorStop(0.62, '#ff9a8b');
      grad.addColorStop(0.72, '#ffd08a');
      grad.addColorStop(1, '#ffd08a');
    } else {
      grad.addColorStop(0, '#07071c');
      grad.addColorStop(0.5, '#1c1748');
      grad.addColorStop(0.7, '#4d3a3e');
      grad.addColorStop(1, '#4d3a3e');
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [time]);
  return (
    <mesh>
      <sphereGeometry args={[90, 24, 16]} />
      <meshBasicMaterial map={map} side={THREE.BackSide} depthWrite={false} fog={false} />
    </mesh>
  );
}

/** The glass door: hinged on its left edge, it swings into the shop as `open` goes 0 → 1. */
function Door({ open }: { open: React.RefObject<number> }) {
  const hinge = useRef<THREE.Group>(null);
  const w = DOOR.x1 - DOOR.x0;
  useFrame(() => {
    if (hinge.current) hinge.current.rotation.y = (open.current ?? 0) * 1.45;
  });
  const glass = useMemo(() => new THREE.MeshBasicMaterial({ color: '#9fe6f0', transparent: true, opacity: 0.18, depthWrite: false }), []);
  return (
    <group ref={hinge} position={[DOOR.x0, 0, 0.02]}>
      {/* frame */}
      <TBox p={[w / 2, DOOR.height - 0.04, 0]} s={[w, 0.08, 0.06]} c={TRIM} />
      <TBox p={[w / 2, 0.04, 0]} s={[w, 0.08, 0.06]} c={TRIM} />
      <TBox p={[0.04, DOOR.height / 2, 0]} s={[0.08, DOOR.height, 0.06]} c={TRIM} />
      <TBox p={[w - 0.04, DOOR.height / 2, 0]} s={[0.08, DOOR.height, 0.06]} c={TRIM} />
      <mesh position={[w / 2, DOOR.height / 2, 0]} material={glass}>
        <planeGeometry args={[w - 0.16, DOOR.height - 0.16]} />
      </mesh>
      {/* push bar and an OPEN plate */}
      <TBox p={[w - 0.16, 1.05, 0.05]} s={[0.04, 0.5, 0.04]} c="#d9dde6" />
      <TBox p={[w / 2, 1.55, 0.035]} s={[0.4, 0.14, 0.01]} mat={glow('#b5615a', 1.6)} />
    </group>
  );
}

/** A neighbour's shopfront with its shutter down (or lit and open), and two storeys of flats above. */
function Neighbour({ x0, x1, seed, lit, icon, sign }: { x0: number; x1: number; seed: number; lit: boolean; icon: 'bowl' | 'cup' | 'star'; sign: string }) {
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const T = useMemo(
    () => ({ win: windows(seed, Math.round(w / 1.4), 3, seed % 2 ? '#c9a8a0' : '#a8b4c9'), shut: shutter(seed), sign: iconSign(icon, sign) }),
    [seed, w, icon, sign],
  );
  const h = FACADE_HEIGHT + (seed % 3) * 0.9;
  return (
    <group>
      <TBox p={[cx, h / 2, -2]} s={[w, h, 4]} c={seed % 2 ? '#d9b8a8' : '#b8c3d9'} />
      <mesh position={[cx, (SHOP.height + h) / 2, 0.01]} material={paint('#ffffff', T.win)}>
        <planeGeometry args={[w - 0.2, h - SHOP.height - 0.2]} />
      </mesh>
      {/* ground floor: shutter or a lit front */}
      <mesh position={[cx, 1.35, 0.01]} material={lit ? glow('#ffcf8a', 0.9) : paint('#ffffff', T.shut)}>
        <planeGeometry args={[w - 1.2, 2.5]} />
      </mesh>
      <TBox p={[cx, 2.95, 0.25]} s={[w - 0.8, 0.5, 0.3]} mat={glow('#ffffff', 1.1, T.sign)} />
      <TBox p={[cx, SHOP.height + 0.05, 0.15]} s={[w, 0.12, 0.3]} c={TRIM} />
    </group>
  );
}

/** A drinks machine on the pavement, its front lit. */
function Vending({ x }: { x: number }) {
  return (
    <group position={[x, KERB, 0.45]}>
      <TBox p={[0, 0.95, 0]} s={[0.9, 1.9, 0.7]} c="#9e4a48" />
      <TBox p={[0, 1.2, 0.351]} s={[0.7, 0.9, 0.01]} mat={glow('#e8f6ff', 1.2)} />
      {[0, 1, 2].map((r) =>
        [0, 1, 2, 3].map((k) => <TBox key={`${r}${k}`} p={[-0.24 + k * 0.16, 1.48 - r * 0.28, 0.36]} s={[0.1, 0.2, 0.02]} c={['#d1a447', '#5f8f88', '#c0703f', '#6f5a73'][(r + k) % 4]} />),
      )}
      <TBox p={[0, 0.45, 0.36]} s={[0.6, 0.18, 0.02]} c="#2a1d16" />
    </group>
  );
}

/** Utility pole with its cables sagging across the street. */
function Pole({ x, z }: { x: number; z: number }) {
  const cables = useMemo(() => {
    const out: THREE.TubeGeometry[] = [];
    const ends: [THREE.Vector3, THREE.Vector3][] = [
      [new THREE.Vector3(x, 7.4, z), new THREE.Vector3(x + 14, 7.2, z)],
      [new THREE.Vector3(x, 7.0, z), new THREE.Vector3(x - 10, 7.1, z)],
      [new THREE.Vector3(x, 7.2, z), new THREE.Vector3(x + 9, 6.6, z + 8)],
      [new THREE.Vector3(x, 6.8, z), new THREE.Vector3(x + 3, 5.6, 0.3)],
    ];
    for (const [a, b] of ends) {
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 0.6;
      out.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 24, 0.015, 4));
    }
    return out;
  }, [x, z]);
  return (
    <group>
      <TCyl p={[x, 4, z]} args={[0.11, 0.14, 8]} c="#6b6470" />
      <TBox p={[x, 7.3, z]} s={[1.4, 0.1, 0.1]} c="#4a4450" />
      <TCyl p={[x + 0.35, 6.6, z]} args={[0.16, 0.16, 0.5]} c="#7d7684" />
      {cables.map((geo, i) => (
        <mesh key={i} geometry={geo} material={paint('#2a1d16')} />
      ))}
    </group>
  );
}

/** Street lamp: a post, an arm, a warm head and the light it throws. */
function Lamp({ x, z, night }: { x: number; z: number; night: boolean }) {
  return (
    <group>
      <TCyl p={[x, 2.6, z]} args={[0.06, 0.08, 5.2]} c="#3a3a48" />
      <TBox p={[x - 0.5, 5.15, z]} s={[1.0, 0.07, 0.07]} c="#3a3a48" />
      <TBox p={[x - 0.95, 5.05, z]} s={[0.4, 0.12, 0.22]} mat={glow('#ffe2a8', night ? 2.2 : 0.9)} />
      {night && <pointLight position={[x - 0.95, 4.8, z]} color="#ffc98a" intensity={14} distance={9} decay={1.6} />}
    </group>
  );
}

export default function Street({ time, door }: { time: TimeOfDay; door: React.RefObject<number> }) {
  const night = time === 'night';
  const T = useMemo(() => ({ sign: shopSign(), road: asphalt(), pave: paving(), flats: windows(11, 5, 3, '#e8c9a3') }), []);
  const W = HALF_W;
  const depth = 0.25;
  const roadZ = STREET.pavement;
  const roadEnd = roadZ + STREET.road;

  return (
    <group>
      <Sky time={time} />

      {/* Ground: pavement, kerb, road, far pavement */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, KERB, roadZ / 2]} material={paint('#ffffff', T.pave)}>
        <planeGeometry args={[40, roadZ]} />
      </mesh>
      <TBox p={[0, KERB / 2, roadZ]} s={[40, KERB, 0.18]} c="#9a9ca8" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, roadZ + STREET.road / 2]} material={paint('#ffffff', T.road)}>
        <planeGeometry args={[40, STREET.road]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, KERB, roadEnd + STREET.farPavement / 2]} material={paint('#ffffff', T.pave)}>
        <planeGeometry args={[40, STREET.farPavement]} />
      </mesh>

      {/* The shop's front wall, around the door and the display window */}
      <TBox cast p={[(-W + DOOR.x0) / 2, SHOP.height / 2, -depth / 2]} s={[DOOR.x0 + W, SHOP.height, depth]} c={WALL} />
      <TBox cast p={[(DOOR.x0 + DOOR.x1) / 2, (DOOR.height + SHOP.height) / 2, -depth / 2]} s={[DOOR.x1 - DOOR.x0, SHOP.height - DOOR.height, depth]} c={WALL} />
      <TBox cast p={[(DOOR.x1 + DISPLAY.x0) / 2, SHOP.height / 2, -depth / 2]} s={[DISPLAY.x0 - DOOR.x1, SHOP.height, depth]} c={WALL} />
      <TBox cast p={[(DISPLAY.x0 + DISPLAY.x1) / 2, DISPLAY.sill / 2, -depth / 2]} s={[DISPLAY.x1 - DISPLAY.x0, DISPLAY.sill, depth]} c={TRIM} />
      <TBox cast p={[(DISPLAY.x0 + DISPLAY.x1) / 2, (DISPLAY.head + SHOP.height) / 2, -depth / 2]} s={[DISPLAY.x1 - DISPLAY.x0, SHOP.height - DISPLAY.head, depth]} c={WALL} />
      <TBox cast p={[(DISPLAY.x1 + W) / 2, SHOP.height / 2, -depth / 2]} s={[W - DISPLAY.x1, SHOP.height, depth]} c={WALL} />
      {/* window and door frames, inked */}
      <TBox cast p={[(DISPLAY.x0 + DISPLAY.x1) / 2, DISPLAY.head, 0.02]} s={[DISPLAY.x1 - DISPLAY.x0 + 0.1, 0.08, 0.08]} c={TRIM} />
      <TBox cast p={[(DISPLAY.x0 + DISPLAY.x1) / 2, DISPLAY.sill, 0.02]} s={[DISPLAY.x1 - DISPLAY.x0 + 0.1, 0.08, 0.12]} c={TRIM} />
      {[DISPLAY.x0, (DISPLAY.x0 + DISPLAY.x1) / 2, DISPLAY.x1].map((x) => (
        <TBox cast key={x} p={[x, (DISPLAY.sill + DISPLAY.head) / 2, 0.02]} s={[0.08, DISPLAY.head - DISPLAY.sill, 0.08]} c={TRIM} />
      ))}
      <mesh position={[(DISPLAY.x0 + DISPLAY.x1) / 2, (DISPLAY.sill + DISPLAY.head) / 2, -0.05]}>
        <planeGeometry args={[DISPLAY.x1 - DISPLAY.x0, DISPLAY.head - DISPLAY.sill]} />
        <meshBasicMaterial color="#9fe6f0" transparent opacity={0.12} depthWrite={false} />
      </mesh>
      <TBox cast p={[DOOR.x0 - 0.05, DOOR.height / 2, 0.02]} s={[0.08, DOOR.height, 0.1]} c={TRIM} />
      <TBox cast p={[DOOR.x1 + 0.05, DOOR.height / 2, 0.02]} s={[0.08, DOOR.height, 0.1]} c={TRIM} />
      <TBox cast p={[(DOOR.x0 + DOOR.x1) / 2, DOOR.height + 0.04, 0.02]} s={[DOOR.x1 - DOOR.x0 + 0.18, 0.08, 0.1]} c={TRIM} />
      <Door open={door} />

      {/* Awning over the window, the sign above it all */}
      <group position={[(DISPLAY.x0 + DISPLAY.x1) / 2, DISPLAY.head + 0.3, 0.45]} rotation={[0.42, 0, 0]}>
        <TBox cast p={[0, 0, 0]} s={[DISPLAY.x1 - DISPLAY.x0 + 0.4, 0.06, 1.0]} c="#b5615a" />
      </group>
      <TBox cast p={[0, SHOP.height + 0.45, 0.22]} s={[SHOP.width - 0.4, 0.9, 0.25]} c="#2a1d16" />
      <mesh position={[0, SHOP.height + 0.45, 0.35]} material={glow('#ffffff', 1.25, T.sign)}>
        <planeGeometry args={[SHOP.width - 0.6, 0.78]} />
      </mesh>
      {night && <pointLight position={[0, SHOP.height + 0.2, 1.4]} color="#d1a447" intensity={3.5} distance={4} decay={1.8} />}
      {/* Flats upstairs */}
      <TBox cast p={[0, (SHOP.height + FACADE_HEIGHT) / 2 + 0.45, -SHOP.depth / 2]} s={[SHOP.width, FACADE_HEIGHT - SHOP.height - 0.9, SHOP.depth]} c={WALL} />
      <mesh position={[0, (SHOP.height + 0.9 + FACADE_HEIGHT) / 2 + 0.0, 0.01]} material={paint('#ffffff', T.flats)}>
        <planeGeometry args={[SHOP.width - 0.3, FACADE_HEIGHT - SHOP.height - 1.1]} />
      </mesh>
      <TBox cast p={[0, FACADE_HEIGHT + 0.5, -SHOP.depth / 2]} s={[SHOP.width + 0.2, 0.15, SHOP.depth + 0.2]} c={TRIM} />

      {/* Neighbours, pavement furniture, a pole and a lamp */}
      <Neighbour x0={-W - 6} x1={-W} seed={4} lit={false} icon="bowl" sign="#9e4a48" />
      <Neighbour x0={W} x1={W + 5.5} seed={9} lit icon="cup" sign="#5f8f88" />
      <Neighbour x0={W + 5.5} x1={W + 11} seed={2} lit={false} icon="star" sign="#6f5a73" />
      <Neighbour x0={-W - 12} x1={-W - 6} seed={6} lit icon="star" sign="#c0703f" />
      <Vending x={W + 0.7} />
      <Pole x={-W - 0.5} z={roadZ - 0.25} />
      <Lamp x={W + 3.2} z={roadZ - 0.3} night={night} />
    </group>
  );
}
