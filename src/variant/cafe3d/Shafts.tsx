'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { skyFor } from '@/scene-core/three/sky';
import { useScene } from '@/scene-core/scene/useScene';

// Light shafts from the window: crossed, additive, soft-edged planes. Strength
// follows the sky (bright and hazy on clear days and fog, faint at night).
function shaftStrength(night: boolean, weather: string) {
  if (night) return 0.025;
  switch (weather) {
    case 'clear': return 0.13;
    case 'fog': return 0.15;
    case 'cloudy': return 0.06;
    case 'snow': return 0.08;
    case 'rain': return 0.07;
    default: return 0.03;
  }
}

export default function Shafts({ z, top, run, drop, spread, cx = 0 }: { z: number; top: number; run: number; drop: number; spread: number; cx?: number }) {
  const { state } = useScene();
  const stateRef = useRef(state);
  stateRef.current = state;
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 256;
    const g = c.getContext('2d')!;
    const img = g.createImageData(64, 256);
    for (let y = 0; y < 256; y++) {
      const along = Math.sin((y / 255) * Math.PI) * (1 - y / 360); // fade at both ends, stronger near the window
      for (let x = 0; x < 64; x++) {
        const across = Math.pow(Math.sin((x / 63) * Math.PI), 1.6);
        const a = Math.max(0, along * across);
        const i = (y * 64 + x) * 4;
        img.data[i] = 255;
        img.data[i + 1] = 236;
        img.data[i + 2] = 200;
        img.data[i + 3] = Math.round(a * 255);
      }
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [tex],
  );
  useFrame((_, dt) => {
    const st = stateRef.current;
    const target = shaftStrength(skyFor(st).night, st.weather);
    mat.opacity += (target - mat.opacity) * (1 - Math.pow(0.01, dt));
  });
  const len = Math.hypot(run, drop);
  const phi = Math.atan2(run / len, -drop / len);
  const xs = [-1, -0.5, 0, 0.5, 1].map((f) => cx + f * spread);
  return (
    <group>
      {xs.map((x, i) => (
        <group key={x} position={[x, top - drop / 2, z + run / 2]} rotation={[phi, (i - 2) * 0.05, 0]}>
          {[0, Math.PI / 2].map((r) => (
            <mesh key={r} rotation={[0, r, 0]} renderOrder={5}>
              <planeGeometry args={[0.85, len]} />
              <primitive object={mat} attach="material" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
