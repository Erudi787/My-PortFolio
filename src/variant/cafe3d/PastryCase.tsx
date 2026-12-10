'use client';

import * as THREE from 'three';
import Prop, { MODELS } from './Prop';

// A glass pastry case on the counter: wood base, two tiers, a warm strip light,
// cakes below and bread above. Local frame: faces -x, base at y = 0.
export default function PastryCase({ position, length = 1.0, depth = 0.55, height = 0.46 }: { position: [number, number, number]; length?: number; depth?: number; height?: number }) {
  const glass = (
    <meshStandardMaterial color="#e9f2f5" transparent opacity={0.14} roughness={0.04} metalness={0.1} side={THREE.DoubleSide} depthWrite={false} />
  );
  return (
    <group position={position}>
      {/* Base and back */}
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
        <boxGeometry args={[depth, 0.06, length]} />
        <meshStandardMaterial color="#4a2e1c" roughness={0.5} />
      </mesh>
      <mesh position={[depth / 2 - 0.01, height / 2 + 0.03, 0]}>
        <boxGeometry args={[0.02, height, length]} />
        <meshStandardMaterial color="#3b2415" roughness={0.6} />
      </mesh>
      {/* Middle tier */}
      <mesh position={[0.02, 0.27, 0]}>
        <boxGeometry args={[depth - 0.06, 0.01, length - 0.04]} />
        <meshStandardMaterial color="#e9f2f5" transparent opacity={0.3} roughness={0.05} />
      </mesh>
      {/* Glass: front, top, ends */}
      <mesh position={[-depth / 2 + 0.04, height / 2 + 0.05, 0]} rotation={[0, Math.PI / 2, 0.0]} renderOrder={4}>
        <planeGeometry args={[length, height]} />
        {glass}
      </mesh>
      <mesh position={[0, height + 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
        <planeGeometry args={[depth, length]} />
        {glass}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, height / 2 + 0.05, (s * length) / 2]} renderOrder={4}>
          <planeGeometry args={[depth, height]} />
          {glass}
        </mesh>
      ))}
      {/* Warm strip light under the top */}
      <mesh position={[0.05, height + 0.04, 0]}>
        <boxGeometry args={[0.02, 0.01, length - 0.1]} />
        <meshBasicMaterial color="#ffe2a8" toneMapped={false} />
      </mesh>

      {/* Lower tier: two cakes. Upper tier: croissants and rolls. */}
      <Prop url={MODELS.carrotCake} height={0.13} position={[0, 0.06, -length * 0.24]} shadows={false} />
      <Prop url={MODELS.chocoCake} height={0.15} position={[0, 0.06, length * 0.24]} shadows={false} />
      {[-0.3, -0.12].map((z, i) => (
        <Prop key={z} url={MODELS.croissant} height={0.05} position={[-0.03 + i * 0.06, 0.275, z * length]} rotation={[0, i * 1.2, 0]} shadows={false} />
      ))}
      <Prop url={MODELS.buns} height={0.07} position={[0, 0.275, length * 0.22]} shadows={false} />
    </group>
  );
}
