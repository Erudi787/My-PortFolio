'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Season } from '@/scene-core/scene/scene-types';
import { useScene } from '@/scene-core/scene/useScene';
import { skyFor } from '@/scene-core/three/sky';
import { drawShape, type ShapeId } from '@/scene-core/weather/shapes';
import { mulberry32 } from './room-data';

// A cherry tree across the street from the window, through the year as the tree
// itself goes: in blossom with the first leaves in spring, full and green in
// summer, turning and thinning in autumn (it keeps shedding while you sit),
// bare in winter. The colour is the tree's own; nothing else is tinted.

interface Seg {
  a: THREE.Vector3;
  b: THREE.Vector3;
  r: number;
}

/** Trunk and branches as tapered segments, with the twig ends where the foliage grows. */
function grow(seed: number) {
  const rand = mulberry32(seed);
  const segs: Seg[] = [];
  const tips: THREE.Vector3[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const branch = (from: THREE.Vector3, dir: THREE.Vector3, len: number, r: number, depth: number) => {
    const to = from.clone().addScaledVector(dir, len);
    segs.push({ a: from, b: to, r });
    if (depth === 0) {
      tips.push(to);
      return;
    }
    const kids = depth === 4 ? 3 : 2 + Math.floor(rand() * 2);
    for (let i = 0; i < kids; i++) {
      // Cherries spread wide rather than tall: each fork leans out and only a little up.
      const yaw = (i / kids) * Math.PI * 2 + rand() * 1.2;
      const lean = 0.55 + rand() * 0.45;
      const d = dir.clone().lerp(up, 0.25).normalize();
      const side = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
      d.addScaledVector(side, lean).normalize();
      branch(to, d, len * (0.62 + rand() * 0.18), r * 0.62, depth - 1);
    }
    if (depth <= 2) tips.push(to);
  };
  branch(new THREE.Vector3(0, -1.2, 0), new THREE.Vector3(0.08, 1, 0).normalize(), 3.1, 0.2, 4);
  return { segs, tips, rand };
}

const SPRING_FLOWER = ['#fbe4ec', '#f7d3df', '#f3c2d2', '#fdf0f3'];
const SPRING_LEAF = ['#8fb35a', '#a3c06a', '#7fa64e'];
const SUMMER_LEAF = ['#3f6b31', '#4f7d3a', '#5e8f43', '#466f35', '#35592a'];
// A cherry turns orange and red before it drops; a few leaves are still green.
const AUTUMN_LEAF = ['#c8552d', '#d9862f', '#a8402a', '#e0a33a', '#b8632a', '#8e8a3a'];

function leafTexture(id: ShapeId) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  x.translate(32, 32);
  drawShape(x, id, 60, '#ffffff', id === 'blossom' ? '#c27a92' : 'rgba(60,40,20,0.45)');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** How full the crown is through the year, and of what. */
const CROWN: Record<Season, { flowers: number; leaves: number; palette: string[] }> = {
  spring: { flowers: 1, leaves: 0.07, palette: SPRING_LEAF },
  summer: { flowers: 0, leaves: 1, palette: SUMMER_LEAF },
  autumn: { flowers: 0, leaves: 0.75, palette: AUTUMN_LEAF },
  winter: { flowers: 0, leaves: 0, palette: SUMMER_LEAF },
};
/** In autumn the crown thins from its start to this, a leaf at a time, over a few minutes. */
const AUTUMN_FLOOR = 0.3;
const SHED_PER_S = 0.0025;

const N_FLOWER = 2600;
const N_LEAF = 2800;

const dummy = new THREE.Object3D();
const tint = new THREE.Color();

export default function SakuraTree({ position }: { position: [number, number, number] }) {
  const { state } = useScene();
  const season = state.season;
  const stateRef = useRef(state);
  stateRef.current = state;

  const tree = useMemo(() => {
    const { segs, tips, rand } = grow(29);
    // Foliage sits in clumps round the twig ends, a little flattened like a cherry's crown.
    const spot = () => {
      const t = tips[Math.floor(rand() * tips.length)];
      const u = rand() * Math.PI * 2;
      const v = Math.acos(2 * rand() - 1);
      const rr = 0.2 + Math.cbrt(rand()) * 0.7;
      return new THREE.Vector3(t.x + Math.sin(v) * Math.cos(u) * rr, t.y + Math.cos(v) * rr * 0.6, t.z + Math.sin(v) * Math.sin(u) * rr);
    };
    const place = (n: number, size: number) =>
      Array.from({ length: n }, () => ({
        p: spot(),
        rot: new THREE.Euler(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI),
        s: size * (0.75 + rand() * 0.5),
        pick: Math.floor(rand() * 60),
      }));
    return { segs, flowers: place(N_FLOWER, 0.25), leaves: place(N_LEAF, 0.27) };
  }, []);

  const bark = useMemo(() => new THREE.MeshBasicMaterial({ color: '#3d2c22', fog: false }), []);
  const flowerMat = useMemo(() => new THREE.MeshBasicMaterial({ map: leafTexture('blossom'), alphaTest: 0.45, side: THREE.DoubleSide, fog: false }), []);
  const leafMat = useMemo(() => new THREE.MeshBasicMaterial({ map: leafTexture('long'), alphaTest: 0.45, side: THREE.DoubleSide, fog: false }), []);
  const cyl = useMemo(() => new THREE.CylinderGeometry(0.7, 1, 1, 7, 1).translate(0, 0.5, 0), []);
  const quad = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  useEffect(
    () => () => {
      [flowerMat, leafMat].forEach((m) => m.map?.dispose());
      [bark, flowerMat, leafMat].forEach((m) => m.dispose());
      cyl.dispose();
      quad.dispose();
    },
    [bark, flowerMat, leafMat, cyl, quad],
  );

  const wood = useRef<THREE.InstancedMesh>(null);
  const flowers = useRef<THREE.InstancedMesh>(null);
  const leaves = useRef<THREE.InstancedMesh>(null);
  const crown = useRef<THREE.Group>(null);

  // The branches never change: placed once.
  useEffect(() => {
    const m = wood.current;
    if (!m) return;
    const up = new THREE.Vector3(0, 1, 0);
    tree.segs.forEach((s, i) => {
      const d = s.b.clone().sub(s.a);
      dummy.position.copy(s.a);
      dummy.quaternion.setFromUnitVectors(up, d.clone().normalize());
      dummy.scale.set(s.r, d.length(), s.r);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [tree]);

  // The crown for the season: which flowers and leaves are out, and their colours.
  useEffect(() => {
    const c = CROWN[season];
    const fill = (m: THREE.InstancedMesh | null, items: typeof tree.flowers, share: number, palette: string[]) => {
      if (!m) return;
      items.forEach((it, i) => {
        dummy.position.copy(it.p);
        dummy.rotation.copy(it.rot);
        dummy.scale.setScalar(it.s);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
        m.setColorAt(i, tint.set(palette[it.pick % palette.length]));
      });
      m.count = Math.floor(items.length * share);
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    };
    fill(flowers.current, tree.flowers, c.flowers, SPRING_FLOWER);
    fill(leaves.current, tree.leaves, c.leaves, c.palette);
    shed.current = 0;
  }, [season, tree]);

  const shed = useRef(0);
  useFrame((st, dt) => {
    const s = stateRef.current;
    const sk = skyFor(s);
    const dim = sk.night ? 0.32 : 1 - sk.dim * 0.6;
    bark.color.set('#3d2c22').multiplyScalar(dim);
    flowerMat.color.setScalar(dim);
    leafMat.color.setScalar(dim);
    // Autumn: a leaf at a time lets go (the ones that fall past the window are FallingShapes).
    if (s.season === 'autumn' && leaves.current) {
      shed.current += dt * SHED_PER_S;
      const share = Math.max(AUTUMN_FLOOR, CROWN.autumn.leaves - shed.current);
      leaves.current.count = Math.floor(N_LEAF * share);
    }
    // The crown stirs in the wind, harder in a storm.
    if (crown.current) {
      const w = s.weather === 'storm' ? 0.035 : s.weather === 'rain' ? 0.018 : 0.008;
      const t = st.clock.elapsedTime;
      crown.current.rotation.z = Math.sin(t * 0.9) * w;
      crown.current.rotation.x = Math.sin(t * 0.63 + 1) * w * 0.6;
    }
  });

  return (
    <group position={position}>
      <group ref={crown}>
        <instancedMesh ref={wood} args={[cyl, bark, tree.segs.length]} frustumCulled={false} />
        <instancedMesh
          ref={(m) => {
            flowers.current = m;
            if (m && !m.instanceColor) m.setColorAt(0, tint.set('#ffffff'));
          }}
          args={[quad, flowerMat, N_FLOWER]}
          frustumCulled={false}
        />
        <instancedMesh
          ref={(m) => {
            leaves.current = m;
            if (m && !m.instanceColor) m.setColorAt(0, tint.set('#ffffff'));
          }}
          args={[quad, leafMat, N_LEAF]}
          frustumCulled={false}
        />
      </group>
    </group>
  );
}
