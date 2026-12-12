'use client';

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

// Placeholder people: soft, simple figures that read as "someone is here" in
// the warm light without pretending to be detailed humans. They breathe and
// shift a little. Painted cut-outs can replace them later (see
// docs/assets/PROMPTS.md) without touching placement.
function useMats(shirt: string) {
  return useMemo(
    () => ({
      skin: new THREE.MeshStandardMaterial({ color: '#8a5a3c', roughness: 0.7 }),
      hair: new THREE.MeshStandardMaterial({ color: '#1d1510', roughness: 0.8 }),
      shirt: new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.85 }),
      dark: new THREE.MeshStandardMaterial({ color: '#2a2420', roughness: 0.85 }),
    }),
    [shirt],
  );
}

/**
 * The barista's working shoulder (world), kept up to date each frame, and
 * whether a reaching arm (pouring your order on the pass) has taken over from
 * the animated one this frame. See Orders' ReachingArm.
 */
export const baristaReach = { shoulder: new THREE.Vector3(), busy: false };

/**
 * A waist apron: cloth wrapped round the front of a torso (a capsule of
 * `radius`, facing +z), tied at `top` and hanging to mid-thigh.
 */
export function Apron({ top, radius, color, rotation = 0 }: { top: number; radius: number; color: string; rotation?: number }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide }), [color]);
  const H = 0.48;
  return (
    <group rotation={[0, rotation, 0]}>
      <mesh position={[0, top - H / 2, 0]} material={mat}>
        <cylinderGeometry args={[radius + 0.014, radius + 0.03, H, 20, 1, true, -1.15, 2.3]} />
      </mesh>
      <mesh position={[0, top, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat}>
        <torusGeometry args={[radius + 0.008, 0.012, 6, 28]} />
      </mesh>
    </group>
  );
}

/** Standing behind the counter, facing -x, working at the machine. */
export function Barista({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  const m = useMats('#e9e1d2');
  const body = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (body.current) body.current.rotation.y = Math.sin(t * 0.35) * 0.25;
    if (arm.current) {
      arm.current.rotation.z = -0.9 + Math.sin(t * 1.4) * 0.15;
      arm.current.getWorldPosition(baristaReach.shoulder);
      arm.current.visible = !baristaReach.busy;
    }
  });
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <group ref={body}>
        {/* legs hidden by the counter; torso, apron, head */}
        <mesh position={[0, 1.2, 0]} material={m.shirt} castShadow>
          <capsuleGeometry args={[0.17, 0.45, 6, 14]} />
        </mesh>
        <Apron top={1.18} radius={0.17} color="#5a3a22" rotation={-Math.PI / 2} />
        <mesh position={[0, 1.66, 0]} material={m.skin} castShadow>
          <sphereGeometry args={[0.11, 20, 16]} />
        </mesh>
        <mesh position={[0.02, 1.72, 0]} material={m.hair}>
          <sphereGeometry args={[0.115, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <group ref={arm} position={[-0.05, 1.42, 0.2]}>
          <mesh position={[0, -0.2, 0]} material={m.shirt}>
            <capsuleGeometry args={[0.05, 0.32, 4, 10]} />
          </mesh>
        </group>
        <mesh position={[-0.05, 1.22, -0.21]} rotation={[0, 0, -0.2]} material={m.shirt}>
          <capsuleGeometry args={[0.05, 0.32, 4, 10]} />
        </mesh>
      </group>
    </group>
  );
}

/** Seated, reading, cup nearby. Faces +x in local space. */
export function Reader({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  const m = useMats('#5e7a6b');
  const head = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (head.current) head.current.position.y = 1.2 + Math.sin(t * 0.9) * 0.005;
  });
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {/* torso leaning in, head bowed toward the book */}
      <mesh position={[0.04, 0.88, 0]} rotation={[0, 0, -0.18]} material={m.shirt} castShadow>
        <capsuleGeometry args={[0.16, 0.36, 6, 14]} />
      </mesh>
      <mesh ref={head} position={[0.14, 1.2, 0]} material={m.skin} castShadow>
        <sphereGeometry args={[0.1, 20, 16]} />
      </mesh>
      <mesh position={[0.12, 1.25, 0]} material={m.hair}>
        <sphereGeometry args={[0.105, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {/* thighs on the seat, forearms to the book */}
      {[-0.1, 0.1].map((z) => (
        <mesh key={z} position={[0.2, 0.52, z]} rotation={[0, 0, Math.PI / 2]} material={m.dark}>
          <capsuleGeometry args={[0.065, 0.3, 4, 10]} />
        </mesh>
      ))}
      {[-0.15, 0.15].map((z) => (
        <mesh key={z} position={[0.32, 0.86, z * 0.8]} rotation={[0, 0, Math.PI / 2 - 0.3]} material={m.shirt}>
          <capsuleGeometry args={[0.045, 0.26, 4, 10]} />
        </mesh>
      ))}
      <mesh position={[0.48, 0.83, 0]} rotation={[0, 0, -0.5]} castShadow>
        <boxGeometry args={[0.02, 0.2, 0.28]} />
        <meshStandardMaterial color="#efe4cc" roughness={0.9} />
      </mesh>
    </group>
  );
}
