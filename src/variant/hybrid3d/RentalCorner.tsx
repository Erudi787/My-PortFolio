'use client';

import { type MutableRefObject, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CATEGORY_ORDER } from '@/scene-core/content/catalog';
import { precompile } from '@/scene-core/three/precompile';
import { vocab } from '@/variant/vocab';
import Aisles, { type Browse } from '../store3d/Aisles';
import { glow, TBox } from '../store3d/paint';
import { type Play, TvStatic } from '../store3d/PlayDeck';
import { TvCorner } from '../store3d/Shop';
import { GENRE_COLOR } from '../store3d/store-content';
import { type AisleId, COUCH } from '../store3d/store-data';
import { aisleSign, rug, tvBadge, vcrClock } from '../store3d/store-textures';
import { useSurface } from '../store3d/surfaces';
import { ANNEX, ARCH, ARCH_MID, CORNER_TAPES, RENTAL_WALL, SHELF_BASE, TV_CORNER } from './corner-data';

// The rental corner beyond the arch: the video store's plaster, sage wainscot
// and oak boards, one wall of face-out project tapes (a shelf per genre), and
// the store's TV corner with the sofa facing the set. On the cafe side the arch
// has a painted board over it and a string of bulbs, so it catches the eye
// from the window table.

const W = ANNEX.x1 - ANNEX.x0;
const D = ANNEX.z1 - ANNEX.z0;
const CX = (ANNEX.x0 + ANNEX.x1) / 2;
const CZ = (ANNEX.z0 + ANNEX.z1) / 2;
const H = ANNEX.h;
const T_ = ARCH.depth; // wall thickness at the arch
/** The corner's side of the arch wall starts a centimetre behind the cafe's own wall face (x = 3.5), so the two never share a plane and flicker. */
const GAP = 0.01;

// The arch opening as a box, for the cull: from the cafe the corner can only be
// seen through it, so while it is off screen the corner's meshes are hidden.
// (Its lights stay put: adding or removing a light recompiles every shader.)
const ARCH_BOX = new THREE.Box3(new THREE.Vector3(ARCH.x - 0.1, 0, ARCH.z0), new THREE.Vector3(ARCH.x + T_, ARCH.h, ARCH.z1));
const frustum = new THREE.Frustum();
const viewProj = new THREE.Matrix4();

