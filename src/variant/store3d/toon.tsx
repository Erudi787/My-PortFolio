'use client';

import { Outlines } from '@react-three/drei';
import * as THREE from 'three';

// The store's look: flat, cel-shaded colour in a few bands (a toon ramp) with
// dark ink outlines on the things that matter, instead of the cafe's
// realistic materials. Neon and screens glow through bloom.

/** Light ramp: shadow, mid, lit. Nearest filtering keeps the bands crisp. */
let ramp: THREE.DataTexture | null = null;
export function toonRamp(): THREE.DataTexture {
  if (ramp) return ramp;
  ramp = new THREE.DataTexture(new Uint8Array([95, 175, 255]), 3, 1, THREE.RedFormat);
  ramp.minFilter = THREE.NearestFilter;
  ramp.magFilter = THREE.NearestFilter;
  ramp.generateMipmaps = false;
  ramp.needsUpdate = true;
  return ramp;
}

const cache = new Map<string, THREE.MeshToonMaterial>();
/** A shared toon material per colour (and texture), so the same paint is one material. */
export function toon(color: string, map?: THREE.Texture | null, emissive?: string, glow = 0): THREE.MeshToonMaterial {
  const key = `${color}|${map?.uuid ?? ''}|${emissive ?? ''}|${glow}`;
  let m = cache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, gradientMap: toonRamp(), map: map ?? null });
    if (emissive) {
      m.emissive.set(emissive);
      m.emissiveIntensity = glow;
    }
    cache.set(key, m);
  }
  return m;
}

/** Self-lit colour for neon tubes, screens and lit windows (bloom picks it up). */
const glowCache = new Map<string, THREE.MeshBasicMaterial>();
export function glow(color: string, strength = 1, map?: THREE.Texture | null): THREE.MeshBasicMaterial {
  const key = `${color}|${strength}|${map?.uuid ?? ''}`;
  let m = glowCache.get(key);
  if (!m) {
    const c = new THREE.Color(color).multiplyScalar(strength);
    m = new THREE.MeshBasicMaterial({ color: c, map: map ?? null, toneMapped: false });
    glowCache.set(key, m);
  }
  return m;
}

export const INK = '#1b1220';

type V3 = [number, number, number];
interface Shape {
  p: V3;
  r?: V3;
  /** Paint colour (toon) unless `mat` is given. */
  c?: string;
  map?: THREE.Texture | null;
  mat?: THREE.Material;
  /** Ink outline width in screen pixels (drei Outlines, screenspace off); 0 for none. */
  ink?: number;
  cast?: boolean;
  recv?: boolean;
}

/** A box with toon paint and, optionally, an ink outline. */
export function TBox({ p, s, r, c = '#888', map, mat, ink = 0, cast, recv }: Shape & { s: V3 }) {
  return (
    <mesh position={p} rotation={r} castShadow={cast} receiveShadow={recv} material={mat ?? toon(c, map)}>
      <boxGeometry args={s} />
      {ink > 0 && <Outlines thickness={ink} color={INK} />}
    </mesh>
  );
}

/** A cylinder, same idea (radius top, radius bottom, height). */
export function TCyl({ p, r, args, c = '#888', map, mat, ink = 0, cast }: Shape & { args: [number, number, number, number?] }) {
  return (
    <mesh position={p} rotation={r} castShadow={cast} material={mat ?? toon(c, map)}>
      <cylinderGeometry args={[args[0], args[1], args[2], args[3] ?? 16]} />
      {ink > 0 && <Outlines thickness={ink} color={INK} />}
    </mesh>
  );
}

/** A flat panel (signs, posters, screens). */
export function TPlane({ p, r, size, c = '#888', map, mat }: Shape & { size: [number, number] }) {
  return (
    <mesh position={p} rotation={r} material={mat ?? toon(c, map)}>
      <planeGeometry args={size} />
    </mesh>
  );
}
