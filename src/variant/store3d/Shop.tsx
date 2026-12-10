'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { CATEGORY_ORDER } from '@/scene-core/content/catalog';
import { vocab } from '@/variant/vocab';
import { COUCH, HALF_W, SHOP, TV } from './store-data';
import { aisleSign, carpet, neonText, poster, sectionCover, vcrClock } from './store-textures';
import { ShelfUnit } from './Tapes';
import { glow, INK, TBox, TCyl, toon } from './toon';

const WALL = '#e6b88e';
const ACCENT = '#2ec4d6';
const WOOD = '#9a5a3a';

/** Where each genre's shelving stands: the right-wall run and the two islands. */
export const AISLES = {
  wall: { p: [HALF_W - 0.22, 0, -4.5] as [number, number, number], rotY: -Math.PI / 2, len: 5.4 },
  islandA: { p: [0.2, 0, -3.7] as [number, number, number], rotY: Math.PI / 2, len: 2.6 },
  islandB: { p: [1.85, 0, -3.7] as [number, number, number], rotY: Math.PI / 2, len: 2.6 },
} as const;
const AISLE_OF = ['wall', 'islandA', 'islandB'] as const;
const SIGN_COLORS = ['#ffd23f', '#ff5ca8', '#2ec4d6'];

const WALL_ROWS = [0.12, 0.38, 0.64, 0.9, 1.16, 1.42, 1.68];
const ISLAND_ROWS = [0.12, 0.38, 0.64, 0.9, 1.16];

/** Section tapes on the Staff Picks rack, in the order they stand. */
const PICKS = [
  { key: 'about', bg: '#ffd23f' },
  { key: 'projects', bg: '#ff5ca8' },
  { key: 'experience', bg: '#2ec4d6' },
  { key: 'skills', bg: '#a98bff' },
  { key: 'contact', bg: '#ff7a3d' },
] as const;

/** Fluorescent tube fitting on the ceiling. */
function Tube({ x, z, len = 1.6 }: { x: number; z: number; len?: number }) {
  return (
    <group position={[x, SHOP.height - 0.06, z]}>
      <TBox p={[0, 0.02, 0]} s={[0.22, 0.05, len + 0.1]} c="#d9dde6" />
      <TBox p={[0, -0.02, 0]} s={[0.1, 0.04, len]} mat={glow('#f4fbff', 1.8)} />
    </group>
  );
}

/** A sign hung from the ceiling on two wires, readable from both sides. */
function HangingSign({ p, map, w = 1.0 }: { p: [number, number, number]; map: THREE.Texture; w?: number }) {
  const h = w * 0.3125;
  return (
    <group position={p}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * w * 0.38, (SHOP.height - p[1]) / 2, 0]} material={toon(INK)}>
          <cylinderGeometry args={[0.006, 0.006, SHOP.height - p[1], 4]} />
        </mesh>
      ))}
      <TBox p={[0, 0, 0]} s={[w + 0.02, h + 0.02, 0.03]} c={INK} ink={2} />
      <mesh position={[0, 0, 0.017]} material={toon('#ffffff', map)}>
        <planeGeometry args={[w, h]} />
      </mesh>
      <mesh position={[0, 0, -0.017]} rotation={[0, Math.PI, 0]} material={toon('#ffffff', map)}>
        <planeGeometry args={[w, h]} />
      </mesh>
    </group>
  );
}

/** Neon lettering: additive, so the black of the texture drops away and the glyphs bloom. */
function Neon({ p, r, map, w, color }: { p: [number, number, number]; r?: [number, number, number]; map: THREE.Texture; w: number; color: string }) {
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ map, color: new THREE.Color(color).multiplyScalar(2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    [map, color],
  );
  return (
    <mesh position={p} rotation={r} material={mat}>
      <planeGeometry args={[w, w / 4]} />
    </mesh>
  );
}

