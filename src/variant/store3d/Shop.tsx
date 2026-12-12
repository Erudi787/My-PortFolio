'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CATEGORY_ORDER } from '@/scene-core/content/catalog';
import { vocab } from '@/variant/vocab';
import { BACK_WINDOW, COUCH, DISPLAY, HALF_W, SHOP, TV } from './store-data';
import BackWindow from './BackWindow';
import Seasonal from './Seasonal';
import { aisleSign, neonText, poster, rug, tvBadge, vcrClock } from './store-textures';
import { useSurface } from './surfaces';
import Prop, { MODELS } from '../cafe3d/Prop';
import { STORE_MODELS } from './props';
import { ShelfUnit } from './Tapes';
import { glow, INK, TBox, TCyl, paint } from './paint';


/** Where each genre's shelving stands: the right-wall run and the two islands. */
export const AISLES = {
  wall: { p: [HALF_W - 0.22, 0, -4.5] as [number, number, number], rotY: -Math.PI / 2, len: 5.4 },
  islandA: { p: [0.2, 0, -3.7] as [number, number, number], rotY: Math.PI / 2, len: 2.6 },
  islandB: { p: [1.85, 0, -3.7] as [number, number, number], rotY: Math.PI / 2, len: 2.6 },
} as const;
const AISLE_OF = ['wall', 'islandA', 'islandB'] as const;
const SIGN_COLORS = ['#d1a447', '#b5615a', '#5f8f88'];

const WALL_ROWS = [0.12, 0.38, 0.64, 0.9, 1.16, 1.42, 1.68];
const ISLAND_ROWS = [0.12, 0.38, 0.64, 0.9, 1.16];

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
        <mesh key={s} position={[s * w * 0.38, (SHOP.height - p[1]) / 2, 0]} material={paint(INK)}>
          <cylinderGeometry args={[0.006, 0.006, SHOP.height - p[1], 4]} />
        </mesh>
      ))}
      <TBox p={[0, 0, 0]} s={[w + 0.02, h + 0.02, 0.03]} c={INK} />
      <mesh position={[0, 0, 0.017]} material={paint('#ffffff', map)}>
        <planeGeometry args={[w, h]} />
      </mesh>
      <mesh position={[0, 0, -0.017]} rotation={[0, Math.PI, 0]} material={paint('#ffffff', map)}>
        <planeGeometry args={[w, h]} />
      </mesh>
    </group>
  );
}

/** A painted sign board screwed to the wall: a slab of timber with the painted face on it. */
function Board({ p, map, w, h }: { p: [number, number, number]; map: THREE.Texture; w: number; h: number }) {
  return (
    <group position={p}>
      <TBox p={[0, 0, 0]} s={[w + 0.02, h + 0.02, 0.03]} c="#4a3326" />
      <mesh position={[0, 0, 0.0155]} material={paint('#ffffff', map, { rough: 0.85 })}>
        <planeGeometry args={[w, h]} />
      </mesh>
    </group>
  );
}

const NEON = '#ff7a52';

/**
 * The shop's one neon: a small, tired OPEN hung on chains in the display window,
 * facing the street. Additive, so the black of the texture drops away; the last
 * letter's tube is going and stutters every few seconds.
 */
