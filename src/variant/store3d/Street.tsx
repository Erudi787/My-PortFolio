'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { TimeOfDay, Weather } from '@/scene-core/scene/scene-types';
import { useScene } from '@/scene-core/scene/useScene';
import { skyFor } from '@/scene-core/three/sky';
import { usePbr } from '../cafe3d/pbr';
import { lightning } from './Lights';
import { DISPLAY, DOOR, FACADE_HEIGHT, HALF_W, SHOP, STREET } from './store-data';
import { awning, doorCard, iconSign, paving, shopSign, shutter, valance, windows } from './store-textures';
import { useSurface } from './surfaces';
import { glow, TBox, TCyl, paint } from './paint';

const TRIM = '#4a3326';
/** Cream paint on the shopfront's frames and mouldings. */
const FRAME = '#e3d6b8';
const KERB = 0.12;
/** World metres per repeat of the brick and board textures (see TBox `tile`). */
const BRICK = 1.1;
const BOARDS = 1.4;

/** Sky dome: a painted gradient, dusk by day and deep violet by night, greyed
 * and dimmed by the weather and lit by lightning. */
function Sky({ time }: { time: TimeOfDay }) {
  const { state } = useScene();
  const stateRef = useRef(state);
  stateRef.current = state;
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const grey = useMemo(() => new THREE.Color(), []);
  const tint = useMemo(() => new THREE.Color(), []);
  useFrame((_, dt) => {
    if (!mat.current) return;
    const sk = skyFor(stateRef.current);
    const k = 1 - Math.pow(0.002, Math.min(dt, 0.1));
    grey.set('#ffffff').lerp(tint.set(sk.night ? '#3a3f4a' : '#9aa1aa'), sk.grey).multiplyScalar(1 - sk.dim);
    mat.current.color.lerp(grey, k);
    if (lightning.level > 0.02) mat.current.color.lerp(tint.set('#ffffff'), lightning.level * 0.6);
  });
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
      <meshBasicMaterial ref={mat} map={map} side={THREE.BackSide} depthWrite={false} fog={false} />
    </mesh>
  );
}

/**
 * Rain darkens the pavement and road and makes them glossy, so the lamps and
 * the shop's windows shine in them; snow lays a pale dusting over both.
 */
function useGround(weather: Weather, pave: THREE.MeshStandardMaterial, road: THREE.MeshStandardMaterial) {
  useEffect(() => {
    const wet = weather === 'rain' || weather === 'storm';
    const snow = weather === 'snow';
    const set = (m: THREE.MeshStandardMaterial, dry: string) => {
      const c = new THREE.Color(dry);
      if (wet) c.multiplyScalar(0.62);
      if (snow) c.lerp(new THREE.Color('#eef2f6'), 0.55).multiplyScalar(1.15);
      m.color.copy(c);
      m.roughness = wet ? 0.32 : snow ? 0.85 : 1;
      m.metalness = wet ? 0.1 : 0;
    };
    set(pave, '#f2ece2');
    set(road, '#9a9aa0');
  }, [weather, pave, road]);
}