/** The counter by the door: till, returns pile, bell, a little monitor and a plant. */
function Counter() {
  const x = -HALF_W + 0.75;
  const z = -1.9;
  return (
    <group>
      <TBox p={[x, 0.52, z]} s={[0.9, 1.04, 2.4]} c="#3a2a4a" ink={3} />
      <TBox p={[x + 0.46, 0.55, z]} s={[0.02, 0.5, 2.2]} c="#ff5ca8" />
      <TBox p={[x - 0.03, 1.06, z]} s={[1.05, 0.06, 2.55]} c={ACCENT} ink={2} />
      {/* Till */}
      <group position={[x - 0.05, 1.09, z + 0.55]} rotation={[0, Math.PI / 2, 0]}>
        <TBox p={[0, 0.07, 0]} s={[0.4, 0.14, 0.34]} c="#e9e2d4" ink={2} />
        <TBox p={[0, 0.2, -0.08]} s={[0.3, 0.14, 0.04]} r={[-0.3, 0, 0]} c="#2b2b33" ink={2} />
        <mesh position={[0, 0.205, -0.055]} rotation={[-0.3, 0, 0]} material={glow('#5dff9a', 0.9)}>
          <planeGeometry args={[0.24, 0.09]} />
        </mesh>
        <TBox p={[0, 0.145, 0.08]} s={[0.3, 0.012, 0.14]} c="#9aa0aa" />
      </group>
      {/* Returns pile */}
      {[0, 1, 2, 3, 4].map((i) => (
        <TBox key={i} p={[x + 0.12 + (i % 2) * 0.01, 1.1 + i * 0.032, z - 0.35]} r={[0, 0.3 * Math.sin(i * 2.1), 0]} s={[0.19, 0.03, 0.105]} c={['#ff5ca8', '#2ec4d6', '#ffd23f', '#6c4bd6', '#ff7a3d'][i]} ink={1.5} />
      ))}
      {/* Service bell */}
      <TCyl p={[x + 0.25, 1.1, z + 0.05]} args={[0.06, 0.07, 0.015]} c="#2b2b33" />
      <mesh position={[x + 0.25, 1.13, z + 0.05]} material={toon('#ffd23f')}>
        <sphereGeometry args={[0.045, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {/* Little security monitor */}
      <group position={[x - 0.2, 1.09, z - 0.95]} rotation={[0, Math.PI / 2 - 0.3, 0]}>
        <TBox p={[0, 0.13, 0]} s={[0.3, 0.26, 0.26]} c="#3a3a44" ink={2} />
        <mesh position={[0, 0.14, 0.131]} material={glow('#8fdcff', 0.8)}>
          <planeGeometry args={[0.22, 0.17]} />
        </mesh>
      </group>
      {/* Plant at the far end */}
      <TCyl p={[x - 0.15, 1.17, z - 1.1]} args={[0.08, 0.06, 0.16]} c="#ff7a3d" ink={1.5} />
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[x - 0.15 + Math.cos(i * 1.3) * 0.06, 1.36, z - 1.1 + Math.sin(i * 1.3) * 0.06]} rotation={[Math.cos(i * 1.3) * 0.5, 0, Math.sin(i * 1.3) * 0.5]} material={toon('#1e9e6a')}>
          <coneGeometry args={[0.05, 0.26, 4]} />
        </mesh>
      ))}
    </group>
  );
}

/** The Staff Picks rack beside the TV: one tape per section, face out. */
function StaffPicks() {
  const maps = useMemo(() => PICKS.map((s, i) => sectionCover(vocab.sections[s.key], s.bg, 300 + i)), []);
  const header = useMemo(() => aisleSign('Staff Picks', '#ffd23f'), []);
  // Three on the upper ledge, two on the lower.
  const slots: [number, number][] = [
    [-0.22, 1.02],
    [0, 1.02],
    [0.22, 1.02],
    [-0.11, 0.66],
    [0.11, 0.66],
  ];
  return (
    <group position={[-HALF_W + 0.42, 0, TV[2] + 0.35]} rotation={[0, 0.55, 0]}>
      <TBox p={[0, 0.65, -0.08]} s={[0.72, 1.3, 0.04]} c="#ff5ca8" ink={2} />
      <TBox p={[0, 0.04, 0]} s={[0.72, 0.08, 0.3]} c="#3a2a4a" />
      {[0.86, 0.5].map((y) => (
        <TBox key={y} p={[0, y, 0.0]} s={[0.7, 0.025, 0.14]} c={WOOD} ink={1.5} />
      ))}
      {slots.map(([sx, sy], i) => (
        <mesh key={i} position={[sx, sy, -0.03]} rotation={[-0.14, 0, 0]} material={toon('#ffffff', maps[i])}>
          <boxGeometry args={[0.19, 0.33, 0.025]} />
        </mesh>
      ))}
      <mesh position={[0, 1.42, -0.06]} rotation={[0, 0, -0.05]} material={toon('#ffffff', header)}>
        <planeGeometry args={[0.7, 0.22]} />
      </mesh>
    </group>
  );
}

