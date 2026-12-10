'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

// The store's materials: physically shaded paint, wood, plastic and paper
// (MeshStandardMaterial), lit by the scene's lamps and the sun through the
// window, with soft shadows and ambient occlusion like the cafe. Screens and
// the one neon sign glow through bloom.

export interface Surface {
  /** 0 = mirror, 1 = chalk. Default 0.75: painted wood, card, worn plastic. */
  rough?: number;
  metal?: number;
}

const cache = new Map<string, THREE.MeshStandardMaterial>();
/** A shared material per colour, texture and finish, so the same paint is one material. */
export function paint(color: string, map?: THREE.Texture | null, surf: Surface = {}): THREE.MeshStandardMaterial {
  const rough = surf.rough ?? 0.75;
  const metal = surf.metal ?? 0;
  const key = `${color}|${map?.uuid ?? ''}|${rough}|${metal}`;
  let m = cache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, map: map ?? null, roughness: rough, metalness: metal });
    cache.set(key, m);
  }
  return m;
}

/** Self-lit colour for screens, bulbs and the neon sign (bloom picks it up). */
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

/** Dark ink-brown, for print on signs and labels. */
export const INK = '#2a1d16';

type V3 = [number, number, number];
interface Shape {
  p: V3;
  r?: V3;
  /** Paint colour unless `mat` is given. */
  c?: string;
  map?: THREE.Texture | null;
  mat?: THREE.Material;
  /** Finish of the paint (roughness, metalness). */
  surf?: Surface;
  /**
   * Casts a shadow. Off by default: everything receives shadows, but only the
   * big shapes (walls, shopfront, shelving, furniture) are drawn into the
   * shadow map, which keeps the sun cheap.
   */
  cast?: boolean;
}

/**
 * Box geometry whose UVs come from world position (metres / `tile`), so a
 * repeating surface (brick, boards) keeps its scale on boxes of any size and
 * its courses run on unbroken from one box to the next. Ignores rotation.
 */
function tiledBox([w, h, d]: V3, [px, py, pz]: V3, tile: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  const pos = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  for (let k = 0; k < pos.count; k++) {
    const f = Math.floor(k / 4); // +x, -x, +y, -y, +z, -z: four corners each
    const x = pos.getX(k) + px;
    const y = pos.getY(k) + py;
    const z = pos.getZ(k) + pz;
    const [u, v] = f < 2 ? [z, y] : f < 4 ? [x, z] : [x, y];
    uv.setXY(k, u / tile, v / tile);
  }
  return g;
}

/** A box with paint. With `tile`, its surface is mapped in world metres (see tiledBox). */
export function TBox({ p, s, r, c = '#888', map, mat, surf, cast = false, tile }: Shape & { s: V3; tile?: number }) {
  const key = tile ? `${s.join()}|${p.join()}|${tile}` : '';
  const geo = useMemo(() => (tile ? tiledBox(s, p, tile) : null), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => geo?.dispose(), [geo]);
  return (
    <mesh position={p} rotation={r} castShadow={cast} receiveShadow material={mat ?? paint(c, map, surf)} geometry={geo ?? undefined}>
      {!geo && <boxGeometry args={s} />}
    </mesh>
  );
}

/** A cylinder, same idea (radius top, radius bottom, height, segments). */
export function TCyl({ p, r, args, c = '#888', map, mat, surf, cast = false }: Shape & { args: [number, number, number, number?] }) {
  return (
    <mesh position={p} rotation={r} castShadow={cast} receiveShadow material={mat ?? paint(c, map, surf)}>
      <cylinderGeometry args={[args[0], args[1], args[2], args[3] ?? 16]} />
    </mesh>
  );
}

/** A flat panel (signs, posters, screens). */
export function TPlane({ p, r, size, c = '#888', map, mat, surf }: Shape & { size: [number, number] }) {
  return (
    <mesh position={p} rotation={r} receiveShadow material={mat ?? paint(c, map, surf)}>
      <planeGeometry args={size} />
    </mesh>
  );
}