/** The glass door: hinged on its left edge, it swings into the shop as `open` goes 0 → 1. */
function Door({ open, card }: { open: React.RefObject<number>; card: THREE.Texture }) {
  const hinge = useRef<THREE.Group>(null);
  const w = DOOR.x1 - DOOR.x0;
  useFrame(() => {
    if (hinge.current) hinge.current.rotation.y = (open.current ?? 0) * 1.45;
  });
  const glass = useMemo(() => new THREE.MeshBasicMaterial({ color: '#cfe3df', transparent: true, opacity: 0.14, depthWrite: false }), []);
  return (
    <group ref={hinge} position={[DOOR.x0, 0, 0.02]}>
      {/* frame, and a solid kick panel at the foot */}
      <TBox p={[w / 2, DOOR.height - 0.04, 0]} s={[w, 0.08, 0.06]} c={FRAME} />
      <TBox p={[w / 2, 0.2, 0]} s={[w, 0.4, 0.06]} c={FRAME} />
      <TBox p={[0.04, DOOR.height / 2, 0]} s={[0.08, DOOR.height, 0.06]} c={FRAME} />
      <TBox p={[w - 0.04, DOOR.height / 2, 0]} s={[0.08, DOOR.height, 0.06]} c={FRAME} />
      <mesh position={[w / 2, (DOOR.height + 0.4) / 2, 0]} material={glass}>
        <planeGeometry args={[w - 0.16, DOOR.height - 0.48]} />
      </mesh>
      {/* brass push plate and the OPEN card on its string */}
      <TBox p={[w - 0.16, 1.05, 0.04]} s={[0.07, 0.3, 0.01]} c="#b08a4a" surf={{ metal: 0.7, rough: 0.35 }} />
      <mesh position={[w / 2, 1.62, 0.04]} rotation={[0, 0, 0.03]} material={paint('#ffffff', card)}>
        <planeGeometry args={[0.36, 0.18]} />
      </mesh>
    </group>
  );
}

/** A neighbour's shopfront with its shutter down (or lit and open), and two storeys of flats above. */
function Neighbour({ x0, x1, seed, lit, icon, sign, brick }: { x0: number; x1: number; seed: number; lit: boolean; icon: 'bowl' | 'cup' | 'star'; sign: string; brick: THREE.Material }) {
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const T = useMemo(() => ({ win: windows(seed, Math.round(w / 1.4), 3), shut: shutter(seed), sign: iconSign(icon, sign) }), [seed, w, icon, sign]);
  const win = useMemo(() => new THREE.MeshStandardMaterial({ map: T.win, alphaTest: 0.5, roughness: 0.6 }), [T.win]);
  const h = FACADE_HEIGHT + (seed % 3) * 0.9;
  return (
    <group>
      <TBox p={[cx, h / 2, -2]} s={[w, h, 4]} mat={brick} tile={BRICK} />
      <mesh position={[cx, (SHOP.height + h) / 2, 0.01]} material={win}>
        <planeGeometry args={[w - 0.2, h - SHOP.height - 0.2]} />
      </mesh>
      {/* ground floor: shutter or a lit front */}
      <mesh position={[cx, 1.35, 0.01]} material={lit ? glow('#ffcf8a', 0.9) : paint('#ffffff', T.shut, { metal: 0.4, rough: 0.6 })}>
        <planeGeometry args={[w - 1.2, 2.5]} />
      </mesh>
      <TBox p={[cx, 2.95, 0.25]} s={[w - 0.8, 0.5, 0.3]} mat={lit ? glow('#ffffff', 0.85, T.sign) : paint('#ffffff', T.sign)} />
      <TBox p={[cx, SHOP.height + 0.05, 0.15]} s={[w, 0.12, 0.3]} c={TRIM} />
    </group>
  );
}

/** A drinks machine on the pavement, its front lit. */
function Vending({ x }: { x: number }) {
  return (
    <group position={[x, KERB, 0.45]}>
      <TBox p={[0, 0.95, 0]} s={[0.9, 1.9, 0.7]} c="#9e4a48" />
      <TBox p={[0, 1.2, 0.351]} s={[0.7, 0.9, 0.01]} mat={glow('#e8f6ff', 0.9)} />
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

/** A gooseneck lamp over the shop sign: a bent arm from the wall and an enamel shade. */
function Gooseneck({ x, night }: { x: number; night: boolean }) {
  const top = SHOP.height + 0.9;
  const arm = useMemo(
    () => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, top, 0.36), new THREE.Vector3(x, top + 0.42, 0.42), new THREE.Vector3(x, top + 0.3, 0.82)), 16, 0.012, 6),
    [x, top],
  );
  const metal = paint('#2f4a44', null, { metal: 0.5, rough: 0.45 });
  return (
    <group>
      <mesh geometry={arm} material={metal} />
      <TBox p={[x, top, 0.36]} s={[0.08, 0.08, 0.02]} c="#2f4a44" surf={{ metal: 0.5, rough: 0.45 }} />
      <group position={[x, top + 0.26, 0.84]} rotation={[-0.55, 0, 0]}>
        <mesh material={metal}>
          <cylinderGeometry args={[0.03, 0.1, 0.12, 14, 1, true]} />
        </mesh>
        <mesh position={[0, -0.04, 0]} material={glow('#ffe6b0', night ? 2.4 : 0.7)}>
          <sphereGeometry args={[0.03, 10, 8]} />
        </mesh>
      </group>
    </group>
  );
}