function OpenSign() {
  const T = useMemo(() => ({ steady: neonText('OPEN', NEON, { skip: 3 }), tired: neonText('OPEN', NEON, { only: 3 }) }), []);
  const mats = useMemo(() => {
    const make = (map: THREE.Texture, k: number) =>
      new THREE.MeshBasicMaterial({ map, color: new THREE.Color(NEON).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    return { steady: make(T.steady, 1.9), tired: make(T.tired, 1.6) };
  }, [T]);
  const tired = useRef(mats.tired);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const stutter = t % 5.3 > 4.7 && Math.sin(t * 47) > 0;
    tired.current.opacity = stutter ? 0.12 : 0.9 + 0.1 * Math.sin(t * 13);
  });
  const w = 0.62;
  const h = w * 0.375;
  const x = (DISPLAY.x0 + (DISPLAY.x0 + DISPLAY.x1) / 2) / 2;
  const y = 1.95;
  return (
    <group position={[x, y, -0.12]}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * w * 0.35, (DISPLAY.head - y) / 2 + h / 4, 0]} material={paint('#6b6258', null, { metal: 0.6, rough: 0.5 })}>
          <cylinderGeometry args={[0.004, 0.004, DISPLAY.head - y - h / 2, 4]} />
        </mesh>
      ))}
      <TBox p={[0, -h / 2 - 0.01, -0.02]} s={[w * 0.8, 0.02, 0.03]} c="#2e2a27" />
      <mesh position={[0, 0, 0]} material={mats.steady}>
        <planeGeometry args={[w, h]} />
      </mesh>
      <mesh position={[0, 0, 0.001]} material={mats.tired}>
        <planeGeometry args={[w, h]} />
      </mesh>
      <mesh position={[0, 0, 0]} rotation={[0, Math.PI, 0]} material={mats.steady}>
        <planeGeometry args={[w, h]} />
      </mesh>
      <mesh position={[0, 0, -0.001]} rotation={[0, Math.PI, 0]} material={mats.tired}>
        <planeGeometry args={[w, h]} />
      </mesh>
    </group>
  );
}

