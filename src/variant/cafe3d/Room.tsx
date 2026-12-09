'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { SpotLight } from '@react-three/drei';
import * as THREE from 'three';
import { useScene } from '@/scene-core/scene/useScene';
import type { Tier } from '@/scene-core/three/capability';
import { skyFor } from '@/scene-core/three/sky';
import Prop, { MODELS } from './Prop';
import { usePbr } from './pbr';
import { mulberry32, ROOM } from './room-data';
import { chalkboard, cloth, plaster, spine, woodDark, woodPlanks, woodWarm } from './textures';

const CREAM = '#efe4cc';
const FLOOR_REPEAT: [number, number] = [2, 6];
const WALL_REPEAT: [number, number] = [4, 1.5];
const VELVET_REPEAT: [number, number] = [3, 1];
const BEAM_REPEAT: [number, number] = [4, 0.3];

interface BoxProps {
  p: [number, number, number];
  s: [number, number, number];
  c?: string;
  map?: THREE.Texture;
  r?: number;
  m?: number;
  cast?: boolean;
  recv?: boolean;
}

function Box({ p, s, c = '#ffffff', map, r = 0.75, m = 0, cast = false, recv = false }: BoxProps) {
  return (
    <mesh position={p} castShadow={cast} receiveShadow={recv}>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} map={map} roughness={r} metalness={m} />
    </mesh>
  );
}

// Many small objects as one draw call, each with its own transform and tint.
function Instances({
  geometry,
  items,
  map,
}: {
  geometry: THREE.BufferGeometry;
  items: { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; color: THREE.Color }[];
  map?: THREE.Texture;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new THREE.Object3D();
    items.forEach((it, i) => {
      o.position.set(it.x, it.y, it.z);
      o.scale.set(it.sx, it.sy, it.sz);
      o.rotation.set(0, it.ry, 0);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, it.color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, items.length]} castShadow={false}>
      <meshStandardMaterial map={map} roughness={0.55} />
    </instancedMesh>
  );
}

function Lamp({ z, lightRef }: { z: number; lightRef: (l: THREE.SpotLight | null) => void }) {
  return (
    <group position={[0, 2.62, z]}>
      <Prop url={MODELS.lamp} height={0.9} position={[0, 0.78, 0]} anchor="top" shadows={false} />
      <mesh position={[0, -0.1, 0]}>
        <sphereGeometry args={[0.09, 20, 14]} />
        <meshBasicMaterial color="#fff0c8" toneMapped={false} />
      </mesh>
      <SpotLight
        ref={lightRef}
        position={[0, -0.12, 0]}
        target-position={[0, -1, z]}
        angle={0.55}
        penumbra={1}
        distance={10}
        attenuation={5.5}
        anglePower={5}
        opacity={0.28}
        color="#ffc27a"
        intensity={30}
        decay={1.6}
      />
    </group>
  );
}

function Table({ x, z, rot = 0 }: { x: number; z: number; rot?: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <Prop url={MODELS.table} height={0.76} />
      <mesh position={[0.07, 0.81, 0.03]} castShadow>
        <cylinderGeometry args={[0.052, 0.04, 0.09, 20]} />
        <meshStandardMaterial color="#f7f2ea" roughness={0.25} />
      </mesh>
      {[-1, 1].map((sd) => (
        <Prop key={sd} url={MODELS.chair} height={0.92} position={[0.78 * sd, 0, 0]} rotation={[0, sd > 0 ? -Math.PI / 2 : Math.PI / 2, 0]} />
      ))}
    </group>
  );
}

