'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useScene } from '@/scene-core/scene/useScene';
import { skyFor } from '@/scene-core/three/sky';
import { mulberry32, ROOM } from './room-data';

const WOOD = '#8a5a34';
const DARK_WOOD = '#4a2f1c';
const CREAM = '#e9dcc3';
const WALL = '#d9b68c';

function Box({ p, s, c, r = 0.85 }: { p: [number, number, number]; s: [number, number, number]; c: string; r?: number }) {
  return (
    <mesh position={p}>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} roughness={r} flatShading />
    </mesh>
  );
}

// Many small objects as one draw call, each with its own position and colour.
function Instances({
  count,
  geometry,
  build,
}: {
  count: number;
  geometry: THREE.BufferGeometry;
  build: (i: number, o: THREE.Object3D, c: THREE.Color) => void;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      o.position.set(0, 0, 0);
      o.rotation.set(0, 0, 0);
      o.scale.set(1, 1, 1);
      build(i, o, c);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    // build is stable per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, count]}>
      <meshStandardMaterial roughness={0.7} flatShading />
    </instancedMesh>
  );
}

function plankTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  const r = mulberry32(5);
  for (let i = 0; i < 8; i++) {
    const l = 38 + r() * 12;
    g.fillStyle = `hsl(28 ${38 + r() * 10}% ${l}%)`;
    g.fillRect(0, i * 64, 512, 64);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(0, i * 64, 512, 2);
    for (let k = 0; k < 10; k++) {
      g.fillStyle = 'rgba(0,0,0,0.05)';
      g.fillRect(r() * 512, i * 64 + 4 + r() * 56, 40 + r() * 120, 2);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 4);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Lamp({ position, lightRef }: { position: [number, number, number]; lightRef: (l: THREE.PointLight | null) => void }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 1.8, 6]} />
        <meshStandardMaterial color="#1c1410" />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <coneGeometry args={[0.42, 0.34, 20, 1, true]} />
        <meshStandardMaterial color="#c9732f" side={THREE.DoubleSide} roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[0, -0.12, 0]}>
        <sphereGeometry args={[0.1, 12, 10]} />
        <meshBasicMaterial color="#ffe2a8" />
      </mesh>
      <pointLight ref={lightRef} position={[0, -0.25, 0]} color="#ffc27a" intensity={9} distance={11} decay={2} />
    </group>
  );
}

function Table({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.74, 0]}>
        <cylinderGeometry args={[0.45, 0.45, 0.05, 20]} />
        <meshStandardMaterial color={WOOD} roughness={0.7} flatShading />
      </mesh>
      <mesh position={[0, 0.37, 0]}>
        <cylinderGeometry args={[0.04, 0.06, 0.72, 8]} />
        <meshStandardMaterial color={DARK_WOOD} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.28, 0.3, 0.04, 14]} />
        <meshStandardMaterial color={DARK_WOOD} />
      </mesh>
      <mesh position={[0.05, 0.82, 0.02]}>
        <cylinderGeometry args={[0.05, 0.04, 0.09, 10]} />
        <meshStandardMaterial color="#f4efe6" roughness={0.4} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[0.85 * s, 0, 0]} rotation={[0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
          <Box p={[0, 0.45, 0]} s={[0.42, 0.05, 0.42]} c={WOOD} />
          <Box p={[0, 0.72, -0.19]} s={[0.42, 0.5, 0.05]} c={WOOD} />
          {[[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].map(([lx, lz], i) => (
            <Box key={i} p={[lx, 0.22, lz]} s={[0.04, 0.44, 0.04]} c={DARK_WOOD} />
          ))}
        </group>
      ))}
    </group>
  );
}

function Plant({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.2, 0.15, 0.4, 10]} />
        <meshStandardMaterial color="#b0603a" roughness={0.8} flatShading />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[Math.cos(i * 1.3) * 0.12, 0.65 + i * 0.12, Math.sin(i * 1.3) * 0.12]} rotation={[0.3 * Math.cos(i), 0, 0.3 * Math.sin(i)]}>
          <icosahedronGeometry args={[0.2 - i * 0.015, 0]} />
          <meshStandardMaterial color={`hsl(${110 + i * 6} 40% ${28 + i * 3}%)`} flatShading roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

