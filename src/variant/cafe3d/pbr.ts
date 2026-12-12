import { useMemo } from 'react';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';

// CC0 PBR sets from Poly Haven, shrunk to 512px WebP in /public/textures/<dir>
// (the cafe's sets are in /textures/cafe; the video store reuses them and
// adds its street's brick and asphalt in /textures/store).
export type PbrName = 'floor' | 'wall' | 'velvet' | 'beam' | 'brick' | 'asphalt';

/**
 * A set's colour, normal and roughness maps, tiled `repeat` times and turned
 * by `rotation` (radians). Each call gets its own copies of the textures (the
 * images are shared), so the same set can tile differently on different
 * surfaces without one use overwriting another's repeat.
 */
export function usePbr(name: PbrName, repeat: [number, number], dir = 'cafe', rotation = 0) {
  const [m, n, r] = useTexture([`/textures/${dir}/${name}_diff.webp`, `/textures/${dir}/${name}_nor.webp`, `/textures/${dir}/${name}_rough.webp`]);
  const [rx, ry] = repeat;
  return useMemo(() => {
    const [map, normalMap, roughnessMap] = [m, n, r].map((src) => {
      const t = src.clone();
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.center.set(0.5, 0.5);
      t.rotation = rotation;
      t.anisotropy = 4;
      t.needsUpdate = true;
      return t;
    });
    map.colorSpace = THREE.SRGBColorSpace;
    return { map, normalMap, roughnessMap };
  }, [m, n, r, rx, ry, rotation]);
}
