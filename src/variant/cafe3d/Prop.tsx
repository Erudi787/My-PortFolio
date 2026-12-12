'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';

// CC0 scanned props from Poly Haven (polyhaven.com), resized to 512px WebP
// textures and meshopt-compressed. Files live in /public/models/cafe.
export const MODELS = {
  chair: '/models/cafe/WoodenChair_01.glb',
  table: '/models/cafe/round_wooden_table_01.glb',
  lamp: '/models/cafe/hanging_industrial_lamp.glb',
  lounge: '/models/cafe/mid_century_lounge_chair.glb',
  kettle: '/models/cafe/vintage_electric_kettle.glb',
  sideTable: '/models/cafe/side_table_01.glb',
  plant: '/models/cafe/potted_plant_04.glb',
  carrotCake: '/models/cafe/carrot_cake.glb',
  chocoCake: '/models/cafe/strawberry_chocolate_cake.glb',
  croissant: '/models/cafe/croissant.glb',
  buns: '/models/cafe/hamburger_buns.glb',
  squareTable: '/models/cafe/small_wooden_table_01.glb',
  paintedChair: '/models/cafe/painted_wooden_chair_02.glb',
} as const;

type Props = {
  url: string;
  height: number; // target world height in metres; the model is uniformly scaled to this
  position?: [number, number, number];
  rotation?: [number, number, number];
  anchor?: 'base' | 'top'; // which end of the model sits at the position
  shadows?: boolean;
  /** Cast into the shadow map (defaults to `shadows`). Small props can receive without casting. */
  cast?: boolean;
  /** Largest footprint (x or z, metres): scaled down further so it never spills past this. */
  fit?: number;
};

export default function Prop({ url, height, position = [0, 0, 0], rotation = [0, 0, 0], anchor = 'base', shadows = true, cast = shadows, fit }: Props) {
  const { scene } = useGLTF(url);
  const { object, offset, scale } = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    let s = height / (size.y || 1);
    if (fit) s = Math.min(s, fit / (Math.max(size.x, size.z) || 1));
    const center = box.getCenter(new THREE.Vector3());
    clone.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = cast;
        m.receiveShadow = shadows;
      }
    });
    // Centre on x/z; put base (or top) at y = 0 after scaling.
    const y = anchor === 'base' ? -box.min.y * s : -box.max.y * s;
    return { object: clone, scale: s, offset: [-center.x * s, y, -center.z * s] as [number, number, number] };
  }, [scene, height, anchor, shadows, cast, fit]);
  return (
    <group position={position} rotation={rotation}>
      <group position={offset} scale={scale}>
        <primitive object={object} />
      </group>
    </group>
  );
}

export function preloadModels() {
  Object.values(MODELS).forEach((u) => useGLTF.preload(u));
}
