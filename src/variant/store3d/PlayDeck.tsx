'use client';

import { type MutableRefObject, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { vocab } from '@/variant/vocab';
import { CASE, LOAD, LEAVE_SECONDS, PICKS, RACK, RACK_SLOTS, SCREEN, type SectionId, VCR_SLOT } from './store-data';
import { aisleSign, sectionCover } from './store-textures';
import { TBox, paint } from './paint';

// The Staff Picks rack and the tape you play from it. Seated, a tape can be
// taken (click it, or use the buttons on screen): it lifts off the rack, arcs
// over to the VCR, lies flat and slides in, the TV fills with static, and the
// camera (see the Rig) leans in to the screen.

export type Phase = 'idle' | 'loading' | 'watching' | 'leaving';
export interface Play {
  phase: Phase;
  /** Seconds into the current phase. */
  t: number;
  /** The tape in the VCR (or on its way there). */
  section: SectionId | null;
}

const WOOD = '#9a5a3a';
const smooth = (x: number) => {
  const c = Math.min(Math.max(x, 0), 1);
  return c * c * (3 - 2 * c);
};

/** World pose of each tape standing on the rack. */
export const RESTING = (() => {
  const rack = new THREE.Object3D();
  rack.position.set(...RACK.p);
  rack.rotation.y = RACK.rotY;
  rack.updateMatrixWorld();
  return RACK_SLOTS.map(([x, y]) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, -0.03);
    o.rotation.x = -0.14;
    rack.add(o);
    o.updateMatrixWorld();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    o.matrixWorld.decompose(pos, quat, new THREE.Vector3());
    const out = new THREE.Vector3(0, 0, 1).applyQuaternion(quat);
    return { pos, quat, out };
  });
})();
/** Lying flat, long side across, ready for the slot. */
const FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
const SLOT = new THREE.Vector3(...VCR_SLOT);
const SLOT_FRONT = SLOT.clone().add(new THREE.Vector3(0, 0.02, 0.28));
const SLOT_IN = SLOT.clone().add(new THREE.Vector3(0, 0, -0.14));

/** Where a tape is at time t of loading (and its squash as the case becomes a cassette). */
function flight(i: number, t: number, pos: THREE.Vector3, quat: THREE.Quaternion) {
  const rest = RESTING[i];
  const lifted = rest.pos.clone().addScaledVector(rest.out, 0.16).add(new THREE.Vector3(0, 0.06, 0));
  if (t < LOAD.lift) {
    pos.copy(rest.pos);
    quat.copy(rest.quat);
    return 1;
  }
  if (t < LOAD.fly) {
    const k = smooth((t - LOAD.lift) / (LOAD.fly - LOAD.lift));
    pos.lerpVectors(rest.pos, lifted, k);
    quat.copy(rest.quat);
    return 1;
  }
  if (t < LOAD.insert) {
    const k = smooth((t - LOAD.fly) / (LOAD.insert - LOAD.fly));
    // Quadratic arc, up and over the table's corner.
    const ctrl = lifted.clone().lerp(SLOT_FRONT, 0.5).add(new THREE.Vector3(0, 0.35, 0));
    const a = lifted.clone().lerp(ctrl, k);
    const b = ctrl.clone().lerp(SLOT_FRONT, k);
    pos.lerpVectors(a, b, k);
    quat.slerpQuaternions(rest.quat, FLAT, k);
    return 1 - 0.67 * k;
  }
  const k = smooth((t - LOAD.insert) / (LOAD.lean - LOAD.insert));
  pos.lerpVectors(SLOT_FRONT, SLOT_IN, k);
  quat.copy(FLAT);
  return 0.33;
}