export default function RentalCorner({
  browse,
  here,
  onPick,
  onArch,
  children,
}: {
  browse: MutableRefObject<Browse>;
  /** The genre being browsed (its tapes take clicks), every genre, or none. */
  here: AisleId | 'all' | null;
  onPick: (slug: string) => void;
  /** Walk through: the arch takes a click while this is set (seated, nothing open). */
  onArch?: () => void;
  /** Extra things placed in the corner (the TV's picture, while a tape plays). */
  children?: ReactNode;
}) {
  const tex = useMemo(
    () => ({
      rug: rug(),
      badge: tvBadge(),
      clock: vcrClock(),
      rentals: aisleSign('Rentals', '#d1a447', '#2a1d16', 768, 200),
      signs: Object.fromEntries(CATEGORY_ORDER.map((c) => [c, aisleSign(vocab.categories[c], GENRE_COLOR[c], '#2a1d16', 512, 140)])) as unknown as Record<AisleId, THREE.Texture>,
    }),
    [],
  );
  const M = {
    floor: useSurface('floor', [2, 2.5], { color: '#f0d2ae' }),
    plaster: useSurface('wall', [2, 1], { color: '#f3dcb4', bright: 1.45 }),
    ceiling: useSurface('wall', [2, 2], { color: '#f6e8cc', bright: 1.5 }),
    wainscot: useSurface('beam', [5, 1], { color: '#a9c2b0', bright: 1.6, rotation: Math.PI / 2 }),
    beam: useSurface('floor', [0.4, 4], { color: '#8a6040', rotation: Math.PI / 2 }),
    wood: useSurface('floor', [0.6, 2], { color: '#b07a52', rotation: Math.PI / 2 }),
    shelf: useSurface('floor', [0.5, 3], { color: '#d8a878', rotation: Math.PI / 2 }),
  };
  const xw = ARCH.x + (T_ + GAP) / 2; // centre of the arch wall, clear of the cafe's face

  // Its shaders compile (in parallel where the GPU allows) and its textures
  // upload before it is shown: a first draw would otherwise do both there and
  // then, freezing the walk for most of a second.
  const gl = useThree((st) => st.gl);
  const scene = useThree((st) => st.scene);
  const camera = useThree((st) => st.camera);
  const root = useRef<THREE.Group>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const g = root.current;
    if (!g) return;
    let live = true;
    precompile(gl, g, camera, scene).then(() => {
      if (!live) return;
      // Then its textures go up to the GPU a few at a time, a frame apart, so
      // the first sight of the corner does not upload them all in one frame.
      const pending = new Set<THREE.Texture>();
      g.traverse((o) => {
        const m = (o as THREE.Mesh).material;
        if (!m) return;
        for (const mat of Array.isArray(m) ? m : [m]) {
          for (const v of Object.values(mat)) if ((v as THREE.Texture | null)?.isTexture) pending.add(v as THREE.Texture);
        }
      });
      const list = [...pending];
      const upload = () => {
        if (!live) return;
        const t0 = performance.now();
        while (list.length && performance.now() - t0 < 6) gl.initTexture(list.pop()!);
        if (list.length) requestAnimationFrame(upload);
        else setShown(true);
      };
      requestAnimationFrame(upload);
    });
    return () => {
      live = false;
    };
  }, [gl, scene, camera]);

  const inside = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    const g = inside.current;
    if (!g) return;
    if (camera.position.x > ARCH.x - 0.05) {
      g.visible = true;
      return;
    }
    viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(viewProj);
    g.visible = frustum.intersectsBox(ARCH_BOX);
  });

  return (
    <>
    {!shown && <AnnexStandIn />}
    <group ref={root} visible={shown}>
      <group ref={inside}>
        {/* Floor and ceiling */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[CX, 0.002, CZ]} material={M.floor} receiveShadow>
          <planeGeometry args={[W, D]} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[CX, H, CZ]} material={M.ceiling}>
          <planeGeometry args={[W, D]} />
        </mesh>

        {/* The arch wall (its thickness is the arch's reveal) and the other three */}
        <TBox p={[xw, H / 2, (ANNEX.z0 + ARCH.z0) / 2]} s={[T_ - GAP, H, ARCH.z0 - ANNEX.z0]} mat={M.plaster} />
        <TBox p={[xw, H / 2, (ARCH.z1 + ANNEX.z1) / 2]} s={[T_ - GAP, H, ANNEX.z1 - ARCH.z1]} mat={M.plaster} />
        <TBox p={[xw, (ARCH.h + 3.6) / 2, ARCH_MID]} s={[T_ - GAP, 3.6 - ARCH.h, ARCH.z1 - ARCH.z0]} mat={M.plaster} />
        <TBox cast p={[ANNEX.x1 + 0.1, H / 2, CZ]} s={[0.2, H, D + 0.4]} mat={M.plaster} />
        <TBox cast p={[CX + GAP / 2, H / 2, ANNEX.z0 - 0.1]} s={[W - GAP, H, 0.2]} mat={M.plaster} />
        <TBox cast p={[CX + GAP / 2, H / 2, ANNEX.z1 + 0.1]} s={[W - GAP, H, 0.2]} mat={M.plaster} />
        {/* Sage board wainscot and a skirting round the walls */}
        <TBox p={[ANNEX.x1 - 0.02, 0.5, CZ]} s={[0.04, 1.0, D]} mat={M.wainscot} />
        <TBox p={[CX, 0.5, ANNEX.z1 - 0.02]} s={[W, 1.0, 0.04]} mat={M.wainscot} />
        <TBox p={[ARCH.x + T_ + 0.02, 0.5, (ARCH.z1 + ANNEX.z1) / 2]} s={[0.04, 1.0, ANNEX.z1 - ARCH.z1]} mat={M.wainscot} />
        <TBox p={[ARCH.x + T_ + 0.02, 0.5, (ANNEX.z0 + ARCH.z0) / 2]} s={[0.04, 1.0, ARCH.z0 - ANNEX.z0]} mat={M.wainscot} />
        <TBox p={[ANNEX.x1 - 0.04, 1.01, CZ]} s={[0.05, 0.04, D]} mat={M.beam} />
        <TBox p={[CX, 1.01, ANNEX.z1 - 0.04]} s={[W, 0.04, 0.05]} mat={M.beam} />

        {/* The rental wall: a backboard, a shelf per genre with its sign, the tapes */}
        <TBox p={[RENTAL_WALL.x, 1.35, RENTAL_WALL.z + 0.03]} s={[RENTAL_WALL.width + 0.1, 1.75, 0.04]} mat={M.wood} />
        {[-1, 1].map((s) => (
          <TBox key={s} cast p={[RENTAL_WALL.x + s * (RENTAL_WALL.width / 2 + 0.03), 1.25, RENTAL_WALL.z + 0.18]} s={[0.05, 2.5, 0.32]} mat={M.shelf} />
        ))}
        {CATEGORY_ORDER.map((c) => {
          const y = SHELF_BASE[c];
          return (
            <group key={c}>
              <TBox cast p={[RENTAL_WALL.x, y - 0.02, RENTAL_WALL.z + 0.18]} s={[RENTAL_WALL.width, 0.04, 0.32]} mat={M.shelf} />
              {/* the genre's sign on the shelf edge, at the row's left end */}
              <mesh position={[RENTAL_WALL.x - RENTAL_WALL.width / 2 + 0.3, y - 0.035, RENTAL_WALL.z + 0.345]}>
                <planeGeometry args={[0.5, 0.11]} />
                <meshStandardMaterial map={tex.signs[c]} roughness={0.7} />
              </mesh>
            </group>
          );
        })}
        <TBox p={[RENTAL_WALL.x, 2.5, RENTAL_WALL.z + 0.18]} s={[RENTAL_WALL.width + 0.1, 0.05, 0.34]} mat={M.shelf} />
        <Aisles browse={browse} here={here} onPick={onPick} layout={CORNER_TAPES} />

        {/* The store's TV corner, turned to face across the annex; its rug under the sofa */}
        <group rotation={[0, TV_CORNER.rotY, 0]} position={TV_CORNER.offset}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[COUCH[0], 0.006, -6.3]} receiveShadow>
            <planeGeometry args={[2.6, 2.1]} />
            <meshStandardMaterial map={tex.rug} roughness={1} />
          </mesh>
          <TvCorner clock={tex.clock} wood={M.wood} badge={tex.badge} />
          {children}
        </group>

        {/* One warm tube overhead */}
        <group position={[CX, H - 0.06, CZ]}>
          <TBox p={[0, 0.02, 0]} s={[1.7, 0.05, 0.22]} c="#d9dde6" />
          <TBox p={[0, -0.02, 0]} s={[1.6, 0.04, 0.1]} mat={glow('#fff4e0', 1.8)} />
        </group>
      </group>

      {/* The arch, cafe side: an oak frame, the painted board and a string of bulbs */}
      {[ARCH.z0, ARCH.z1].map((z) => (
        <TBox key={z} p={[ARCH.x - 0.03, ARCH.h / 2, z + (z === ARCH.z0 ? -0.05 : 0.05)]} s={[0.07, ARCH.h, 0.1]} mat={M.wood} />
      ))}
      <TBox p={[ARCH.x - 0.03, ARCH.h + 0.05, ARCH_MID]} s={[0.07, 0.1, ARCH.z1 - ARCH.z0 + 0.2]} mat={M.wood} />
      <mesh position={[ARCH.x - 0.075, ARCH.h + 0.42, ARCH_MID]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[1.3, 0.34]} />
        <meshStandardMaterial map={tex.rentals} roughness={0.8} />
      </mesh>
      {Array.from({ length: 11 }, (_, i) => {
        const u = i / 10;
        const z = ARCH.z0 - 0.02 + u * (ARCH.z1 - ARCH.z0 + 0.04);
        const sag = Math.sin(u * Math.PI) * 0.1;
        return (
          <mesh key={i} position={[ARCH.x - 0.09, ARCH.h + 0.16 - sag, z]} material={glow(i % 3 === 1 ? '#ffd28a' : '#ffe9bf', 2.2)}>
            <sphereGeometry args={[0.022, 8, 6]} />
          </mesh>
        );
      })}
      {/* The opening itself takes a click from the cafe */}
      <ArchHotspot onArch={onArch} />
    </group>
    </>
  );
}

