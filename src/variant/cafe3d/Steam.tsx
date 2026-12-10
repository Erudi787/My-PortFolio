'use client';

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

// Soft rising steam: a handful of point sprites that drift up, swell and fade.
// `burst` mode puffs for a few seconds on a long cycle (the steam wand); the
// default is a gentle continuous wisp (a fresh cup).
interface SteamProps {
  position: [number, number, number];
  count?: number;
  height?: number;
  size?: number;
  /** `kick`: bump its value to start a burst now (the barista pulling your order). */
  burst?: { every: number; length: number; onStart?: () => void; kick?: React.RefObject<number> };
}

const vert = `
attribute float aSize;
attribute float aAlpha;
varying float vA;
void main() {
  vA = aAlpha;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * (320.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const frag = `
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d) * vA;
  gl_FragColor = vec4(vec3(0.97, 0.96, 0.94), a);
}`;

export default function Steam({ position, count = 22, height = 0.45, size = 0.12, burst }: SteamProps) {
  const ref = useRef<THREE.Points>(null);
  const clock = useRef<{ t: number; cycle: number; started: boolean; kick?: number }>({ t: 0, cycle: 0, started: false });
  const data = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const aSize = new Float32Array(count);
    const aAlpha = new Float32Array(count);
    const life = new Float32Array(count).map(() => Math.random());
    const seed = new Float32Array(count).map(() => Math.random() * 10);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(aAlpha, 1));
    return { g, life, seed };
  }, [count]);
  const mat = useMemo(
    () => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false }),
    [],
  );

  useFrame((state, dt) => {
    const c = clock.current;
    c.t += dt;
    let on = 1;
    if (burst) {
      c.cycle += dt;
      if (burst.kick) {
        c.kick ??= burst.kick.current;
        if (burst.kick.current !== c.kick) {
          c.kick = burst.kick.current;
          c.cycle = 0;
          c.started = false;
        }
      }
      if (c.cycle > burst.every) {
        c.cycle = 0;
        c.started = false;
      }
      on = c.cycle < burst.length ? 1 : 0;
      if (on && !c.started) {
        c.started = true;
        burst.onStart?.();
      }
    }
    const pos = data.g.attributes.position as THREE.BufferAttribute;
    const sz = data.g.attributes.aSize as THREE.BufferAttribute;
    const al = data.g.attributes.aAlpha as THREE.BufferAttribute;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      let l = data.life[i] + dt * (burst ? 0.9 : 0.35);
      if (l > 1) l = on ? l - 1 : 1; // only respawn while emitting
      data.life[i] = l;
      const s = data.seed[i];
      const y = l * height;
      const sway = Math.sin(t * 1.3 + s) * 0.03 * l + Math.sin(t * 0.7 + s * 2) * 0.02 * l;
      pos.setXYZ(i, sway, y, Math.cos(t * 1.1 + s) * 0.025 * l);
      sz.setX(i, size * (0.4 + l * 1.6));
      al.setX(i, l >= 1 ? 0 : Math.sin(l * Math.PI) * (burst ? 0.18 : 0.09));
    }
    pos.needsUpdate = true;
    sz.needsUpdate = true;
    al.needsUpdate = true;
  });

  return <points ref={ref} geometry={data.g} material={mat} position={position} frustumCulled={false} renderOrder={6} />;
}