/** The counter by the door: till, returns pile, bell and a little security monitor (the turntable is in Corners). */
function Counter({ front, top }: { front: THREE.Material; top: THREE.Material }) {
  const x = -HALF_W + 0.75;
  const z = -1.9;
  return (
    <group>
      {/* Panelled front in old painted boards, a thick worn top */}
      <TBox cast p={[x, 0.52, z]} s={[0.9, 1.04, 2.4]} mat={front} />
      <TBox p={[x + 0.455, 0.06, z]} s={[0.02, 0.12, 2.4]} c="#3a281d" />
      <TBox p={[x - 0.03, 1.06, z]} s={[1.05, 0.06, 2.55]} mat={top} />
      {/* The till: an old mechanical cash register, keys towards the shop floor */}
      <Prop url={STORE_MODELS.register} height={0.36} position={[x - 0.08, 1.09, z + 0.55]} rotation={[0, Math.PI / 2, 0]} cast={false} />
      {/* A desk lamp at the back of the counter, leaning over the returns */}
      <Prop url={STORE_MODELS.deskLamp} height={0.6} position={[x - 0.42, 1.09, z - 0.45]} rotation={[0, Math.PI / 2 + 0.5, 0]} shadows={false} />
      <pointLight position={[x - 0.2, 1.55, z - 0.4]} color="#ffc27a" intensity={1.6} distance={2.2} decay={1.8} />
      {/* Returns pile */}
      {[0, 1, 2, 3, 4].map((i) => (
        <TBox key={i} p={[x + 0.12 + (i % 2) * 0.01, 1.1 + i * 0.032, z - 0.35]} r={[0, 0.3 * Math.sin(i * 2.1), 0]} s={[0.19, 0.03, 0.105]} c={['#b5615a', '#5f8f88', '#d1a447', '#6f5a73', '#c0703f'][i]} />
      ))}
      {/* Service bell */}
      <TCyl p={[x + 0.25, 1.1, z + 0.05]} args={[0.06, 0.07, 0.015]} c="#2e2a27" />
      <mesh position={[x + 0.25, 1.13, z + 0.05]} material={paint('#d1a447')}>
        <sphereGeometry args={[0.045, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {/* Little security monitor at the door end */}
      <group position={[x - 0.2, 1.09, z + 1.0]} rotation={[0, Math.PI / 2 + 0.3, 0]}>
        <TBox p={[0, 0.13, 0]} s={[0.3, 0.26, 0.26]} c="#3a3a44" />
        <mesh position={[0, 0.14, 0.131]} material={glow('#8fdcff', 0.8)}>
          <planeGeometry args={[0.22, 0.17]} />
        </mesh>
      </group>
    </group>
  );
}

/** TV corner: couch, low table with the remote and popcorn, TV and the VCR under it. */
export function TvCorner({ clock, wood, badge }: { clock: THREE.Texture; wood: THREE.Material; badge: THREE.Texture }) {
  return (
    <group>
      {/* An old upholstered sofa facing the TV, a cushion thrown on it */}
      <group position={[COUCH[0], 0, COUCH[1] + 0.05]}>
        <Prop url={STORE_MODELS.sofa} height={0.82} fit={2.0} rotation={[0, Math.PI, 0]} />
        <TBox p={[-0.62, 0.6, 0.08]} s={[0.34, 0.3, 0.12]} r={[-0.35, 0.3, 0.12]} c="#5f8f88" />
      </group>
      {/* A crate for a side table, the boombox on it */}
      <group position={[-HALF_W + 0.3, 0, COUCH[1] + 0.1]} rotation={[0, Math.PI / 2, 0]}>
        {/* the crate model is about 2.4 times as long as it is tall: 0.9 m long puts its top at 0.38 m */}
        <Prop url={STORE_MODELS.crate} height={0.38} fit={0.9} cast={false} />
        <Prop url={STORE_MODELS.boombox} height={0.26} position={[0, 0.38, 0]} rotation={[0, 0.15, 0]} cast={false} />
      </group>
      {/* Low table */}
      <group position={[TV[0], 0, -6.4]}>
        <TBox cast p={[0, 0.4, 0]} s={[1.0, 0.05, 0.55]} mat={wood} />
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <TBox key={`${sx}${sz}`} p={[sx * 0.44, 0.19, sz * 0.22]} s={[0.05, 0.38, 0.05]} mat={wood} />))}
        <TBox p={[0.25, 0.44, 0.05]} s={[0.05, 0.025, 0.18]} r={[0, 0.4, 0]} c="#2e2a27" />
        <TCyl p={[-0.22, 0.48, -0.02]} args={[0.12, 0.09, 0.1]} c="#a6463a" />
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} position={[-0.22 + Math.cos(i * 2.4) * 0.07 * (i % 3) * 0.6, 0.54 + (i % 2) * 0.02, -0.02 + Math.sin(i * 2.4) * 0.07 * (i % 3) * 0.6]} material={paint('#fff2c4')}>
            <icosahedronGeometry args={[0.028, 0]} />
          </mesh>
        ))}
        <TBox p={[0.05, 0.44, -0.12]} s={[0.19, 0.03, 0.105]} r={[0, -0.2, 0]} c="#6f5a73" />
      </group>
      {/* TV on its stand, the VCR in the stand */}
      <group position={[TV[0], 0, TV[2]]}>
        <TBox cast p={[0, 0.3, 0]} s={[1.3, 0.6, 0.5]} mat={wood} />
        <mesh position={[0, 0.3, 0.252]} material={paint('#1a1222')}>
          <planeGeometry args={[1.1, 0.34]} />
        </mesh>
        <TBox p={[-0.2, 0.25, 0.1]} s={[0.5, 0.1, 0.32]} c="#2e2a27" />
        <mesh position={[-0.33, 0.255, 0.262]} material={paint('#0d0d12')}>
          <planeGeometry args={[0.2, 0.03]} />
        </mesh>
        <mesh position={[-0.07, 0.255, 0.262]} material={glow('#ffffff', 1.0, clock)}>
          <planeGeometry args={[0.1, 0.035]} />
        </mesh>
        <TBox p={[0.3, 0.37, 0.12]} s={[0.19, 0.03, 0.105]} c="#d1a447" />
        {/* The set itself: a scanned old CRT in its cabinet */}
        <Prop url={STORE_MODELS.tv} height={0.85} position={[0, 0.6, 0.02]} />
        {/* Our own maker's badge over the scan's */}
        <mesh position={[0.41, 1.36, 0.44]} material={paint('#ffffff', badge, { metal: 0.3, rough: 0.45 })}>
          <planeGeometry args={[0.22, 0.055]} />
        </mesh>
        {/* Rabbit ears */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.12, 1.66, 0.0]} rotation={[0, 0, -s * 0.45]} material={paint('#9aa0aa')}>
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
      <TBox cast p={[1.0, 0.3, -0.45]} s={[2.4, 0.6, 0.5]} c="#6f5a73" />
      <TBox p={[1.0, 0.75, -0.55]} s={[1.6, 0.3, 0.3]} c="#b5615a" />
      {[-0.9, -0.45, 0, 0.45, 0.9].map((x, i) => (
        <mesh key={x} position={[1.0 + x, 0.75, -0.3]} rotation={[-0.15, 0, (i - 2) * 0.03]} material={paint('#ffffff', covers[i % covers.length])}>
          <boxGeometry args={[0.19, 0.33, 0.025]} />
        </mesh>
      ))}
      {[-0.5, 0, 0.5].map((x, i) => (
        <mesh key={x} position={[1.0 + x, 1.08, -0.48]} rotation={[-0.15, 0, 0]} material={paint('#ffffff', covers[(i + 5) % covers.length])}>
          <boxGeometry args={[0.19, 0.33, 0.025]} />
        </mesh>
      ))}
      {/* Bargain basket at the end of the riser: a few tapes lying in it, a price card */}
      <Prop url={STORE_MODELS.basket} height={0.14} fit={0.42} position={[2.0, 0.6, -0.42]} rotation={[0, 0.1, 0]} cast={false} />
      {['#b5615a', '#5f8f88', '#d1a447', '#6f5a73'].map((col, i) => (
        <TBox key={col} p={[1.9 + i * 0.065, 0.69 + (i % 2) * 0.01, -0.42 + (i - 1.5) * 0.02]} r={[0.25, 0.2 * (i - 1.5), 0.15]} s={[0.105, 0.03, 0.19]} c={col} />
      ))}
      <mesh position={[2.0, 0.82, -0.31]} rotation={[-0.2, 0, 0.06]} material={paint('#efe6d2')}>
        <planeGeometry args={[0.14, 0.09]} />
      </mesh>
      {/* Standee: a cut-out shape on a stand */}
      <group position={[2.65, 0, -0.9]} rotation={[0, -0.35, 0]}>
        <mesh position={[0, 0.95, 0]} material={paint('#ffffff', covers[3])}>
          <boxGeometry args={[0.75, 1.5, 0.02]} />
        </mesh>
        <mesh position={[0.15, 1.85, 0.0]} material={paint('#d1a447')}>
          <cylinderGeometry args={[0.3, 0.3, 0.02, 6]} />
        </mesh>
        <TBox p={[0, 0.1, -0.1]} s={[0.5, 0.2, 0.25]} c={INK} />
      </group>
    </group>
  );
}

