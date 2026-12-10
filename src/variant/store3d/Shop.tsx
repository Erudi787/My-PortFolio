'use client';

import { useMemo } from 'react';
import { COUCH, HALF_W, SHOP, TV } from './store-data';
import { carpet, poster } from './store-textures';
import { glow, TBox, toon } from './toon';

const WALL = '#e6b88e';
const ACCENT = '#2ec4d6';
const WOOD = '#9a5a3a';

/** Fluorescent tube fitting on the ceiling. */
function Tube({ x, z, len = 1.6 }: { x: number; z: number; len?: number }) {
  return (
    <group position={[x, SHOP.height - 0.06, z]}>
      <TBox p={[0, 0.02, 0]} s={[0.22, 0.05, len + 0.1]} c="#d9dde6" />
      <TBox p={[0, -0.02, 0]} s={[0.1, 0.04, len]} mat={glow('#f4fbff', 1.8)} />
    </group>
  );
}

/** A block of shelving, blocked out (tapes come in the next pass). */
function ShelfBlock({ p, s, r = 0 }: { p: [number, number, number]; s: [number, number, number]; r?: number }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <TBox p={[0, s[1] / 2, 0]} s={s} c={WOOD} ink={2} />
      {[0.35, 0.8, 1.25, 1.7].filter((y) => y < s[1]).map((y) => (
        <TBox key={y} p={[0, y, 0]} s={[s[0] + 0.02, 0.32, s[2] + 0.04]} c={['#ff5ca8', '#ffd23f', ACCENT, '#6c4bd6'][Math.round(y * 10) % 4]} />
      ))}
    </group>
  );
}

export default function Shop({ night }: { night: boolean }) {
  const T = useMemo(() => ({ carpet: carpet(), posters: [1, 2, 3, 4, 5, 6].map((s) => poster(s)) }), []);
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

      {/* Posters along the right wall */}
      {T.posters.map((map, i) => (
        <mesh key={i} position={[W - 0.03, 2.35, -1.4 - i * 1.05]} rotation={[0, -Math.PI / 2, 0]} material={toon('#ffffff', map)}>
          <planeGeometry args={[0.6, 0.9]} />
        </mesh>
      ))}

      {/* Shelving: wall runs and two islands (blocked out) */}
      <ShelfBlock p={[W - 0.3, 0, -4.5]} s={[0.45, 2.0, 5.4]} />
      <ShelfBlock p={[0.3, 0, -3.6]} s={[0.6, 1.6, 2.6]} />
      <ShelfBlock p={[1.7, 0, -3.6]} s={[0.6, 1.6, 2.6]} />
      <ShelfBlock p={[0.9, 0, -D + 0.3]} s={[3.2, 2.0, 0.45]} />

      {/* Counter by the door */}
      <TBox p={[-W + 0.75, 0.52, -1.9]} s={[0.9, 1.04, 2.4]} c="#3a2a4a" ink={3} />
      <TBox p={[-W + 0.72, 1.06, -1.9]} s={[1.05, 0.06, 2.55]} c={ACCENT} ink={2} />

      {/* TV corner: the couch, a low table, the TV on its stand */}
      <group position={[COUCH[0], 0, COUCH[1]]}>
        <TBox p={[0, 0.25, 0]} s={[1.9, 0.5, 0.85]} c="#ff7a3d" ink={3} />
        <TBox p={[0, 0.72, 0.36]} s={[1.9, 0.6, 0.18]} c="#ff7a3d" ink={3} />
        {[-1, 1].map((s) => (
          <TBox key={s} p={[s * 0.98, 0.42, 0.02]} s={[0.18, 0.38, 0.85]} c="#e85f2a" ink={3} />
        ))}
      </group>
      <TBox p={[TV[0], 0.22, -6.4]} s={[1.0, 0.44, 0.55]} c={WOOD} ink={2} />
      <group position={[TV[0], 0, TV[2]]}>
        <TBox p={[0, 0.3, 0]} s={[1.3, 0.6, 0.5]} c="#3a2a4a" ink={2} />
        <TBox p={[0, 1.05, 0.05]} s={[1.1, 0.85, 0.7]} c="#2b2b33" ink={3} />
        <mesh position={[-0.08, 1.07, 0.405]} material={glow(night ? '#5fb8ff' : '#7cc8ff', 1.1)}>
          <planeGeometry args={[0.78, 0.6]} />
        </mesh>
      </group>

      {/* A rug under the couch so the corner reads as a lounge */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[COUCH[0], 0.012, -6.1]} material={toon('#ffd23f')}>
        <circleGeometry args={[1.5, 40]} />
      </mesh>
    </group>
  );
}
