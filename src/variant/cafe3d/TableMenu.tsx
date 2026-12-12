'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { vocab } from '@/variant/vocab';
import { MENU_REST } from './room-data';


function coverTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 352;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 256, 352);
  grad.addColorStop(0, '#7a2f24');
  grad.addColorStop(1, '#54201a');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 352);
  g.strokeStyle = 'rgba(246,234,210,0.55)';
  g.lineWidth = 3;
  g.strokeRect(14, 14, 228, 324);
  g.fillStyle = '#f6ead2';
  g.textAlign = 'center';
  g.font = '600 15px Georgia, serif';
  g.fillText(vocab.place.toUpperCase(), 128, 140);
  g.font = '56px Georgia, serif';
  g.fillText('Menu', 128, 200);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const W = 0.24;
const H = 0.33;
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/**
 * The folded menu on your table. Tap it (or the "Pick up the menu" button) and
 * it lifts off the table into your hands; the readable book takes over from
 * there. Putting the book down lays it back on the table.
 */
export default function TableMenu({ held, active, onPick }: { held: boolean; active: boolean; onPick: () => void }) {
  const { camera, gl } = useThree();
  const group = useRef<THREE.Group>(null);
  const glow = useRef<THREE.MeshStandardMaterial>(null);
  const [hover, setHover] = useState(false);
  const map = useMemo(coverTexture, []);
  const p = useRef(0);

  const rest = useMemo(() => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.35, 'XYZ'));
    return { pos: new THREE.Vector3(...MENU_REST), q };
  }, []);
  const tmp = useMemo(() => ({ pos: new THREE.Vector3(), fwd: new THREE.Vector3(), down: new THREE.Vector3(), q: new THREE.Quaternion() }), []);

  useEffect(() => {
    gl.domElement.style.cursor = hover && active && !held ? 'pointer' : '';
    return () => {
      gl.domElement.style.cursor = '';
    };
  }, [hover, active, held, gl]);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const target = held ? 1 : 0;
    const speed = held ? 1.6 : 2.2; // seconds⁻¹: lift ≈0.6 s, set down ≈0.45 s
    p.current += Math.sign(target - p.current) * Math.min(Math.abs(target - p.current), dt * speed);
    const e = ease(p.current);

    // In the hands: just below eye level, tipped up toward you.
    camera.getWorldDirection(tmp.fwd);
    tmp.down.set(0, -1, 0);
    tmp.pos.copy(camera.position).addScaledVector(tmp.fwd, 0.42).addScaledVector(tmp.down, 0.07);
    tmp.q.copy(camera.quaternion);
    g.position.lerpVectors(rest.pos, tmp.pos, e);
    // An arc, not a straight line: up off the table first.
    g.position.y += Math.sin(e * Math.PI) * 0.12;
    g.quaternion.slerpQuaternions(rest.q, tmp.q, e);
    // Once it is in your hands the readable book has taken over: the board
    // itself would only show as a dark edge below it.
    g.visible = !(held && p.current > 0.9);

    // A slow glow while it waits on the table, brighter on hover.
    if (glow.current) {
      const pulse = active && !held ? 0.1 + 0.08 * Math.sin(state.clock.elapsedTime * 2.2) : 0;
      glow.current.emissiveIntensity = hover && active && !held ? 0.45 : pulse;
    }
  });

  return (
    <group
      ref={group}
      onClick={(e) => {
        if (!active || held) return;
        e.stopPropagation();
        onPick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(true);
      }}
      onPointerOut={() => setHover(false)}
    >
      {/* Cover board */}
      <RoundedBox args={[W, H, 0.012]} radius={0.005} smoothness={2}>
        <meshStandardMaterial color="#5e231b" roughness={0.6} />
      </RoundedBox>
      <mesh position={[0, 0, 0.0065]}>
        <planeGeometry args={[W - 0.006, H - 0.006]} />
        <meshStandardMaterial ref={glow} map={map} roughness={0.55} emissive="#ffcf8a" emissiveMap={map} emissiveIntensity={0} />
      </mesh>
      {/* Page edges */}
      <mesh position={[0.002, 0, -0.002]}>
        <boxGeometry args={[W - 0.01, H - 0.01, 0.008]} />
        <meshStandardMaterial color="#efe1c2" roughness={0.9} />
      </mesh>
    </group>
  );
}
