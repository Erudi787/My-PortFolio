'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { JUKEBOX } from './room-data';

// The jukebox on the left wall of the 3D room. The music itself comes from
// JukeboxPlayer, which the 2D cafe uses as well.

/* ------------------------------------------------------------------ model */

/**
 * Arched cabinet, neon tubes, a record turning behind the glass while it plays.
 * No light of its own (an extra light costs every lit surface in the room);
 * the tubes glow through bloom.
 */
export function JukeboxModel({ playing }: { playing: boolean }) {
  const disc = useRef<THREE.Mesh>(null);
  const tubes = useRef<THREE.MeshStandardMaterial[]>([]);
  const spin = useRef(0);
  const grille = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 96;
    const g = c.getContext('2d')!;
    g.fillStyle = '#2a120c';
    g.fillRect(0, 0, 128, 96);
    g.strokeStyle = '#c9a25a';
    g.lineWidth = 3;
    for (let x = 10; x < 128; x += 12) {
      g.beginPath();
      g.moveTo(x, 6);
      g.lineTo(x, 90);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  useFrame(({ clock }, dt) => {
    // Spin up and run down like a turntable.
    spin.current += ((playing ? 1 : 0) - spin.current) * Math.min(dt * 1.5, 1);
    if (disc.current) disc.current.rotation.z -= dt * 3.5 * spin.current;
    const t = clock.elapsedTime;
    const pulse = playing ? 0.75 + 0.25 * Math.sin(t * 2.2) : 0.45;
    tubes.current.forEach((m, i) => {
      if (!m) return;
      // The tubes drift through warm colours while music plays.
      const hue = playing ? (0.02 + 0.06 * Math.sin(t * 0.4 + i * 1.3) + 1) % 1 : 0.07;
      m.emissive.setHSL(hue, 0.95, 0.55);
      m.emissiveIntensity = 2.2 * pulse;
    });
  });

  const tube = (i: number) => (m: THREE.MeshStandardMaterial | null) => {
    if (m) tubes.current[i] = m;
  };

  return (
    <group position={[JUKEBOX.x, 0, JUKEBOX.z]} rotation={[0, Math.PI / 2, 0]}>
      {/* Body and arched top */}
      <RoundedBox args={[0.74, 1.05, 0.5]} radius={0.04} smoothness={3} position={[0, 0.525, 0]} receiveShadow>
        <meshStandardMaterial color="#5b2a17" roughness={0.45} />
      </RoundedBox>
      <mesh position={[0, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.37, 0.37, 0.5, 32, 1, false, -Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color="#6b3420" roughness={0.45} />
      </mesh>
      {/* Neon tubes up the sides and over the arch */}
      {[-0.33, 0.33].map((x, i) => (
        <mesh key={x} position={[x, 0.6, 0.255]}>
          <capsuleGeometry args={[0.022, 0.86, 4, 10]} />
          <meshStandardMaterial ref={tube(i)} color="#2a0a04" emissive="#ff8a3d" emissiveIntensity={1.5} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 1.05, 0.255]}>
        <torusGeometry args={[0.33, 0.022, 10, 40, Math.PI]} />
        <meshStandardMaterial ref={tube(2)} color="#2a0a04" emissive="#ff8a3d" emissiveIntensity={1.5} toneMapped={false} />
      </mesh>
      {/* Window with the record turning behind it */}
      <mesh position={[0, 1.02, 0.252]}>
        <circleGeometry args={[0.27, 40, 0, Math.PI]} />
        <meshStandardMaterial color="#120806" roughness={0.2} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.82, 0.252]}>
        <planeGeometry args={[0.54, 0.4]} />
        <meshStandardMaterial color="#120806" roughness={0.2} metalness={0.3} />
      </mesh>
      <mesh ref={disc} position={[0, 0.92, 0.258]}>
        <circleGeometry args={[0.17, 40]} />
        <meshStandardMaterial color="#0b0b0b" roughness={0.55} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.92, 0.26]}>
        <circleGeometry args={[0.055, 24]} />
        <meshStandardMaterial color="#d9452e" roughness={0.6} />
      </mesh>
      {/* Selector strip and the speaker grille */}
      <mesh position={[0, 0.6, 0.252]}>
        <planeGeometry args={[0.54, 0.06]} />
        <meshStandardMaterial color="#f3e3bf" emissive="#f3d9a0" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0, 0.33, 0.252]}>
        <planeGeometry args={[0.54, 0.38]} />
        <meshStandardMaterial map={grille} roughness={0.6} metalness={0.2} />
      </mesh>
    </group>
  );
}
