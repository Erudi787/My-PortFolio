import { useMemo } from 'react';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';

// CC0 PBR sets from Poly Haven, shrunk to 512px WebP in /public/textures/cafe.
export type PbrName = 'floor' | 'wall' | 'velvet' | 'beam';

export function usePbr(name: PbrName, repeat: [number, number]) {
  const [map, normalMap, roughnessMap] = useTexture([
    `/textures/cafe/${name}_diff.webp`,
    `/textures/cafe/${name}_nor.webp`,
    `/textures/cafe/${name}_rough.webp`,
  ]);
  return useMemo(() => {
    [map, normalMap, roughnessMap].forEach((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat[0], repeat[1]);
      t.anisotropy = 4;
      t.needsUpdate = true;
    });
    map.colorSpace = THREE.SRGBColorSpace;
    return { map, normalMap, roughnessMap };
  }, [map, normalMap, roughnessMap, repeat]);
}
