'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useScene } from '@/scene-core/scene/useScene';
import { TV } from './store-data';
import { paint, TCyl } from './paint';

// Small things in view of the couch that follow the scene: on the low table,
// something for the season (a jar of blossom, an iced tea, a pumpkin, a mug
// of cocoa steaming), and on a wet day an umbrella left leaning on the TV
// stand, dripping into a puddle.

/** The low table's top, in the TV corner (see Shop's TvCorner). */
const TABLE: [number, number, number] = [TV[0] + 0.38, 0.425, -6.52];

function Blossom() {
  return (
    <group>
      <TCyl p={[0, 0.06, 0]} args={[0.035, 0.03, 0.12, 14]} mat={paint('#cfe0dc', null, { rough: 0.15, metal: 0.1 })} />
      {[
        [0.03, 0.2, 0.0, '#f6bfd0'],
        [-0.035, 0.18, 0.02, '#f3a6bd'],
        [0.0, 0.23, -0.03, '#fff3d6'],
        [-0.01, 0.16, 0.04, '#f6bfd0'],
      ].map(([x, y, z, c], i) => (
        <group key={i}>
          <TCyl p={[(x as number) / 2, (y as number) / 2 + 0.04, (z as number) / 2]} r={[(z as number) * 4, 0, -(x as number) * 4]} args={[0.003, 0.003, (y as number) - 0.04, 4]} c="#6f8f5a" />
          <mesh position={[x as number, y as number, z as number]} material={paint(c as string, null, { rough: 0.8 })}>
            <icosahedronGeometry args={[0.022, 1]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function IcedTea() {
  return (
    <group>
      <TCyl p={[0, 0.07, 0]} args={[0.032, 0.028, 0.14, 16]} mat={paint('#c07a35', null, { rough: 0.1 })} />
      <TCyl p={[0, 0.145, 0]} args={[0.033, 0.033, 0.01, 16]} c="#e8d9b4" />
      <TCyl p={[0.012, 0.17, 0]} r={[0, 0, -0.25]} args={[0.004, 0.004, 0.14, 6]} c="#d0503e" />
      <mesh position={[-0.012, 0.15, 0.018]} rotation={[Math.PI / 2, 0, 0]} material={paint('#e9d46a')}>
        <cylinderGeometry args={[0.018, 0.018, 0.004, 12]} />
      </mesh>
    </group>
  );
}

function Pumpkin() {
  return (
    <group>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.028, 0.045, Math.sin(a) * 0.028]} scale={[0.7, 0.85, 1]} rotation={[0, -a, 0]} material={paint('#c8642c', null, { rough: 0.6 })}>
            <sphereGeometry args={[0.045, 12, 10]} />
          </mesh>
        );
      })}
      <TCyl p={[0.004, 0.095, 0]} r={[0, 0, -0.3]} args={[0.007, 0.01, 0.035, 6]} c="#5a4a2a" />
    </group>
  );
}

/** A mug of cocoa, steam curling off it. */
function Mug() {
  const steam = useRef<THREE.Points>(null);
  const { g, n, tex } = useMemo(() => {
    const n = 26;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const x = c.getContext('2d')!;
    const grad = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,255,255,0.4)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.15)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = grad;
    x.fillRect(0, 0, 32, 32);
    return { g, n, tex: new THREE.CanvasTexture(c) };
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) {
      // Two wisps curling up and spreading as they rise.
      const k = (t * 0.22 + i / n) % 1;
      const side = i % 2 ? 1 : -1;
      p.setXYZ(i, Math.sin(k * 5 + side) * 0.018 * (1 + k * 2.5), 0.095 + k * 0.24, Math.cos(k * 4 + side) * 0.012 * (1 + k));
    }
    p.needsUpdate = true;
  });
  return (
    <group>
      <TCyl p={[0, 0.045, 0]} args={[0.035, 0.032, 0.09, 18]} c="#a9c2b0" />
      <TCyl p={[0, 0.086, 0]} args={[0.031, 0.031, 0.004, 18]} c="#5a3424" />
      <mesh position={[0.042, 0.047, 0]} material={paint('#a9c2b0')}>
        <torusGeometry args={[0.02, 0.006, 6, 12, Math.PI]} />
      </mesh>
      <points ref={steam} geometry={g} frustumCulled={false}>
        <pointsMaterial map={tex} size={0.1} sizeAttenuation transparent opacity={0.22} depthWrite={false} />
      </points>
    </group>
  );
}

/** A wet umbrella against the TV stand, a drip falling from its tip into a puddle. */
function Umbrella() {
  const drop = useRef<THREE.Mesh>(null);
  const tip: [number, number, number] = [0.06, 0.02, 0];
  useFrame(({ clock }) => {
    if (!drop.current) return;
    const k = (clock.elapsedTime * 0.8) % 1;
    // Hang a moment, then fall.
    const y = k < 0.6 ? tip[1] + 0.012 : tip[1] + 0.012 - (k - 0.6) * (k - 0.6) * 1.2;
    drop.current.position.y = Math.max(y, 0.006);
    drop.current.visible = y > 0.006;
  });
  const lean = 0.32;
  return (
    <group position={[TV[0] + 0.78, 0, TV[2] + 0.1]} rotation={[0, -0.5, 0]}>
      <group rotation={[0, 0, lean]} position={[0.06, 0, 0]}>
        {/* furled canopy, shaft, ferrule and crook */}
        <mesh position={[0, 0.42, 0]} rotation={[Math.PI, 0, 0]} material={paint('#7a2f2a', null, { rough: 0.35 })}>
          <coneGeometry args={[0.045, 0.62, 10, 1, true]} />
        </mesh>
        <TCyl p={[0, 0.8, 0]} args={[0.007, 0.007, 0.3, 6]} c="#2e2a27" />
        <TCyl p={[0, 0.07, 0]} args={[0.004, 0.002, 0.14, 6]} c="#b8b2a6" />
        <mesh position={[0.035, 0.95, 0]} material={paint('#6b4a2e', null, { rough: 0.5 })}>
          <torusGeometry args={[0.035, 0.011, 6, 14, Math.PI]} />
        </mesh>
      </group>
      {/* the puddle, glossy, and the drip */}
      <mesh position={[0.04, 0.007, 0.02]} rotation={[-Math.PI / 2, 0, 0.4]} scale={[1, 0.65, 1]} material={paint('#5f5650', null, { rough: 0.04, metal: 0.35 })}>
        <circleGeometry args={[0.13, 20]} />
      </mesh>
      <mesh ref={drop} position={[tip[0], tip[1], tip[2]]} material={paint('#cfe0e8', null, { rough: 0.05 })}>
        <sphereGeometry args={[0.006, 6, 6]} />
      </mesh>
    </group>
  );
}

export default function Seasonal() {
  const { state } = useScene();
  const wet = state.weather === 'rain' || state.weather === 'storm';
  const Thing = { spring: Blossom, summer: IcedTea, autumn: Pumpkin, winter: Mug }[state.season];
  return (
    <group>
      <group position={TABLE} rotation={[0, 0.3, 0]}>
        <Thing />
      </group>
      {wet && <Umbrella />}
    </group>
  );
}
