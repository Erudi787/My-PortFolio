'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { type PbrName, usePbr } from '../cafe3d/pbr';

// Real surfaces for the store: worn oak boards, plaster, weathered planking
// and velvet from the cafe's CC0 Poly Haven sets, plus the street's own brick
// and asphalt, tinted to the store's palette.

const STORE_SETS: PbrName[] = ['brick', 'asphalt'];

export interface SurfaceOpts {
  /** Tint multiplied over the texture's colour. */
  color?: string;
  /** Lifts the tint above 1 for pale finishes over a mid-grey texture (plaster). */
  bright?: number;
  /** Turns the texture (radians): planks run vertically by default. */
  rotation?: number;
  /** Use only the normal and roughness maps, with the tint as the colour. */
  noMap?: boolean;
  normal?: number;
}

export function useSurface(kind: PbrName, repeat: [number, number], { color = '#ffffff', bright = 1, rotation = 0, noMap = false, normal = 1 }: SurfaceOpts = {}) {
  const t = usePbr(kind, repeat, STORE_SETS.includes(kind) ? 'store' : 'cafe', rotation);
  return useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(color).multiplyScalar(bright),
        map: noMap ? null : t.map,
        normalMap: t.normalMap,
        normalScale: new THREE.Vector2(normal, normal),
        roughnessMap: t.roughnessMap,
      }),
    [t, color, bright, noMap, normal],
  );
}
