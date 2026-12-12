'use client';

import { type MutableRefObject, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BLOSSOM_COLORS, drawShape, LEAF_COLORS, LEAF_SHAPES, type ShapeId } from '../weather/shapes';

// Blossom in spring and leaves in autumn, as real shapes that tumble as they
// fall (a point sprite can only ever face the camera, so at a distance it read
// as coloured snow). One instanced quad per shape: four draw calls at most.

export type FallKind = 'blossom' | 'leaves' | null;

/** Set by the owner every frame: what falls now, and how far night dims it (0..1). */
export interface FallControl {
  kind: FallKind;
  dim: number;
}

const SHAPES: ShapeId[] = ['blossom', ...LEAF_SHAPES];

function shapeTexture(id: ShapeId) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  x.translate(32, 32);
  // White, so each instance's colour tints it; the detail darkens whatever tint it gets.
  drawShape(x, id, 60, '#ffffff', id === 'blossom' ? '#b0506e' : '#8a6a52');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const dummy = new THREE.Object3D();
const tint = new THREE.Color();

export default function FallingShapes({
  base,
  y0,
  span,
  size,
  fall,
  sway,
  control,
}: {
  /** Starting positions, n × 3 (x, y, z); y is advanced in place as they fall. */
  base: Float32Array;
  /** The fall wraps from below `y0` back to the top of `span`. */
  y0: number;
  span: number;
  /** Width of a shape in metres. */
  size: number;
  /** Metres per second down, and how far they swing side to side. */
  fall: number;
  sway: number;
  control: MutableRefObject<FallControl>;
}) {
  const n = base.length / 3;
  // Which particles each shape draws: the blossom takes them all, the leaves a third each.
  const parts = useMemo(
    () =>
      SHAPES.map((id, k) =>
        id === 'blossom' ? Array.from({ length: n }, (_, i) => i) : Array.from({ length: n }, (_, i) => i).filter((i) => i % LEAF_SHAPES.length === k - 1),
      ),
    [n],
  );
  const mats = useMemo(
    () =>
      SHAPES.map(
        (id) => new THREE.MeshBasicMaterial({ map: shapeTexture(id), alphaTest: 0.45, side: THREE.DoubleSide, fog: false }),
      ),
    [],
  );
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  useEffect(
    () => () => {
      mats.forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
      geo.dispose();
    },
    [mats, geo],
  );
  // Per particle: a size, spin rates and phases, fixed for the visit.
  const seed = useMemo(() => {
    const s = new Float32Array(n * 5);
    for (let i = 0; i < n; i++) {
      const h = (k: number) => {
        const v = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453;
        return v - Math.floor(v);
      };
      s.set([0.75 + h(1) * 0.5, 0.6 + h(2) * 1.6, 0.4 + h(3) * 1.2, h(4) * Math.PI * 2, h(5) * Math.PI * 2], i * 5);
    }
    return s;
  }, [n]);

  const meshes = useRef<(THREE.InstancedMesh | null)[]>([]);
  const painted = useRef<FallKind>(null);

  useFrame((st, dt) => {
    const { kind, dim } = control.current;
    const t = st.clock.elapsedTime;
    SHAPES.forEach((id, k) => {
      const m = meshes.current[k];
      if (!m) return;
      const on = kind !== null && (kind === 'blossom') === (id === 'blossom');
      m.visible = on;
      if (!on) return;
      mats[k].color.setScalar(1 - dim);
      const list = parts[k];
      const repaint = painted.current !== kind;
      for (let j = 0; j < list.length; j++) {
        const i = list[j];
        let y = base[i * 3 + 1] - dt * fall * (0.7 + (i % 5) * 0.12);
        if (y < y0) y += span;
        base[i * 3 + 1] = y;
        const sc = seed[i * 5] * size;
        const ph = seed[i * 5 + 3];
        dummy.position.set(base[i * 3] + Math.sin(t * 0.8 + i) * sway, y, base[i * 3 + 2] + Math.cos(t * 0.6 + i * 0.7) * sway * 0.4);
        // Tumbling: a slow turn about the fall, and a flip that shows each face in turn.
        dummy.rotation.set(t * seed[i * 5 + 1] + ph, t * seed[i * 5 + 2] + seed[i * 5 + 4], Math.sin(t * 0.9 + ph) * 0.8);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        m.setMatrixAt(j, dummy.matrix);
        if (repaint) {
          const pal = id === 'blossom' ? BLOSSOM_COLORS : LEAF_COLORS;
          m.setColorAt(j, tint.set(pal[i % pal.length]));
        }
      }
      m.instanceMatrix.needsUpdate = true;
      if (repaint && m.instanceColor) m.instanceColor.needsUpdate = true;
    });
    if (kind !== null) painted.current = kind;
  });

  return (
    <>
      {SHAPES.map((id, k) => (
        <instancedMesh
          key={id}
          ref={(m) => {
            meshes.current[k] = m;
            if (m && !m.instanceColor) {
              m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
              // Created up front, so the shader is compiled with instance colours from the start.
              for (let j = 0; j < parts[k].length; j++) m.setColorAt(j, tint.set('#ffffff'));
            }
          }}
          args={[geo, mats[k], parts[k].length]}
          visible={false}
          frustumCulled={false}
        />
      ))}
    </>
  );
}
