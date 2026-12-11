'use client';

import { Suspense, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { SpotLight } from '@react-three/drei';
import * as THREE from 'three';
import { useScene } from '@/scene-core/scene/useScene';
import { skyFor } from '@/scene-core/three/sky';
import Motes from '../cafe3d/Motes';
import Prop, { MODELS } from '../cafe3d/Prop';
import Shafts from '../cafe3d/Shafts';
import { SHOP } from './store-data';

// Light for the store and its street, following the site's scene state like
// the cafe does. By day a low, warm sun comes through the display window and
// lays a long golden patch across the floor (the walls and ceiling cast the
// rest of the room into shade); by night the street darkens and the shop runs
// on its pendant lamps and the glow of the TV. Storms flash.

/** Lightning, shared so the street's sky flashes with the room's lights (0 = none, 1 = strike). */
export const lightning = { level: 0 };

/** Where the sun shines from: front right, low, so it reaches deep through the window. */
const SUN: [number, number, number] = [6, 7.5, 12];
/** The pendant lamps: over the counter, down the aisles, and over the couch. */
const PENDANTS: [number, number][] = [
  [-2.6, -1.9],
  [1.0, -2.5],
  [1.0, -5.3],
  [-2.0, -6.1],
];
const HANG = SHOP.height - 0.95;
const MOTE_AREA: [number, number, number] = [6.4, 2.6, 7.6];

function Pendant({ x, z, lightRef }: { x: number; z: number; lightRef: (l: THREE.SpotLight | null) => void }) {
  return (
    <group position={[x, HANG, z]}>
      <mesh position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.007, 0.007, 0.5, 6]} />
        <meshStandardMaterial color="#1c1410" metalness={0.6} roughness={0.5} />
      </mesh>
      <Suspense fallback={null}>
        <Prop url={MODELS.lamp} height={0.55} position={[0, 0.52, 0]} anchor="top" shadows={false} />
      </Suspense>
      <mesh position={[0, -0.04, 0]}>
        <sphereGeometry args={[0.07, 18, 12]} />
        <meshBasicMaterial color="#fff0c8" toneMapped={false} />
      </mesh>
      <SpotLight
        ref={lightRef}
        position={[0, -0.06, 0]}
        target-position={[x, -1, z]}
        angle={0.65}
        penumbra={1}
        distance={7}
        attenuation={3.2}
        anglePower={5}
        opacity={0.12}
        color="#ffc27a"
        intensity={18}
        decay={1.6}
      />
    </group>
  );
}

export default function Lights({ shadows, dust }: { shadows: boolean; dust: number }) {
  const { state } = useScene();
  const stateRef = useRef(state);
  stateRef.current = state;
  const hemi = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const lamps = useRef<(THREE.SpotLight | null)[]>([]);
  const fill = useRef<THREE.PointLight>(null);
  const flash = useRef({ level: 0, next: 4 });
  const tmp = useRef(new THREE.Color()).current;

  useFrame((_, dt) => {
    const st = stateRef.current;
    const sk = skyFor(st);
    const k = 1 - Math.pow(0.002, Math.min(dt, 0.1));
    const day = !sk.night;
    const open = 1 - sk.dim * 2.2;
    const f = flash.current;
    if (st.weather === 'storm') {
      f.next -= dt;
      if (f.next <= 0) {
        f.level = 1;
        f.next = 6 + Math.random() * 10;
      }
    }
    f.level *= Math.pow(0.02, dt);
    lightning.level = f.level;
    if (hemi.current) {
      const target = (day ? 1.6 : 0.3) * Math.max(open, 0.45) + f.level * 0.8;
      hemi.current.intensity += (target - hemi.current.intensity) * k;
      hemi.current.color.lerp(tmp.set(sk.top), k);
    }
    if (sun.current) {
      // A clear day gives the full golden patch; cloud and rain soften it.
      const target = (day ? 3.4 : 0.35) * Math.max(open, 0.15) * (1 - sk.grey * 0.6) + f.level * 4;
      sun.current.intensity += (target - sun.current.intensity) * k;
      sun.current.color.lerp(tmp.set(day ? '#ffcf96' : '#8fa8d8'), k);
    }
    lamps.current.forEach((l) => {
      if (!l) return;
      const target = day ? 14 : 26;
      l.intensity += (target - l.intensity) * k;
    });
    if (fill.current) {
      const target = day ? 2.4 : 3.2;
      fill.current.intensity += (target - fill.current.intensity) * k;
    }
  });

  return (
    <group>
      <hemisphereLight ref={hemi} args={['#e8c79a', '#3b2a1e', 1.1]} />
      <directionalLight
        ref={sun}
        position={SUN}
        intensity={3}
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-camera-near={4}
        shadow-camera-far={34}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
        shadow-radius={4}
      />
      {/* Bounce from the warm walls, so the shaded side of the room still reads */}
      <pointLight ref={fill} position={[0, SHOP.height - 0.5, -4]} color="#ffd9b0" intensity={2} distance={10} decay={1.2} />
      {/* Low bounce off the floor, so the bottom shelves are not lost in black */}
      <hemisphereLight args={['#5a4030', '#c79a6a', 0.35]} />
      {PENDANTS.map(([x, z], i) => (
        <Pendant
          key={`${x},${z}`}
          x={x}
          z={z}
          lightRef={(l) => {
            lamps.current[i] = l;
          }}
        />
      ))}
      {/* Sun through the display window: shafts slanting in, dust turning in them */}
      <Shafts z={-0.1} top={2.5} run={-3.6} drop={2.0} spread={1.3} cx={1.1} />
      <Motes count={dust} area={MOTE_AREA} center={[0, 0, -SHOP.depth / 2]} />
    </group>
  );
}
