'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import Steam from './Steam';

// A reflection map made once from three's built-in studio room, applied only to
// the chrome and glazed pieces so the rest of the cafe keeps its lighting.
const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
export function useStudioEnv() {
  const gl = useThree((st) => st.gl);
  return useMemo(() => {
    const hit = envCache.get(gl);
    if (hit) return hit;
    const pmrem = new THREE.PMREMGenerator(gl);
    const tex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    envCache.set(gl, tex);
    return tex;
  }, [gl]);
}

const cupProfile = (() => {
  const pts: THREE.Vector2[] = [];
  pts.push(new THREE.Vector2(0, 0));
  pts.push(new THREE.Vector2(0.026, 0));
  pts.push(new THREE.Vector2(0.03, 0.006));
  pts.push(new THREE.Vector2(0.038, 0.03));
  pts.push(new THREE.Vector2(0.044, 0.06));
  pts.push(new THREE.Vector2(0.046, 0.07));
  pts.push(new THREE.Vector2(0.042, 0.07));
  pts.push(new THREE.Vector2(0.04, 0.06));
  pts.push(new THREE.Vector2(0.034, 0.03));
  pts.push(new THREE.Vector2(0.0, 0.012));
  return pts;
})();
const saucerProfile = [
  new THREE.Vector2(0, 0),
  new THREE.Vector2(0.05, 0),
  new THREE.Vector2(0.07, 0.008),
  new THREE.Vector2(0.075, 0.014),
  new THREE.Vector2(0.07, 0.012),
  new THREE.Vector2(0.03, 0.006),
  new THREE.Vector2(0, 0.006),
];

/** A glazed cup on its saucer, optionally steaming. */
export function Cup({
  position,
  rotation = 0,
  steam = false,
  scale = 1,
  liquid = true,
}: {
  position: [number, number, number];
  rotation?: number;
  steam?: boolean;
  scale?: number;
  /** false: an empty cup (the order animation pours its own coffee). */
  liquid?: boolean;
}) {
  const env = useStudioEnv();
  const cupGeo = useMemo(() => new THREE.LatheGeometry(cupProfile, 28), []);
  const saucerGeo = useMemo(() => new THREE.LatheGeometry(saucerProfile, 32), []);
  const glaze = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f6f1e8', roughness: 0.18, envMap: env, envMapIntensity: 0.6, side: THREE.DoubleSide }), [env]);
  return (
    <group position={position} rotation={[0, rotation, 0]} scale={scale}>
      <mesh geometry={saucerGeo} material={glaze} castShadow receiveShadow />
      <mesh geometry={cupGeo} material={glaze} position={[0, 0.008, 0]} castShadow />
      {/* coffee surface */}
      {liquid && <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.04, 24]} />
        <meshStandardMaterial color="#3a2214" roughness={0.3} />
      </mesh>}
      {/* handle: the half ring opens toward the cup, its ends against the wall */}
      <mesh position={[0.041, 0.045, 0]} rotation={[0, 0, -Math.PI / 2]} material={glaze}>
        <torusGeometry args={[0.016, 0.005, 8, 16, Math.PI]} />
      </mesh>
      {steam && <Steam position={[0, 0.08, 0]} count={36} height={0.3} size={0.11} />}
    </group>
  );
}

/**
 * Two-group espresso machine with a grinder beside it. Local frame: the machine
 * faces -x (toward the room) and sits with its base at y = 0.
 */
export function EspressoBar({ position, onSteam, kick }: { position: [number, number, number]; onSteam?: () => void; kick?: React.RefObject<number> }) {
  const env = useStudioEnv();
  const chrome = useMemo(() => new THREE.MeshStandardMaterial({ color: '#dfe3e6', metalness: 1, roughness: 0.16, envMap: env, envMapIntensity: 1.1 }), [env]);
  const enamel = useMemo(() => new THREE.MeshStandardMaterial({ color: '#7a2f24', metalness: 0.2, roughness: 0.35, envMap: env, envMapIntensity: 0.5 }), [env]);
  const black = useMemo(() => new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.45, envMap: env, envMapIntensity: 0.3 }), [env]);
  return (
    <group position={position}>
      {/* Machine body */}
      <RoundedBox args={[0.46, 0.36, 0.72]} radius={0.03} smoothness={3} position={[0, 0.26, 0]} material={chrome} castShadow />
      <RoundedBox args={[0.02, 0.2, 0.6]} radius={0.008} smoothness={2} position={[-0.234, 0.3, 0]} material={enamel} />
      {/* Cup warmer rail with cups on top */}
      <mesh position={[0, 0.445, 0]} material={chrome}>
        <boxGeometry args={[0.44, 0.012, 0.7]} />
      </mesh>
      {[-0.22, -0.08, 0.06, 0.2].map((z, i) => (
        <Cup key={z} position={[0.04 * (i % 2), 0.452, z]} scale={0.9} />
      ))}
      {/* Group heads and portafilters */}
      {[-0.16, 0.16].map((z) => (
        <group key={z} position={[-0.26, 0.14, z]}>
          <mesh material={chrome}>
            <cylinderGeometry args={[0.04, 0.045, 0.06, 20]} />
          </mesh>
          <mesh position={[-0.11, -0.03, 0]} rotation={[0, 0, Math.PI / 2 - 0.2]} material={black}>
            <cylinderGeometry args={[0.012, 0.015, 0.16, 10]} />
          </mesh>
        </group>
      ))}
      {/* Pressure gauge */}
      <mesh position={[-0.236, 0.4, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <circleGeometry args={[0.035, 24]} />
        <meshStandardMaterial color="#f4efe4" roughness={0.3} />
      </mesh>
      {/* Drip tray */}
      <mesh position={[-0.3, 0.03, 0]} material={chrome}>
        <boxGeometry args={[0.16, 0.035, 0.62]} />
      </mesh>
      {/* Steam wand and its steam */}
      <mesh position={[-0.27, 0.16, 0.33]} rotation={[0, 0, 0.25]} material={chrome}>
        <cylinderGeometry args={[0.007, 0.007, 0.24, 8]} />
      </mesh>
      <Steam position={[-0.3, 0.06, 0.33]} count={48} height={0.55} size={0.18} burst={{ every: 9, length: 2.6, onStart: onSteam, kick }} />

      {/* Grinder */}
      <group position={[0.02, 0, -0.56]}>
        <RoundedBox args={[0.22, 0.08, 0.2]} radius={0.02} smoothness={2} position={[0, 0.04, 0]} material={black} castShadow />
        <mesh position={[0, 0.22, 0]} material={black} castShadow>
          <cylinderGeometry args={[0.07, 0.08, 0.28, 20]} />
        </mesh>
        <mesh position={[0, 0.43, 0]}>
          <cylinderGeometry args={[0.09, 0.05, 0.16, 20, 1, true]} />
          <meshStandardMaterial color="#6a4126" transparent opacity={0.6} roughness={0.1} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.39, 0]}>
          <cylinderGeometry args={[0.06, 0.045, 0.06, 16]} />
          <meshStandardMaterial color="#2e1a0f" roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}