// The cafe: walls, floor, beams, counter, back-bar shelves, tables, the window
// seat, pendant lamps, and a few wall pieces that become hotspots. Light follows
// the scene: warm lamps always, daylight (or moonlight) through the window.
export default function Room() {
  const { state } = useScene();
  const sky = skyFor(state);
  const skyRef = useRef(sky);
  skyRef.current = sky;
  const lamps = useRef<(THREE.PointLight | null)[]>([]);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const win = useRef<THREE.DirectionalLight>(null);
  const flash = useRef({ next: 4, level: 0 });
  const floorTex = useMemo(plankTexture, []);

  const cupGeo = useMemo(() => new THREE.CylinderGeometry(0.05, 0.04, 0.1, 8), []);
  const jarGeo = useMemo(() => new THREE.CylinderGeometry(0.07, 0.07, 0.2, 8), []);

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
      const target = (day ? 1.1 : 0.22) * Math.max(openness, 0.4) + f.level * 0.8;
      hemi.current.intensity += (target - hemi.current.intensity) * k;
      hemi.current.color.lerp(new THREE.Color(sk.top), k);
    }
    if (win.current) {
      const target = (day ? 2.2 : 0.35) * Math.max(openness, 0.15) * (state.weather === 'fog' ? 0.6 : 1) + f.level * 3;
      win.current.intensity += (target - win.current.intensity) * k;
      win.current.color.lerp(new THREE.Color(day ? '#fff2d8' : '#8fa8d8'), k);
    }
    lamps.current.forEach((l) => {
      if (!l) return;
      const target = day ? 5 : 11;
      l.intensity += (target - l.intensity) * k;
    });
  });

  const W = ROOM.width / 2;
  const D = ROOM.depth;
  const wz = ROOM.windowZ;
  const midZ = wz + D / 2;

  return (
    <group>
      <hemisphereLight ref={hemi} args={['#bfe3f5', '#3a2616', 0.5]} />
      <directionalLight ref={win} position={[0, 4, -20]} target-position={[0, 0, 0]} intensity={2} />

      {/* Floor and ceiling */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, midZ]}>
        <planeGeometry args={[ROOM.width, D]} />
        <meshStandardMaterial map={floorTex} roughness={0.55} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, ROOM.height, midZ]}>
        <planeGeometry args={[ROOM.width, D]} />
        <meshStandardMaterial color="#6a4a30" roughness={0.9} />
      </mesh>
      {[...Array(7)].map((_, i) => (
        <Box key={i} p={[0, ROOM.height - 0.12, wz + 2 + i * 2.4]} s={[ROOM.width, 0.24, 0.22]} c={DARK_WOOD} />
      ))}

      {/* Side walls with a wainscot */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[W * s, ROOM.height / 2, midZ]} rotation={[0, (-s * Math.PI) / 2, 0]}>
            <planeGeometry args={[D, ROOM.height]} />
            <meshStandardMaterial color={WALL} roughness={0.95} />
          </mesh>
          <Box p={[(W - 0.04) * s, 0.55, midZ]} s={[0.08, 1.1, D]} c={DARK_WOOD} />
        </group>
      ))}

      {/* Back wall around the window opening */}
      <Box p={[-3.2, ROOM.height / 2, wz]} s={[1.6, ROOM.height, 0.3]} c={WALL} r={0.95} />
      <Box p={[3.2, ROOM.height / 2, wz]} s={[1.6, ROOM.height, 0.3]} c={WALL} r={0.95} />
      <Box p={[0, 0.45, wz]} s={[4.8, 0.9, 0.3]} c={DARK_WOOD} />
      <Box p={[0, 3.2, wz]} s={[4.8, 0.4, 0.3]} c={WALL} r={0.95} />
      {/* Window frame, mullions and glass */}
      <Box p={[0, 2.05, wz + 0.05]} s={[0.07, 2.3, 0.1]} c={CREAM} />
      <Box p={[0, 2.0, wz + 0.05]} s={[4.8, 0.07, 0.1]} c={CREAM} />
      <Box p={[0, 0.96, wz + 0.2]} s={[5.2, 0.08, 0.5]} c={WOOD} />
      <mesh position={[0, 2.05, wz + 0.02]}>
        <planeGeometry args={[4.8, 2.3]} />
        <meshBasicMaterial color="#cfe4f2" transparent opacity={0.06} depthWrite={false} />
      </mesh>

      {/* Front wall with the doorway the camera enters through */}
      <Box p={[-2.6, ROOM.height / 2, wz + D]} s={[2.8, ROOM.height, 0.3]} c={WALL} r={0.95} />
      <Box p={[2.6, ROOM.height / 2, wz + D]} s={[2.8, ROOM.height, 0.3]} c={WALL} r={0.95} />
      <Box p={[0, 2.95, wz + D]} s={[2.4, 0.9, 0.3]} c={WALL} r={0.95} />

      {/* Counter, right side */}
      <Box p={[3.0, 0.55, -0.2]} s={[1.0, 1.1, 8]} c={DARK_WOOD} />
      <Box p={[2.95, 1.12, -0.2]} s={[1.2, 0.08, 8.2]} c="#d9c8aa" r={0.4} />
      <Box p={[3.0, 1.45, 4]} s={[0.5, 0.65, 0.55]} c="#b9bec4" r={0.35} />
      <Box p={[3.0, 1.25, 2.9]} s={[0.55, 0.3, 0.7]} c="#2a2a2e" r={0.4} />
      <mesh position={[3.0, 1.22, 0.1]}>
        <boxGeometry args={[0.55, 0.4, 1.6]} />
        <meshStandardMaterial color="#cfe0ea" transparent opacity={0.35} roughness={0.1} />
      </mesh>
      {/* Reservation bell */}
      <mesh position={[3.0, 1.2, -1.6]}>
        <sphereGeometry args={[0.07, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#d4a63a" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* Back-bar shelves along the right wall, stocked with jars and cups */}
      {[1.45, 1.95, 2.45].map((y) => (
        <Box key={y} p={[3.85, y, 0.5]} s={[0.3, 0.05, 7]} c={DARK_WOOD} />
      ))}
      <Instances
        count={210}
        geometry={jarGeo}
        build={(i, o, c) => {
          const r = mulberry32(i + 100);
          const row = i % 3;
          o.position.set(3.85, [1.55, 2.05, 2.55][row], -2.9 + ((i / 3) | 0) * 0.1);
          o.scale.set(0.9 + r() * 0.5, 0.7 + r() * 0.9, 0.9 + r() * 0.5);
          c.setHSL(r() * 0.12 + (r() > 0.5 ? 0.07 : 0.55), 0.35 + r() * 0.3, 0.35 + r() * 0.25);
        }}
      />
      <Instances
        count={90}
        geometry={cupGeo}
        build={(i, o, c) => {
          const r = mulberry32(i + 900);
          o.position.set(3.85, 1.51 + ((i % 3) * 0.5), 3.4 - ((i / 3) | 0) * 0.07);
          o.scale.setScalar(0.9 + r() * 0.3);
          c.setHSL(0.1, 0.1 + r() * 0.2, 0.75 + r() * 0.15);
        }}
      />

      {/* Left side: tables and chairs, plants, wall boards */}
      <Table x={-2.3} z={3.4} />
      <Table x={-2.3} z={0.2} />
      <Table x={-2.3} z={-3.0} />
      <Plant x={-3.5} z={5.6} s={1.3} />
      <Plant x={3.4} z={-6.6} s={1.1} />
      <Plant x={-3.5} z={-1.6} />
      {[3.4, 0.2, -3.2].map((z, i) => (
        <group key={z} position={[-3.93, 1.9, z]} rotation={[0, Math.PI / 2, 0]}>
          <Box p={[0, 0, 0]} s={[1.5, 1.0, 0.06]} c={DARK_WOOD} />
          <Box p={[0, 0, 0.04]} s={[1.38, 0.88, 0.02]} c={i === 2 ? '#2d3b2f' : '#262b31'} r={0.95} />
          {[-0.4, -0.1, 0.2].map((y) => (
            <Box key={y} p={[-0.2 + (y > 0 ? 0.1 : 0), y, 0.06]} s={[0.7 + (y < -0.2 ? 0.2 : 0), 0.025, 0.005]} c="#e8e2d0" />
          ))}
        </group>
      ))}

      {/* Corner arcade cabinet */}
      <group position={[-3.3, 0, -6.4]} rotation={[0, 0.45, 0]}>
        <Box p={[0, 0.9, 0]} s={[0.7, 1.8, 0.7]} c="#1b1f3a" />
        <Box p={[0, 1.15, 0.36]} s={[0.55, 0.4, 0.02]} c="#ffd84d" />
        <Box p={[0, 0.72, 0.4]} s={[0.6, 0.12, 0.3]} c="#2b2f55" />
        <mesh position={[-0.1, 0.8, 0.45]}>
          <sphereGeometry args={[0.04, 8, 6]} />
          <meshStandardMaterial color="#e04040" />
        </mesh>
      </group>

      {/* Window seat: bench with cushions, a little table and cup */}
      <Box p={[0, 0.4, wz + 0.9]} s={[4.4, 0.18, 0.9]} c={WOOD} />
      <Box p={[0, 0.55, wz + 0.9]} s={[4.2, 0.14, 0.78]} c="#a24b3f" r={0.95} />
      {[-1.4, 0, 1.4].map((x, i) => (
        <mesh key={i} position={[x, 0.78, wz + 0.55]} rotation={[0.2, 0.2 * i, 0]}>
          <boxGeometry args={[0.55, 0.4, 0.14]} />
          <meshStandardMaterial color={['#e9c46a', '#5e8c7a', '#d6805a'][i]} roughness={0.95} flatShading />
        </mesh>
      ))}
      <group position={[1.0, 0, wz + 2.3]}>
        <mesh position={[0, 0.65, 0]}>
          <cylinderGeometry args={[0.36, 0.36, 0.05, 18]} />
          <meshStandardMaterial color={WOOD} roughness={0.6} flatShading />
        </mesh>
        <mesh position={[0, 0.32, 0]}>
          <cylinderGeometry args={[0.04, 0.05, 0.62, 8]} />
          <meshStandardMaterial color={DARK_WOOD} />
        </mesh>
        <mesh position={[0.08, 0.73, 0]}>
          <cylinderGeometry args={[0.05, 0.04, 0.1, 10]} />
          <meshStandardMaterial color="#f7f2ea" roughness={0.4} />
        </mesh>
      </group>

      {/* Pendant lamps along the aisle */}
      {[5.2, 1.0, -3.0].map((z, i) => (
        <Lamp
          key={z}
          position={[0, 2.55, z]}
          lightRef={(l) => {
            lamps.current[i] = l;
          }}
        />
      ))}
    </group>
  );
}