function Plant({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  const leaves = useMemo(() => {
    const r = mulberry32(Math.round(x * 31 + z * 17 + 5));
    return Array.from({ length: 22 }, (_, i) => ({
      yaw: (i / 22) * Math.PI * 2 + r() * 0.4,
      tilt: 0.35 + r() * 0.75,
      len: 0.34 + r() * 0.3,
      hue: 105 + r() * 25,
      lit: 22 + r() * 16,
    }));
  }, [x, z]);
  return (
    <group position={[x, 0, z]} scale={s}>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.15, 0.4, 24]} />
        <meshStandardMaterial color="#b0603a" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.41, 0]}>
        <cylinderGeometry args={[0.19, 0.19, 0.02, 24]} />
        <meshStandardMaterial color="#2b1b10" roughness={1} />
      </mesh>
      {leaves.map((l, i) => (
        <group key={i} position={[0, 0.42, 0]} rotation={[0, l.yaw, 0]}>
          <group rotation={[0, 0, -l.tilt]}>
            <mesh position={[0, l.len / 2, 0]} scale={[0.07, l.len, 0.012]} castShadow>
              <sphereGeometry args={[0.5, 12, 8]} />
              <meshStandardMaterial color={`hsl(${l.hue} 45% ${l.lit}%)`} roughness={0.6} side={THREE.DoubleSide} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

function Board({ z, tex }: { z: number; tex: THREE.Texture }) {
  return (
    <group position={[-3.93, 1.9, z]} rotation={[0, Math.PI / 2, 0]}>
      <Box p={[0, 0, 0]} s={[1.6, 1.1, 0.06]} c="#5a3a22" r={0.6} />
      <mesh position={[0, 0, 0.034]}>
        <planeGeometry args={[1.46, 0.94]} />
        <meshStandardMaterial map={tex} roughness={0.9} />
      </mesh>
    </group>
  );
}

// The cafe: plastered walls, plank floor, beams, a dense back-bar of books, jars
// and cups, tables, the window seat, pendant lamps with light cones, and chalk
// boards that double as hotspots. Light follows the scene state.
export default function Room({ tier }: { tier: Tier }) {
  const { state } = useScene();
  const sky = skyFor(state);
  const skyRef = useRef(sky);
  skyRef.current = sky;
  const lamps = useRef<(THREE.SpotLight | null)[]>([]);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const win = useRef<THREE.DirectionalLight>(null);
  const flash = useRef({ next: 4, level: 0 });
  const shadows = tier === 'high';

  const T = useMemo(
    () => ({
      plaster: plaster(),
      planks: woodPlanks(),
      dark: woodDark(),
      warm: woodWarm(),
      spine: spine(),
      cushion: cloth('#a24b3f'),
      boards: [
        chalkboard(['Backend by day', 'Full-stack, Cebu', 'Ask about the weather'], 'About'),
        chalkboard(['Podcast pipeline on AWS', 'Stripe checkout funnel', 'Silent-failure monitor'], 'Experience'),
        chalkboard(['Client work', 'Platforms', 'Experiments'], 'Projects'),
      ],
    }),
    [],
  );

  // Back-bar contents: books, jars, cups placed shelf by shelf along the wall.
  const stock = useMemo(() => {
    const r = mulberry32(42);
    const books: { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; color: THREE.Color }[] = [];
    const jars: typeof books = [];
    const cups: typeof books = [];
    const shelves = [1.5, 2.0, 2.5, 3.0];
    const palette = [0.0, 0.03, 0.08, 0.11, 0.33, 0.55, 0.6, 0.75];
    shelves.forEach((y, si) => {
      let z = -7.3;
      while (z < 4.3) {
        const kind = r();
        const col = new THREE.Color();
        if (kind < 0.62) {
          const w = 0.035 + r() * 0.05;
          const h = 0.2 + r() * 0.13;
          col.setHSL(palette[(r() * palette.length) | 0] + (r() - 0.5) * 0.03, 0.35 + r() * 0.35, 0.28 + r() * 0.2);
          books.push({ x: 3.83, y: y + 0.025 + h / 2, z: z + w / 2, sx: 0.2, sy: h, sz: w, ry: 0, color: col });
          z += w + 0.004;
        } else if (kind < 0.8) {
          const rad = 0.045 + r() * 0.03;
          col.setHSL(0.08 + r() * 0.08, 0.3 + r() * 0.2, 0.55 + r() * 0.2);
          jars.push({ x: 3.83, y: y + 0.025 + 0.1, z: z + rad, sx: rad * 2, sy: 0.2, sz: rad * 2, ry: 0, color: col });
          z += rad * 2 + 0.01;
        } else {
          const rad = 0.05;
          col.setHSL(0.1, 0.08 + r() * 0.1, 0.82 + r() * 0.1);
          cups.push({ x: 3.83, y: y + 0.025 + 0.05, z: z + rad, sx: rad * 2, sy: 0.1, sz: rad * 2, ry: 0, color: col });
          z += rad * 2 + 0.015;
        }
        if (si === 3 && r() > 0.9) z += 0.4;
      }
    });
    return { books, jars, cups };
  }, []);
  const bookGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 18), []);

  useFrame((_, dt) => {
    const sk = skyRef.current;
    const k = 1 - Math.pow(0.002, dt);
    const day = !sk.night;
    const openness = 1 - sk.dim * 2.2;
    const f = flash.current;
    if (state.weather === 'storm') {
      f.next -= dt;
      if (f.next <= 0) {
        f.level = 1;
        f.next = 6 + Math.random() * 10;
      }
    }
    f.level *= Math.pow(0.02, dt);
    if (hemi.current) {
      const target = (day ? 1.9 : 0.7) * Math.max(openness, 0.5) + f.level * 0.8;
      hemi.current.intensity += (target - hemi.current.intensity) * k;
      hemi.current.color.lerp(new THREE.Color(sk.top), k);
    }
    if (win.current) {
      const target = (day ? 3.0 : 0.9) * Math.max(openness, 0.2) * (state.weather === 'fog' ? 0.6 : 1) + f.level * 4;
      win.current.intensity += (target - win.current.intensity) * k;
      win.current.color.lerp(new THREE.Color(day ? '#fff0d2' : '#8fa8d8'), k);
    }
    lamps.current.forEach((l) => {
      if (!l) return;
      const target = day ? 60 : 130;
      l.intensity += (target - l.intensity) * k;
    });
  });

  const W = ROOM.width / 2;
  const D = ROOM.depth;
  const wz = ROOM.windowZ;
  const midZ = wz + D / 2;
  const wall = { map: T.plaster, r: 0.95 };
  const pFloor = usePbr('floor', FLOOR_REPEAT);
  const pWall = usePbr('wall', WALL_REPEAT);
  const pVelvet = usePbr('velvet', VELVET_REPEAT);
  const pBeam = usePbr('beam', BEAM_REPEAT);

  return (
    <group>
      <hemisphereLight ref={hemi} args={['#bfe3f5', '#4a3020', 0.8]} />
      <directionalLight
        ref={win}
        position={[0.5, 4.5, -20]}
        intensity={3}
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-camera-near={8}
        shadow-camera-far={40}
        shadow-bias={-0.0004}
        shadow-radius={5}
      />

      {/* Soft warm fill along the ceiling so the walls read, like bounce light */}
      {[6.5, 2.5, -1.5, -5].map((z) => (
        <pointLight key={z} position={[0, 2.9, z]} color="#ffd2a0" intensity={8} distance={9} decay={1.6} />
      ))}

      {/* Floor and ceiling */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, midZ]} receiveShadow>
        <planeGeometry args={[ROOM.width, D]} />
        <meshStandardMaterial {...pFloor} color="#e8c9a0" normalScale={new THREE.Vector2(0.8, 0.8)} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, ROOM.height, midZ]}>
        <planeGeometry args={[ROOM.width, D]} />
        <meshStandardMaterial color="#7a5638" map={T.plaster} roughness={0.95} />
      </mesh>
      {[...Array(7)].map((_, i) => (
        <mesh key={i} position={[0, ROOM.height - 0.12, wz + 2 + i * 2.4]} castShadow>
          <boxGeometry args={[ROOM.width, 0.24, 0.22]} />
          <meshStandardMaterial {...pBeam} color="#9a7552" />
        </mesh>
      ))}

      {/* Side walls with a wainscot */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[W * s, ROOM.height / 2, midZ]} rotation={[0, (-s * Math.PI) / 2, 0]} receiveShadow>
            <planeGeometry args={[D, ROOM.height]} />
            <meshStandardMaterial {...pWall} color="#f3dcb4" />
          </mesh>
          <Box p={[(W - 0.04) * s, 0.55, midZ]} s={[0.08, 1.1, D]} map={T.dark} r={0.6} />
          <Box p={[(W - 0.05) * s, 1.12, midZ]} s={[0.12, 0.05, D]} map={T.warm} r={0.5} />
        </group>
      ))}

      {/* Back wall around the window opening */}
      <Box p={[-3.2, ROOM.height / 2, wz]} s={[1.6, ROOM.height, 0.3]} {...wall} cast recv />
      <Box p={[3.2, ROOM.height / 2, wz]} s={[1.6, ROOM.height, 0.3]} {...wall} cast recv />
      <Box p={[0, 0.45, wz]} s={[4.8, 0.9, 0.3]} map={T.dark} r={0.6} cast />
      <Box p={[0, 3.2, wz]} s={[4.8, 0.4, 0.3]} {...wall} cast />
      {/* Window frame, mullions and glass */}
      <Box p={[0, 2.05, wz + 0.05]} s={[0.07, 2.3, 0.1]} c={CREAM} r={0.5} />
      <Box p={[0, 2.0, wz + 0.05]} s={[4.8, 0.07, 0.1]} c={CREAM} r={0.5} />
      <Box p={[0, 0.96, wz + 0.2]} s={[5.2, 0.08, 0.5]} map={T.warm} r={0.45} cast />
      <mesh position={[0, 2.05, wz + 0.02]}>
        <planeGeometry args={[4.8, 2.3]} />
        <meshBasicMaterial color="#cfe4f2" transparent opacity={0.05} depthWrite={false} />
      </mesh>

      {/* Front wall around the doorway */}
      <Box p={[-2.6, ROOM.height / 2, wz + D]} s={[2.8, ROOM.height, 0.3]} {...wall} />
      <Box p={[2.6, ROOM.height / 2, wz + D]} s={[2.8, ROOM.height, 0.3]} {...wall} />
      <Box p={[0, 2.95, wz + D]} s={[2.4, 0.9, 0.3]} {...wall} />

      {/* Counter, right side */}
      <Box p={[3.0, 0.55, -0.2]} s={[1.0, 1.1, 8]} map={T.dark} r={0.55} cast recv />
      <Box p={[2.95, 1.12, -0.2]} s={[1.2, 0.08, 8.2]} c="#e8dcc4" r={0.22} cast recv />
      <Box p={[3.0, 1.46, 4]} s={[0.5, 0.65, 0.55]} c="#c4c9cf" r={0.25} m={0.7} cast />
      <Box p={[3.0, 1.25, 2.9]} s={[0.55, 0.3, 0.7]} c="#2a2a2e" r={0.35} m={0.3} cast />
      <mesh position={[3.0, 1.22, 0.1]}>
        <boxGeometry args={[0.55, 0.4, 1.6]} />
        <meshStandardMaterial color="#cfe0ea" transparent opacity={0.3} roughness={0.05} metalness={0.1} />
      </mesh>
      <mesh position={[3.0, 1.2, -1.6]}>
        <sphereGeometry args={[0.07, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#d9ab3d" metalness={0.85} roughness={0.25} />
      </mesh>

      {/* Back-bar: shelves along the right wall, densely stocked */}
      {[1.5, 2.0, 2.5, 3.0].map((y) => (
        <Box key={y} p={[3.85, y, -1.5]} s={[0.34, 0.05, 11.8]} map={T.warm} r={0.5} />
      ))}
      <Instances geometry={bookGeo} items={stock.books} map={T.spine} />
      <Instances geometry={cylGeo} items={stock.jars} map={T.spine} />
      <Instances geometry={cylGeo} items={stock.cups} />

      {/* Left side: tables, plants, chalk boards */}
      <Table x={-2.3} z={3.4} />
      <Table x={-2.3} z={0.2} />
      <Table x={-2.4} z={-5.4} rot={Math.PI / 2} />
      <Plant x={-3.5} z={5.6} s={1.3} />
      <Plant x={3.4} z={-6.6} s={1.1} />
      <Plant x={-3.5} z={-1.6} />
      <Board z={3.4} tex={T.boards[0]} />
      <Board z={0.2} tex={T.boards[1]} />
      <Board z={-3.2} tex={T.boards[2]} />

      {/* Corner arcade cabinet */}
      <group position={[-3.3, 0, -6.4]} rotation={[0, 0.45, 0]}>
        <Box p={[0, 0.9, 0]} s={[0.7, 1.8, 0.7]} c="#1b1f3a" r={0.4} cast />
        <mesh position={[0, 1.15, 0.36]}>
          <planeGeometry args={[0.55, 0.4]} />
          <meshBasicMaterial color="#ffd84d" toneMapped={false} />
        </mesh>
        <Box p={[0, 0.72, 0.4]} s={[0.6, 0.12, 0.3]} c="#2b2f55" r={0.4} />
        <mesh position={[-0.1, 0.8, 0.45]}>
          <sphereGeometry args={[0.04, 16, 10]} />
          <meshStandardMaterial color="#e04040" roughness={0.3} />
        </mesh>
      </group>

      {/* Window seat: bench, cushions, small table and cup */}
      <Box p={[0, 0.4, wz + 0.9]} s={[4.4, 0.18, 0.9]} map={T.warm} r={0.5} cast recv />
      <mesh position={[0, 0.55, wz + 0.9]} castShadow>
        <boxGeometry args={[4.2, 0.14, 0.78]} />
        <meshStandardMaterial {...pVelvet} color="#c46a5a" />
      </mesh>
      {[-1.4, 0, 1.4].map((x, i) => (
        <mesh key={i} position={[x, 0.78, wz + 0.55]} rotation={[0.2, 0.2 * i, 0]} castShadow>
          <boxGeometry args={[0.55, 0.4, 0.14]} />
          <meshStandardMaterial map={cloth(['#e9c46a', '#5e8c7a', '#d6805a'][i])} roughness={0.95} />
        </mesh>
      ))}
      <Prop url={MODELS.sideTable} height={0.6} position={[1.0, 0, wz + 2.3]} />
      <mesh position={[1.08, 0.66, wz + 2.3]} castShadow>
        <cylinderGeometry args={[0.05, 0.04, 0.1, 20]} />
        <meshStandardMaterial color="#f7f2ea" roughness={0.25} />
      </mesh>
      <Prop url={MODELS.lounge} height={0.85} position={[2.2, 0, wz + 2.6]} rotation={[0, -0.6, 0]} />

      {/* Counter: bar stools and a kettle */}
      {[-2.8, -0.6, 1.6].map((z) => (
        <Prop key={z} url={MODELS.barChair} height={0.78} position={[2.1, 0, z]} rotation={[0, Math.PI / 2, 0]} />
      ))}
      <Prop url={MODELS.kettle} height={0.26} position={[3.0, 1.16, -3.2]} />
      <Prop url={MODELS.clock} height={0.55} position={[3.92, 3.0, 5.4]} rotation={[0, Math.PI, 0]} shadows={false} />

      {/* Pendant lamps along the aisle, each with a volumetric light cone */}
      {[5.2, 1.0, -3.0].map((z, i) => (
        <Lamp
          key={z}
          z={z}
          lightRef={(l) => {
            lamps.current[i] = l;
          }}
        />
      ))}
    </group>
  );
}