/** The rack with its five section tapes. Click a tape to play it. */
export function PickRack({ play, interactive, onPick }: { play: MutableRefObject<Play>; interactive: boolean; onPick: (id: SectionId) => void }) {
  const maps = useMemo(() => PICKS.map((s, i) => sectionCover(vocab.sections[s.id], s.bg, 300 + i)), []);
  const header = useMemo(() => aisleSign('Staff Picks', '#d1a447'), []);
  const tapes = useRef<(THREE.Mesh | null)[]>([]);
  const [hover, setHover] = useState<number | null>(null);
  const pos = useMemo(() => new THREE.Vector3(), []);
  const quat = useMemo(() => new THREE.Quaternion(), []);

  useEffect(() => {
    document.body.style.cursor = interactive && hover !== null ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hover, interactive]);

  useFrame(() => {
    const p = play.current;
    PICKS.forEach((s, i) => {
      const m = tapes.current[i];
      if (!m) return;
      const mine = p.section === s.id;
      let squash = 1;
      if (mine && p.phase === 'loading') squash = flight(i, p.t, pos, quat);
      else {
        pos.copy(RESTING[i].pos);
        quat.copy(RESTING[i].quat);
        if (interactive && hover === i) pos.addScaledVector(RESTING[i].out, 0.04).y += 0.02;
      }
      // Once in the VCR it stays there until another tape is played.
      m.visible = !(mine && (p.phase !== 'loading' || p.t >= LOAD.lean));
      m.position.copy(pos);
      m.quaternion.copy(quat);
      m.scale.set(1, squash, 1);
    });
  });

  return (
    <group>
      <group position={RACK.p} rotation={[0, RACK.rotY, 0]}>
        <TBox p={[0, 0.65, -0.08]} s={[0.72, 1.3, 0.04]} c="#b5615a" />
        <TBox p={[0, 0.04, 0]} s={[0.72, 0.08, 0.3]} c="#4a3326" />
        {[0.86, 0.5].map((y) => (
          <TBox key={y} p={[0, y, 0.0]} s={[0.7, 0.025, 0.14]} c={WOOD} />
        ))}
        <mesh position={[0, 1.42, -0.06]} rotation={[0, 0, -0.05]} material={paint('#ffffff', header)}>
          <planeGeometry args={[0.7, 0.22]} />
        </mesh>
      </group>
      {PICKS.map((s, i) => (
        <mesh
          key={s.id}
          ref={(m) => {
            tapes.current[i] = m;
          }}
          material={paint('#ffffff', maps[i])}
          onPointerOver={(e) => {
            if (!interactive) return;
            e.stopPropagation();
            setHover(i);
          }}
          onPointerOut={() => setHover((h) => (h === i ? null : h))}
          onClick={(e) => {
            if (!interactive) return;
            e.stopPropagation();
            onPick(s.id);
          }}
        >
          <boxGeometry args={CASE} />
        </mesh>
      ))}
    </group>
  );
}

/** Snow on the TV while a tape loads, and for a beat as you lean back. */
/**
 * The picture tube's opening in the scanned set: a touch left of and above
 * SCREEN (which is where the camera looks), with rounded corners. Measured
 * against the couch view; the snow and the dark tube are cut to it.
 */
const TUBE = { dx: -0.019, dy: 0.003, w: 0.79, h: 0.6, r: 0.11 } as const;

/** A rounded-rectangle mask for the tube's face (white inside, black out). */
function tubeMask() {
  const c = document.createElement('canvas');
  c.width = 158;
  c.height = 120;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff';
  g.beginPath();
  g.roundRect(0, 0, c.width, c.height, TUBE.r * c.height);
  g.fill();
  return new THREE.CanvasTexture(c);
}

export function TvStatic({ play }: { play: MutableRefObject<Play> }) {
  const mask = useMemo(() => tubeMask(), []);
  const darkMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#0b1a2e', alphaMap: mask, alphaTest: 0.5, toneMapped: false }), [mask]);
  const { tex, ctx, img } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 120;
    const g = c.getContext('2d')!;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    return { tex: t, ctx: g, img: g.createImageData(160, 120) };
  }, []);
  const mesh = useRef<THREE.Mesh>(null);
  const dark = useRef<THREE.Mesh>(null);
  const frame = useRef(0);
  useFrame(() => {
    const p = play.current;
    // While you watch, the page is on the screen (drawn over the canvas), so
    // the set behind it shows the dark of the tube, not snow.
    const on = (p.phase === 'loading' && p.t > LOAD.insert) || (p.phase === 'leaving' && p.t < LEAVE_SECONDS * 0.4);
    if (mesh.current) mesh.current.visible = on;
    if (dark.current) dark.current.visible = p.phase === 'watching';
    if (!on || frame.current++ % 2) return;
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.random() * 255;
      d[i] = v * 0.85;
      d[i + 1] = v * 0.92;
      d[i + 2] = v;
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    tex.needsUpdate = true;
  });
  return (
    <>
      <mesh ref={dark} position={[SCREEN[0] + TUBE.dx, SCREEN[1] + TUBE.dy, SCREEN[2] + 0.002]} visible={false} material={darkMat}>
        <planeGeometry args={[TUBE.w, TUBE.h]} />
      </mesh>
      <mesh ref={mesh} position={[SCREEN[0] + TUBE.dx, SCREEN[1] + TUBE.dy, SCREEN[2] + 0.003]} visible={false}>
        <planeGeometry args={[TUBE.w, TUBE.h]} />
        <meshBasicMaterial map={tex} alphaMap={mask} alphaTest={0.5} toneMapped={false} color={new THREE.Color(0.85, 0.85, 0.9)} />
      </mesh>
    </>
  );
}