/** TV corner: couch, low table with the remote and popcorn, TV and the VCR under it. */
function TvCorner({ night, clock }: { night: boolean; clock: THREE.Texture }) {
  return (
    <group>
      <group position={[COUCH[0], 0, COUCH[1]]}>
        <TBox p={[0, 0.2, 0]} s={[1.9, 0.4, 0.85]} c="#e85f2a" ink={3} />
        {[-0.45, 0.45].map((x) => (
          <TBox key={x} p={[x, 0.46, -0.04]} s={[0.86, 0.14, 0.72]} c="#ff7a3d" ink={2} />
        ))}
        <TBox p={[0, 0.74, 0.36]} s={[1.9, 0.62, 0.18]} c="#ff7a3d" ink={3} />
        {[-1, 1].map((s) => (
          <TBox key={s} p={[s * 0.98, 0.42, 0.02]} s={[0.18, 0.38, 0.85]} c="#e85f2a" ink={3} />
        ))}
        <TBox p={[-0.68, 0.66, 0.2]} s={[0.34, 0.3, 0.12]} r={[-0.3, 0.3, 0.12]} c="#2ec4d6" ink={2} />
      </group>
      {/* Low table */}
      <group position={[TV[0], 0, -6.4]}>
        <TBox p={[0, 0.4, 0]} s={[1.0, 0.05, 0.55]} c={WOOD} ink={2} />
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <TBox key={`${sx}${sz}`} p={[sx * 0.44, 0.19, sz * 0.22]} s={[0.05, 0.38, 0.05]} c={WOOD} />))}
        <TBox p={[0.25, 0.44, 0.05]} s={[0.05, 0.025, 0.18]} r={[0, 0.4, 0]} c="#2b2b33" ink={1.5} />
        <TCyl p={[-0.22, 0.48, -0.02]} args={[0.12, 0.09, 0.1]} c="#e23b4a" ink={1.5} />
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} position={[-0.22 + Math.cos(i * 2.4) * 0.07 * (i % 3) * 0.6, 0.54 + (i % 2) * 0.02, -0.02 + Math.sin(i * 2.4) * 0.07 * (i % 3) * 0.6]} material={toon('#fff2c4')}>
            <icosahedronGeometry args={[0.028, 0]} />
          </mesh>
        ))}
        <TBox p={[0.05, 0.44, -0.12]} s={[0.19, 0.03, 0.105]} r={[0, -0.2, 0]} c="#6c4bd6" ink={1.5} />
      </group>
      {/* TV on its stand, the VCR in the stand */}
      <group position={[TV[0], 0, TV[2]]}>
        <TBox p={[0, 0.3, 0]} s={[1.3, 0.6, 0.5]} c="#3a2a4a" ink={2} />
        <mesh position={[0, 0.3, 0.252]} material={toon('#1a1222')}>
          <planeGeometry args={[1.1, 0.34]} />
        </mesh>
        <TBox p={[-0.2, 0.25, 0.1]} s={[0.5, 0.1, 0.32]} c="#2b2b33" ink={1.5} />
        <mesh position={[-0.33, 0.255, 0.262]} material={toon('#0d0d12')}>
          <planeGeometry args={[0.2, 0.03]} />
        </mesh>
        <mesh position={[-0.07, 0.255, 0.262]} material={glow('#ffffff', 1.0, clock)}>
          <planeGeometry args={[0.1, 0.035]} />
        </mesh>
        <TBox p={[0.3, 0.37, 0.12]} s={[0.19, 0.03, 0.105]} c="#ffd23f" ink={1.5} />
        <TBox p={[0, 1.05, 0.05]} s={[1.1, 0.85, 0.7]} c="#2b2b33" ink={3} />
        <TBox p={[0.45, 1.05, 0.405]} s={[0.12, 0.6, 0.01]} c="#3a3a44" />
        {[0.9, 0.98, 1.06].map((y) => (
          <TCyl key={y} p={[0.45, y, 0.415]} r={[Math.PI / 2, 0, 0]} args={[0.022, 0.022, 0.02, 10]} c="#9aa0aa" />
        ))}
        <mesh position={[-0.08, 1.07, 0.405]} material={glow(night ? '#5fb8ff' : '#7cc8ff', 1.1)}>
          <planeGeometry args={[0.78, 0.6]} />
        </mesh>
        {/* Rabbit ears */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.12, 1.66, 0.0]} rotation={[0, 0, -s * 0.45]} material={toon('#9aa0aa')}>
            <cylinderGeometry args={[0.006, 0.006, 0.5, 4]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Inside the display window: a riser of face-out tapes and a cardboard standee. */
function WindowDisplay({ covers }: { covers: THREE.Texture[] }) {
  return (
    <group>
      <TBox p={[1.0, 0.3, -0.45]} s={[2.4, 0.6, 0.5]} c="#6c4bd6" ink={2} />
      <TBox p={[1.0, 0.75, -0.55]} s={[1.6, 0.3, 0.3]} c="#ff5ca8" ink={2} />
      {[-0.9, -0.45, 0, 0.45, 0.9].map((x, i) => (
        <mesh key={x} position={[1.0 + x, 0.75, -0.3]} rotation={[-0.15, 0, (i - 2) * 0.03]} material={toon('#ffffff', covers[i % covers.length])}>
          <boxGeometry args={[0.19, 0.33, 0.025]} />
        </mesh>
      ))}
      {[-0.5, 0, 0.5].map((x, i) => (
        <mesh key={x} position={[1.0 + x, 1.08, -0.48]} rotation={[-0.15, 0, 0]} material={toon('#ffffff', covers[(i + 5) % covers.length])}>
          <boxGeometry args={[0.19, 0.33, 0.025]} />
        </mesh>
      ))}
      {/* Standee: a cut-out shape on a stand */}
      <group position={[2.65, 0, -0.9]} rotation={[0, -0.35, 0]}>
        <mesh position={[0, 0.95, 0]} material={toon('#ffffff', covers[3])}>
          <boxGeometry args={[0.75, 1.5, 0.02]} />
        </mesh>
        <mesh position={[0.15, 1.85, 0.0]} material={toon('#ffd23f')}>
          <cylinderGeometry args={[0.3, 0.3, 0.02, 6]} />
        </mesh>
        <TBox p={[0, 0.1, -0.1]} s={[0.5, 0.2, 0.25]} c={INK} />
      </group>
    </group>
  );
}

export default function Shop({ night }: { night: boolean }) {
  const T = useMemo(
    () => ({
      carpet: carpet(),
      posters: [1, 2, 3, 4, 5, 6, 7, 8].map((s) => poster(s)),
      covers: [11, 12, 13, 14, 15, 16, 17, 18].map((s) => poster(s)),
      signs: CATEGORY_ORDER.map((c, i) => aisleSign(vocab.categories[c], SIGN_COLORS[i])),
      newIn: aisleSign('New Releases', '#ff5ca8', '#fff6e0'),
      neon: neonText('BE KIND · REWIND', '#ff5ca8'),
      clock: vcrClock(),
    }),
    [],
  );
  const D = SHOP.depth;
  const H = SHOP.height;
  const W = HALF_W;

  return (
    <group>
      {/* Floor, walls, ceiling */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -D / 2]} material={toon('#ffffff', T.carpet)} receiveShadow>
        <planeGeometry args={[SHOP.width, D]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <TBox p={[s * (W + 0.1), H / 2, -D / 2]} s={[0.2, H, D]} c={WALL} />
          <TBox p={[s * (W - 0.02), 0.5, -D / 2]} s={[0.04, 1.0, D]} c={ACCENT} />
        </group>
      ))}
      <TBox p={[0, H / 2, -D - 0.1]} s={[SHOP.width + 0.4, H, 0.2]} c={WALL} />
      <TBox p={[0, 0.5, -D + 0.02]} s={[SHOP.width, 1.0, 0.04]} c={ACCENT} />
      <TBox p={[0, H + 0.05, -D / 2]} s={[SHOP.width + 0.4, 0.1, D + 0.2]} c="#e9e2d4" />
      <Tube x={-1.6} z={-2.2} />
      <Tube x={1.6} z={-2.2} />
      <Tube x={-1.6} z={-5.6} />
      <Tube x={1.6} z={-5.6} />

      {/* Light: warm overall, a little cooler by the TV */}
      <ambientLight intensity={night ? 0.3 : 0.4} color="#ffe0c4" />
      <pointLight position={[0, H - 0.4, -2.4]} intensity={5} distance={8} decay={1.5} color="#fff1dc" />
      <pointLight position={[0, H - 0.4, -6.0]} intensity={4.5} distance={8} decay={1.5} color="#ffe6cc" />
      <pointLight position={[TV[0], 1.3, TV[2] + 1.2]} intensity={2.5} distance={3.5} decay={1.6} color="#8fdcff" />
      <pointLight position={[1.9, 2.6, -7.4]} intensity={1.6} distance={3} decay={1.8} color="#ff5ca8" />

      {/* Posters above the wall run and over the counter */}
      {T.posters.slice(0, 5).map((map, i) => (
        <mesh key={i} position={[W - 0.03, 2.55, -2.0 - i * 1.1]} rotation={[0, -Math.PI / 2, 0]} material={toon('#ffffff', map)}>
          <planeGeometry args={[0.44, 0.66]} />
        </mesh>
      ))}
      {T.posters.slice(5).map((map, i) => (
        <mesh key={i} position={[-W + 0.03, 1.95, -1.2 - i * 1.25]} rotation={[0, Math.PI / 2, 0]} material={toon('#ffffff', map)}>
          <planeGeometry args={[0.6, 0.9]} />
        </mesh>
      ))}

      {/* Genre shelving: one aisle per project grouping, a hanging sign over each */}
      <ShelfUnit p={AISLES.wall.p} rotY={AISLES.wall.rotY} len={AISLES.wall.len} height={2.0} rows={WALL_ROWS} seed={1} />
      <ShelfUnit p={AISLES.islandA.p} rotY={AISLES.islandA.rotY} len={AISLES.islandA.len} height={1.45} rows={ISLAND_ROWS} sides={2} seed={2} />
      <ShelfUnit p={AISLES.islandB.p} rotY={AISLES.islandB.rotY} len={AISLES.islandB.len} height={1.45} rows={ISLAND_ROWS} sides={2} seed={3} />
      {AISLE_OF.map((a, i) => {
        const x = a === 'wall' ? W - 0.55 : AISLES[a].p[0];
        return <HangingSign key={a} p={[x, 2.45, -2.15]} map={T.signs[i]} w={a === 'wall' ? 0.85 : 1.0} />;
      })}

      {/* Back wall: new releases under the neon */}
      <ShelfUnit p={[1.9, 0, -D + 0.22]} len={2.6} height={2.0} rows={WALL_ROWS} seed={4} />
      <mesh position={[1.9, 2.5, -D + 0.04]} material={toon('#ffffff', T.newIn)}>
        <planeGeometry args={[1.2, 0.375]} />
      </mesh>
      <Neon p={[1.9, 2.92, -D + 0.03]} map={T.neon} w={2.2} color="#ff5ca8" />

      <Counter />
      <TBox p={[-1.95, 0.3, -0.55]} s={[0.45, 0.6, 0.4]} c="#ffd23f" ink={2} />
      <mesh position={[-1.95, 0.45, -0.345]} material={toon(INK)}>
        <planeGeometry args={[0.3, 0.05]} />
      </mesh>
      <StaffPicks />
      <TvCorner night={night} clock={T.clock} />
      <WindowDisplay covers={T.covers} />

      {/* A rug under the couch so the corner reads as a lounge */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[COUCH[0], 0.012, -6.1]} material={toon('#ffd23f')}>
        <circleGeometry args={[1.5, 40]} />
      </mesh>
      {/* Floor plant in the corner past the counter */}
      <group position={[-W + 0.35, 0, -3.6]}>
        <TCyl p={[0, 0.22, 0]} args={[0.2, 0.15, 0.44]} c="#2ec4d6" ink={2} />
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} position={[Math.cos(i * 0.9) * 0.1, 0.75 + (i % 3) * 0.12, Math.sin(i * 0.9) * 0.1]} rotation={[Math.cos(i * 0.9) * 0.45, 0, Math.sin(i * 0.9) * 0.45]} material={toon('#1e9e6a')}>
            <coneGeometry args={[0.1, 0.7, 4]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
