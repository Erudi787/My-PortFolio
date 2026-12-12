'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { poster, spine } from './store-textures';
import { TBox, paint } from './paint';

// Shelving full of tapes. Each unit draws its spines as one instanced mesh
// (one draw call however many tapes), tinted per tape over a grey spine
// texture. Face-out covers stand on top. Tapes are VHS-box sized:
// 3 cm thick, 19 cm tall, 10.5 cm deep.

const TAPE = { t: 0.03, h: 0.19, d: 0.105 } as const;
const BOARD = 0.025;
const WOOD = '#8a4f33';
const BACK = '#3a2a1f';
const COLORS = ['#b5615a', '#5f8f88', '#d1a447', '#6f5a73', '#c0703f', '#4f6b3a', '#a6463a', '#4a5f86', '#2b2236', '#efe6d2', '#d1a447', '#b5615a'];

const SUN_FADED = new THREE.Color('#e6d8bd');

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let spineTex: THREE.Texture | null = null;
let tapeGeo: THREE.BoxGeometry | null = null;
const covers: THREE.Texture[] = [];
function shared() {
  spineTex ??= spine();
  tapeGeo ??= new THREE.BoxGeometry(TAPE.t, TAPE.h, TAPE.d);
  if (!covers.length) for (let i = 0; i < 10; i++) covers.push(poster(40 + i));
  return { spineTex, tapeGeo, covers };
}

interface Unit {
  /** Position of the unit's foot centre. */
  p: [number, number, number];
  /** Turn about y. Unit-local +z is the (first) shopping face. */
  rotY?: number;
  len: number;
  height: number;
  /** Shelf board heights; tapes stand on each. */
  rows: number[];
  /** 2 = an island with tapes on both faces. */
  sides?: 1 | 2;
  seed: number;
  /** Generic face-out covers on top (off where project tapes stand instead). */
  covers?: boolean;
  /** The shelving's wood (shared, so every unit is one material). */
  wood?: THREE.Material;
}

/** Instance transforms and colours for every tape on the unit. */
function layout({ len, rows, sides = 1, seed }: Unit) {
  const r = rng(seed);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const pos = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  const matrices: THREE.Matrix4[] = [];
  const colors: THREE.Color[] = [];
  const half = len / 2 - 0.05;
  const top = rows[rows.length - 1];
  const faceZ = sides === 2 ? 0.02 + TAPE.d / 2 : -0.18 + 0.02 + TAPE.d / 2;
  for (let side = 0; side < sides; side++) {
    const flip = side === 1 ? Math.PI : 0;
    for (const y of rows) {
      let x = -half;
      // Each shelf leans to its own couple of colours, like a genre section.
      const lean = [Math.floor(r() * COLORS.length), Math.floor(r() * COLORS.length)];
      while (x < half - TAPE.t) {
        if (r() < 0.05) {
          x += 0.04 + r() * 0.06; // a gap where a tape is out on rent
          continue;
        }
        const tilt = r() < 0.06 ? (r() - 0.5) * 0.18 : (r() - 0.5) * 0.02;
        const tall = r() < 0.15 ? 1.06 : 1;
        e.set(0, flip, tilt);
        q.setFromEuler(e);
        const z = side === 1 ? -faceZ : faceZ;
        pos.set(side === 1 ? -x : x, y + BOARD / 2 + (TAPE.h * tall) / 2, z);
        m.compose(pos, q, one.set(1, tall, 1));
        matrices.push(m.clone());
        const pick = r() < 0.55 ? lean[r() < 0.5 ? 0 : 1] : Math.floor(r() * COLORS.length);
        const col = new THREE.Color(COLORS[pick]).offsetHSL(0, 0, (r() - 0.5) * 0.08);
        // The top shelf has had the sun on it for years.
        if (y === top) col.lerp(SUN_FADED, 0.3 + r() * 0.1);
        colors.push(col);
        x += TAPE.t + 0.003 + r() * 0.002;
      }
    }
  }
  return { matrices, colors };
}

export function ShelfUnit(unit: Unit) {
  const { p, rotY = 0, len, height, rows, sides = 1, seed, covers = true, wood } = unit;
  const { spineTex: map, tapeGeo: geo, covers: pool } = shared();
  const { matrices, colors } = useMemo(() => layout(unit), [len, rows.join(), sides, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    matrices.forEach((mx, i) => {
      im.setMatrixAt(i, mx);
      im.setColorAt(i, colors[i]);
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
  }, [matrices, colors]);

  // Single-sided: back panel at z -0.17, boards run forward to +0.13.
  const depth = 0.3;
  const zMid = sides === 2 ? 0 : -0.02;
  const r = rng(seed + 99);
  const nCovers = covers ? Math.max(2, Math.floor(len / 0.7)) : 0;
  const topCovers = Array.from({ length: nCovers }, (_, i) => ({
    x: -len / 2 + (len / nCovers) * (i + 0.5) + (r() - 0.5) * 0.15,
    map: pool[Math.floor(r() * pool.length)],
    tilt: (r() - 0.5) * 0.08,
  }));

  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {/* Frame: back panel, sides, boards, top and plinth */}
      <TBox cast p={[0, height / 2, sides === 2 ? 0 : -0.17]} s={[len, height, 0.02]} c={BACK} />
      {[-1, 1].map((s) => (
        <TBox cast key={s} p={[s * (len / 2 + 0.015), height / 2, zMid]} s={[0.03, height, depth]} c={WOOD} mat={wood} />
      ))}
      {rows.map((y) => (
        <TBox key={y} p={[0, y, zMid]} s={[len, BOARD, depth]} c={WOOD} mat={wood} />
      ))}
      <TBox p={[0, height, zMid]} s={[len + 0.06, 0.04, depth + 0.02]} c={WOOD} mat={wood} />
      <TBox p={[0, 0.05, zMid]} s={[len + 0.06, 0.1, depth + 0.02]} c="#4a3326" />

      <instancedMesh ref={ref} args={[geo, paint('#ffffff', map), matrices.length]} frustumCulled />

      {/* Face-out covers standing on top */}
      {topCovers.map((c, i) => (
        <mesh key={i} position={[c.x, height + 0.02 + 0.13, sides === 2 ? 0 : -0.1]} rotation={[-0.12, 0, c.tilt]} material={paint('#ffffff', c.map)}>
          <boxGeometry args={[0.15, 0.26, 0.025]} />
        </mesh>
      ))}
    </group>
  );
}
