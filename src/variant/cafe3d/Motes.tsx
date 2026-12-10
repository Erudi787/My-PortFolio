'use client';

import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mulberry32 } from './room-data';

// Dust in the lamplight: tiny warm specks drifting slowly through the room.
// Our own points instead of drei <Sparkles>: its alpha goes negative at the
// edges of each sprite, which the post-processing buffers keep, so every
// speck showed a dark square around it. Here the alpha is clamped.

const vert = `
uniform float uTime;
uniform float uScale;
attribute float aSeed;
varying float vA;
void main() {
  vec3 p = position;
  // Slow wander, and a gentle sink that wraps back to the top.
  p.x += sin(uTime * 0.13 + aSeed * 6.0) * 0.25;
  p.z += cos(uTime * 0.11 + aSeed * 4.0) * 0.25;
  p.y = mod(p.y - uTime * 0.03 * (0.5 + aSeed), 2.6) + 0.3;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uScale * (0.6 + aSeed) / -mv.z;
  gl_Position = projectionMatrix * mv;
  // Fade at the ends of the wrap so specks never pop in or out.
  float edge = smoothstep(0.3, 0.6, p.y) * (1.0 - smoothstep(2.5, 2.9, p.y));
  vA = edge * (0.35 + 0.65 * fract(aSeed * 7.31));
}`;

const frag = `
uniform vec3 uColor;
uniform float uOpacity;
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = clamp(1.0 - d * 2.0, 0.0, 1.0);
  a = a * a * uOpacity * vA;
  if (a <= 0.002) discard;
  gl_FragColor = vec4(uColor, a);
}`;

export default function Motes({ count, area, center }: { count: number; area: [number, number, number]; center: [number, number, number] }) {
  const { geo, mat } = useMemo(() => {
    const r = mulberry32(21);
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (r() - 0.5) * area[0];
      pos[i * 3 + 1] = r() * area[1];
      pos[i * 3 + 2] = (r() - 0.5) * area[2];
      seed[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uScale: { value: 26 },
        uColor: { value: new THREE.Color('#ffd9a0') },
        uOpacity: { value: 0.55 },
      },
    });
    return { geo: g, mat: m };
  }, [count, area]);
  useFrame(({ clock }) => {
    mat.uniforms.uTime.value = clock.elapsedTime;
  });
  return <points geometry={geo} material={mat} position={[center[0], 0, center[2]]} frustumCulled={false} />;
}