export default function Street({ time, door }: { time: TimeOfDay; door: React.RefObject<number> }) {
  const night = time === 'night';
  const T = useMemo(
    () => ({ sign: shopSign(), pave: paving(), flats: windows(11, 5, 3), awning: awning(), valance: valance(), card: doorCard() }),
    [],
  );
  const W = HALF_W;
  const depth = 0.25;
  const roadZ = STREET.pavement;
  const roadEnd = roadZ + STREET.road;
  const displayW = DISPLAY.x1 - DISPLAY.x0;

  // Old red brick on the building, a sootier brick next door, the shopfront in
  // painted boards, asphalt in the road and its grain in the paving slabs.
  const M = {
    brick: useSurface('brick', [1, 1], { color: '#f0cdb6' }),
    brickNext: useSurface('brick', [1, 1], { color: '#c9bcb0' }),
    timber: useSurface('beam', [1, 1], { color: '#4f7a70', bright: 1.2 }),
    plaster: useSurface('wall', [1, 1], { color: '#f3dcb4', bright: 1.45 }),
    road: useSurface('asphalt', [10, 1.9], { color: '#9a9aa0' }),
  };
  const grain = usePbr('asphalt', [24, 1.6], 'store');
  const pave = useMemo(
    () => new THREE.MeshStandardMaterial({ map: T.pave, normalMap: grain.normalMap, roughnessMap: grain.roughnessMap, color: '#f2ece2' }),
    [T.pave, grain],
  );
  const { state: scene } = useScene();
  useGround(scene.weather, pave, M.road);
  const flats = useMemo(() => new THREE.MeshStandardMaterial({ map: T.flats, alphaTest: 0.5, roughness: 0.6 }), [T.flats]);
  const canvas = useMemo(() => new THREE.MeshStandardMaterial({ map: T.awning, roughness: 0.9 }), [T.awning]);
  const frill = useMemo(() => {
    const map = T.valance.clone();
    map.repeat.set((displayW + 0.4) / 1.0, 1);
    map.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide });
  }, [T.valance, displayW]);

  // The front wall: pieces left of the door, over it, between door and window,
  // under and over the window, and right of it.
  const front: [[number, number, number], [number, number, number]][] = [
    [[(-W + DOOR.x0) / 2, SHOP.height / 2, -depth / 2], [DOOR.x0 + W, SHOP.height, depth]],
    [[(DOOR.x0 + DOOR.x1) / 2, (DOOR.height + SHOP.height) / 2, -depth / 2], [DOOR.x1 - DOOR.x0, SHOP.height - DOOR.height, depth]],
    [[(DOOR.x1 + DISPLAY.x0) / 2, SHOP.height / 2, -depth / 2], [DISPLAY.x0 - DOOR.x1, SHOP.height, depth]],
    [[(DISPLAY.x0 + DISPLAY.x1) / 2, DISPLAY.sill / 2, -depth / 2], [displayW, DISPLAY.sill, depth]],
    [[(DISPLAY.x0 + DISPLAY.x1) / 2, (DISPLAY.head + SHOP.height) / 2, -depth / 2], [displayW, SHOP.height - DISPLAY.head, depth]],
    [[(DISPLAY.x1 + W) / 2, SHOP.height / 2, -depth / 2], [W - DISPLAY.x1, SHOP.height, depth]],
  ];

  // The awning hangs from above the window, tilted down 0.42 rad toward the
  // street; its front edge (where the valance hangs) works out from that.
  const awningAt: [number, number, number] = [(DISPLAY.x0 + DISPLAY.x1) / 2, DISPLAY.head + 0.3, 0.45];
  const edgeY = awningAt[1] - 0.5 * Math.sin(0.42);
  const edgeZ = awningAt[2] + 0.5 * Math.cos(0.42);

  return (
    <group>
      <Sky time={time} />

      {/* Ground: pavement, kerb, road with its dashes, far pavement */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, KERB, roadZ / 2]} material={pave} receiveShadow>
        <planeGeometry args={[40, roadZ]} />
      </mesh>
      <TBox p={[0, KERB / 2, roadZ]} s={[40, KERB, 0.18]} c="#a8a39a" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, roadZ + STREET.road / 2]} material={M.road} receiveShadow>
        <planeGeometry args={[40, STREET.road]} />
      </mesh>
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-18 + i * 4, 0.004, roadZ + STREET.road / 2]} material={paint('#d8d0b8', null, { rough: 0.9 })}>
          <planeGeometry args={[1.6, 0.12]} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, KERB, roadEnd + STREET.farPavement / 2]} material={pave}>
        <planeGeometry args={[40, STREET.farPavement]} />
      </mesh>

      {/* The shopfront in painted boards around the door and the display window, plaster on the inside */}
      {front.map(([p, sz], i) => (
        <group key={i}>
          <TBox cast p={p} s={sz} mat={M.timber} tile={BOARDS} />
          <TBox p={[p[0], p[1], -depth - 0.01]} s={[sz[0], sz[1], 0.02]} mat={M.plaster} tile={2.5} />
        </group>
      ))}
      {/* Pilasters at the corners and a cream moulding round the window and door */}
      {[-W + 0.12, W - 0.12].map((x) => (
        <TBox key={x} p={[x, SHOP.height / 2, 0.03]} s={[0.24, SHOP.height, 0.1]} c={FRAME} />
      ))}
      <TBox p={[(DISPLAY.x0 + DISPLAY.x1) / 2, DISPLAY.sill * 0.5, 0.01]} s={[displayW - 0.3, DISPLAY.sill * 0.55, 0.03]} c="#3f6a60" />
      <TBox cast p={[(DISPLAY.x0 + DISPLAY.x1) / 2, DISPLAY.head, 0.02]} s={[displayW + 0.1, 0.08, 0.08]} c={FRAME} />
      <TBox cast p={[(DISPLAY.x0 + DISPLAY.x1) / 2, DISPLAY.sill, 0.02]} s={[displayW + 0.1, 0.08, 0.12]} c={FRAME} />
      {[DISPLAY.x0, (DISPLAY.x0 + DISPLAY.x1) / 2, DISPLAY.x1].map((x) => (
        <TBox cast key={x} p={[x, (DISPLAY.sill + DISPLAY.head) / 2, 0.02]} s={[0.08, DISPLAY.head - DISPLAY.sill, 0.08]} c={FRAME} />
      ))}
      <mesh position={[(DISPLAY.x0 + DISPLAY.x1) / 2, (DISPLAY.sill + DISPLAY.head) / 2, -0.05]}>
        <planeGeometry args={[displayW, DISPLAY.head - DISPLAY.sill]} />
        <meshBasicMaterial color="#cfe3df" transparent opacity={0.1} depthWrite={false} />
      </mesh>
      <TBox cast p={[DOOR.x0 - 0.05, DOOR.height / 2, 0.02]} s={[0.08, DOOR.height, 0.1]} c={FRAME} />
      <TBox cast p={[DOOR.x1 + 0.05, DOOR.height / 2, 0.02]} s={[0.08, DOOR.height, 0.1]} c={FRAME} />
      <TBox cast p={[(DOOR.x0 + DOOR.x1) / 2, DOOR.height + 0.04, 0.02]} s={[DOOR.x1 - DOOR.x0 + 0.18, 0.08, 0.1]} c={FRAME} />
      <Door open={door} card={T.card} />

      {/* Striped canvas awning over the window, its scalloped valance hanging at the front */}
      <group position={awningAt} rotation={[0.42, 0, 0]}>
        <TBox cast p={[0, 0, 0]} s={[displayW + 0.4, 0.03, 1.0]} mat={canvas} tile={1.0} />
      </group>
      <mesh position={[awningAt[0], edgeY - 0.1, edgeZ]} material={frill}>
        <planeGeometry args={[displayW + 0.4, 0.2]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[awningAt[0] + s * (displayW / 2 + 0.15), awningAt[1] - 0.25, 0.55]} rotation={[-0.75, 0, 0]} material={paint('#2e2a27', null, { metal: 0.6, rough: 0.4 })}>
          <cylinderGeometry args={[0.01, 0.01, 0.95, 5]} />
        </mesh>
      ))}

      {/* The painted sign board along the fascia, gooseneck lamps over it */}
      <TBox cast p={[0, SHOP.height + 0.45, 0.22]} s={[SHOP.width - 0.4, 0.9, 0.25]} c="#3e2a1c" />
      <mesh position={[0, SHOP.height + 0.45, 0.35]} material={paint('#ffffff', T.sign, { rough: 0.7 })}>
        <planeGeometry args={[SHOP.width - 0.6, 0.78]} />
      </mesh>
      <TBox p={[0, SHOP.height + 0.93, 0.25]} s={[SHOP.width - 0.2, 0.06, 0.32]} c={FRAME} />
      {[-2.2, 0, 2.2].map((x) => (
        <Gooseneck key={x} x={x} night={night} />
      ))}
      {night && <pointLight position={[0, SHOP.height + 0.9, 1.0]} color="#ffd9a0" intensity={4} distance={4.5} decay={1.8} />}
      {/* At night the shop's light spills out of the window onto the boards and the pavement */}
      {night && <pointLight position={[(DISPLAY.x0 + DISPLAY.x1) / 2 - 0.8, 1.5, 0.9]} color="#ffc98a" intensity={3.2} distance={5} decay={1.6} />}

      {/* Flats upstairs: brick, the windows laid over it */}
      <TBox cast p={[0, (SHOP.height + FACADE_HEIGHT) / 2 + 0.45, -SHOP.depth / 2]} s={[SHOP.width, FACADE_HEIGHT - SHOP.height - 0.9, SHOP.depth]} mat={M.brick} tile={BRICK} />
      <mesh position={[0, (SHOP.height + 0.9 + FACADE_HEIGHT) / 2 + 0.0, 0.01]} material={flats}>
        <planeGeometry args={[SHOP.width - 0.3, FACADE_HEIGHT - SHOP.height - 1.1]} />
      </mesh>
      <TBox cast p={[0, FACADE_HEIGHT + 0.5, -SHOP.depth / 2]} s={[SHOP.width + 0.2, 0.15, SHOP.depth + 0.2]} c={TRIM} />

      {/* Neighbours, pavement furniture, a pole and a lamp */}
      <Neighbour x0={-W - 6} x1={-W} seed={4} lit={false} icon="bowl" sign="#9e4a48" brick={M.brickNext} />
      <Neighbour x0={W} x1={W + 5.5} seed={9} lit icon="cup" sign="#5f8f88" brick={M.brick} />
      <Neighbour x0={W + 5.5} x1={W + 11} seed={2} lit={false} icon="star" sign="#6f5a73" brick={M.brickNext} />
      <Neighbour x0={-W - 12} x1={-W - 6} seed={6} lit icon="star" sign="#c0703f" brick={M.brick} />
      <Vending x={W + 0.7} />
      <Pole x={-W - 0.5} z={roadZ - 0.25} />
      <Lamp x={W + 3.2} z={roadZ - 0.3} night={night} />
    </group>
  );
}