/**
 * The corner's lights, mounted with the cafe rather than when the corner has
 * loaded: a light arriving later changes every material's shader, and the
 * whole room would recompile mid-walk.
 */
export function CornerLights() {
  return (
    <>
      {/* over the arch, cafe side */}
      <pointLight position={[ARCH.x - 0.35, ARCH.h + 0.1, ARCH_MID]} color="#ffcf8a" intensity={1.6} distance={2.6} decay={1.6} />
      {/* the corner's own */}
      <pointLight position={[CX, H - 0.4, CZ]} color="#ffe6c2" intensity={7} distance={7} decay={1.5} />
      <pointLight position={[RENTAL_WALL.x, 2.2, RENTAL_WALL.z + 1.4]} color="#ffe2b8" intensity={2.5} distance={3.5} decay={1.6} />
    </>
  );
}


/** An unseen pane in the arch: clicking it walks you through to the rental wall. */
function ArchHotspot({ onArch }: { onArch?: () => void }) {
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (!hover || !onArch) return;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hover, onArch]);
  const stop = (e: ThreeEvent<PointerEvent | MouseEvent>) => e.stopPropagation();
  return (
    <mesh
      position={[ARCH.x - 0.02, ARCH.h / 2, ARCH_MID]}
      rotation={[0, -Math.PI / 2, 0]}
      onPointerOver={(e) => {
        if (!onArch) return;
        stop(e);
        setHover(true);
      }}
      onPointerOut={() => setHover(false)}
      onClick={(e) => {
        if (!onArch) return;
        stop(e);
        onArch();
      }}
    >
      <planeGeometry args={[ARCH.z1 - ARCH.z0, ARCH.h]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
    </mesh>
  );
}

/**
 * The set's picture tube while a tape goes in or comes out (snow), placed in
 * the TV corner's own space; runs the clock the store's rig would.
 */
export function TvDeck({ play }: { play: MutableRefObject<Play> }) {
  useFrame((_, dt) => {
    if (play.current.phase !== 'idle') play.current.t += Math.min(dt, 0.1);
  });
  return <TvStatic play={play} />;
}

/** While the corner's textures load: its walls in flat plaster, so the arch never shows the sky. */
export function AnnexStandIn() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[CX, 0.002, CZ]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial color="#6a4229" roughness={1} />
      </mesh>
      <TBox p={[ANNEX.x1 + 0.1, H / 2, CZ]} s={[0.2, H, D + 0.4]} c="#d9bf95" />
      <TBox p={[CX + GAP / 2, H / 2, ANNEX.z0 - 0.1]} s={[W - GAP, H, 0.2]} c="#d9bf95" />
      <TBox p={[CX + GAP / 2, H / 2, ANNEX.z1 + 0.1]} s={[W - GAP, H, 0.2]} c="#d9bf95" />
      <TBox p={[CX, H + 0.05, CZ]} s={[W, 0.1, D]} c="#e8d6b4" />
    </group>
  );
}