export default function Shop() {
  const T = useMemo(
    () => ({
      rug: rug(),
      posters: [1, 2, 3, 4, 5, 6, 7, 8].map((s) => poster(s, { tape: true, creases: 2 })),
      covers: [11, 12, 13, 14, 15, 16, 17, 18].map((s) => poster(s)),
      signs: CATEGORY_ORDER.map((c, i) => aisleSign(vocab.categories[c], SIGN_COLORS[i])),
      newIn: aisleSign('New Releases', '#b5615a', '#fff6e0'),
      rewind: aisleSign('Be kind · Rewind', '#3f5f5a', '#efe0bf', 1024, 224),
      badge: tvBadge(),
      clock: vcrClock(),
    }),
    [],
  );
  const D = SHOP.depth;
  const H = SHOP.height;
  const W = HALF_W;
  // Worn oak boards underfoot, plaster above a painted board wainscot, a
  // plaster ceiling crossed by old beams.
  const M = {
    floor: useSurface('floor', [3, 3.5], { color: '#f0d2ae' }),
    plaster: useSurface('wall', [3, 1.2], { color: '#f3dcb4', bright: 1.45 }),
    backWall: useSurface('wall', [1, 1], { color: '#f3dcb4', bright: 1.45 }),
    ceiling: useSurface('wall', [3, 3], { color: '#f6e8cc', bright: 1.5 }),
    wainscot: useSurface('beam', [8, 1], { color: '#a9c2b0', bright: 1.6, rotation: Math.PI / 2 }),
    beam: useSurface('floor', [0.4, 4], { color: '#8a6040', rotation: Math.PI / 2 }),
    wood: useSurface('floor', [0.6, 2], { color: '#b07a52', rotation: Math.PI / 2 }),
    shelf: useSurface('floor', [0.5, 3], { color: '#d8a878', rotation: Math.PI / 2 }),
    counterFront: useSurface('beam', [3, 1], { color: '#c79a6c', bright: 1.5, rotation: Math.PI / 2 }),
    counterTop: useSurface('floor', [0.5, 2], { color: '#8a5a3c', rotation: Math.PI / 2 }),
  };

  return (
    <group>
      {/* Floor, walls, ceiling */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -D / 2]} material={M.floor} receiveShadow>
        <planeGeometry args={[SHOP.width, D]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <TBox cast p={[s * (W + 0.1), H / 2, -D / 2]} s={[0.2, H, D]} mat={M.plaster} />
          <TBox p={[s * (W - 0.02), 0.5, -D / 2]} s={[0.04, 1.0, D]} mat={M.wainscot} />
          <TBox p={[s * (W - 0.04), 1.01, -D / 2]} s={[0.05, 0.04, D]} mat={M.beam} />
          <TBox p={[s * (W - 0.03), 0.05, -D / 2]} s={[0.06, 0.1, D]} mat={M.beam} />
        </group>
      ))}
      {/* Back wall, around the high window over the TV (world-mapped so the plaster runs on unbroken) */}
      {(() => {
        const { x0, x1, y0, y1 } = BACK_WINDOW;
        const L = -W - 0.2;
        const R = W + 0.2;
        const z = -D - 0.1;
        return (
          <>
            <TBox cast p={[(L + x0) / 2, H / 2, z]} s={[x0 - L, H, 0.2]} mat={M.backWall} tile={2.5} />
            <TBox cast p={[(x1 + R) / 2, H / 2, z]} s={[R - x1, H, 0.2]} mat={M.backWall} tile={2.5} />
            <TBox cast p={[(x0 + x1) / 2, y0 / 2, z]} s={[x1 - x0, y0, 0.2]} mat={M.backWall} tile={2.5} />
            <TBox cast p={[(x0 + x1) / 2, (y1 + H) / 2, z]} s={[x1 - x0, H - y1, 0.2]} mat={M.backWall} tile={2.5} />
          </>
        );
      })()}
      <BackWindow />
      <TBox p={[0, 0.5, -D + 0.02]} s={[SHOP.width, 1.0, 0.04]} mat={M.wainscot} />
      <TBox p={[0, 1.01, -D + 0.04]} s={[SHOP.width, 0.04, 0.05]} mat={M.beam} />
      <TBox cast p={[0, H + 0.05, -D / 2]} s={[SHOP.width + 0.4, 0.1, D + 0.2]} mat={M.ceiling} />
      {/* Old beams across the ceiling */}
      {[-1.2, -3.4, -5.6, -7.5].map((z) => (
        <TBox key={z} p={[0, H - 0.09, z]} s={[SHOP.width, 0.18, 0.16]} mat={M.beam} />
      ))}
      {/* One old tube left over the back shelf (the rest of the light is in Lights) */}
      <Tube x={1.9} z={-6.9} len={1.2} />

      {/* Posters above the wall run and over the counter */}
      {T.posters.slice(0, 5).map((map, i) => (
        <mesh key={i} position={[W - 0.03, 2.55, -2.0 - i * 1.1]} rotation={[0, -Math.PI / 2, 0]} material={paint('#ffffff', map)}>
          <planeGeometry args={[0.44, 0.66]} />
        </mesh>
      ))}
      {T.posters.slice(5).map((map, i) => (
        <mesh key={i} position={[-W + 0.03, 1.95, -1.2 - i * 1.25]} rotation={[0, Math.PI / 2, 0]} material={paint('#ffffff', map)}>
          <planeGeometry args={[0.6, 0.9]} />
        </mesh>
      ))}

      {/* Genre shelving: one aisle per project grouping, a hanging sign over each */}
      <ShelfUnit p={AISLES.wall.p} rotY={AISLES.wall.rotY} len={AISLES.wall.len} height={2.0} rows={WALL_ROWS} seed={1} wood={M.shelf} />
      <ShelfUnit p={AISLES.islandA.p} rotY={AISLES.islandA.rotY} len={AISLES.islandA.len} height={1.45} rows={ISLAND_ROWS} sides={2} seed={2} covers={false} wood={M.shelf} />
      <ShelfUnit p={AISLES.islandB.p} rotY={AISLES.islandB.rotY} len={AISLES.islandB.len} height={1.45} rows={ISLAND_ROWS} sides={2} seed={3} covers={false} wood={M.shelf} />
      {AISLE_OF.map((a, i) => {
        const x = a === 'wall' ? W - 0.55 : AISLES[a].p[0];
        return <HangingSign key={a} p={[x, 2.45, -2.15]} map={T.signs[i]} w={a === 'wall' ? 0.85 : 1.0} />;
      })}

      {/* Back wall: new releases under the shop's old painted motto */}
      <ShelfUnit p={[1.9, 0, -D + 0.22]} len={2.6} height={2.0} rows={WALL_ROWS} seed={4} wood={M.shelf} />
      <Board p={[1.9, 2.42, -D + 0.035]} map={T.newIn} w={1.2} h={0.375} />
      <Board p={[1.9, 2.86, -D + 0.035]} map={T.rewind} w={2.0} h={0.4375} />

      <Counter front={M.counterFront} top={M.counterTop} />
      <TBox p={[-1.95, 0.3, -0.55]} s={[0.45, 0.6, 0.4]} c="#d1a447" />
      <mesh position={[-1.95, 0.45, -0.345]} material={paint(INK)}>
        <planeGeometry args={[0.3, 0.05]} />
      </mesh>
      <TvCorner clock={T.clock} wood={M.wood} badge={T.badge} />
      <Seasonal />
      {/* The clock beside the TV (the back window is over it), always a little slow */}
      <Prop url={STORE_MODELS.clock} height={0.32} position={[-1.1, 2.02, -D + 0.01]} shadows={false} />
      {/* Stock still in its boxes, stacked in the front corner */}
      <Prop url={STORE_MODELS.box} height={0.34} position={[W - 0.38, 0, -1.4]} rotation={[0, 0.2, 0]} cast={false} />
      <Prop url={STORE_MODELS.box} height={0.34} position={[W - 0.36, 0.34, -1.42]} rotation={[0, -0.25, 0]} cast={false} />
      <Prop url={STORE_MODELS.box} height={0.34} position={[W - 0.75, 0, -1.25]} rotation={[0, 1.4, 0]} cast={false} />
      <WindowDisplay covers={T.covers} />
      <OpenSign />

      {/* A worn rug under the couch and table so the corner reads as a lounge */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[COUCH[0] + 0.1, 0.008, -6.1]} material={paint('#ffffff', T.rug, { rough: 0.95 })} receiveShadow>
        <planeGeometry args={[2.6, 1.62]} />
      </mesh>
      {/* A big potted plant in the corner past the counter */}
      <Prop url={MODELS.plant} height={1.15} fit={0.7} position={[-W + 0.38, 0, -3.6]} cast={false} />
    </group>
  );
}
