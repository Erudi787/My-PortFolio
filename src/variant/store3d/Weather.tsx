'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useScene } from '@/scene-core/scene/useScene';
import FallingShapes, { type FallControl } from '@/scene-core/three/FallingShapes';
import { skyFor } from '@/scene-core/three/sky';
import type { Season } from '@/scene-core/scene/scene-types';
import { mulberry32 } from '../cafe3d/room-data';
import { DISPLAY } from './store-data';

// The weather outside the shop, in two places: over the street, seen on the
// walk-in and the replay, and in the alley behind the shop, seen from the
// couch through the back window. Rain or snow, and in fair weather what the
// season blows past (blossom, fireflies on summer nights, leaves, a few
// flurries). Fog weather closes the far end of the street. Same recipe as the
// cafe's view out of its window (cafe3d/Outside.tsx).

const DRIFT: Record<Season, { color: string; size: number; fall: number; sway: number; nightOnly?: boolean; glow?: boolean }> = {
  spring: { color: '#f6bfd0', size: 0.11, fall: 0.5, sway: 0.7 },
  summer: { color: '#f8e38a', size: 0.12, fall: 0, sway: 0.5, nightOnly: true, glow: true },
  autumn: { color: '#c8642c', size: 0.15, fall: 0.8, sway: 1.1 },
  winter: { color: '#ffffff', size: 0.06, fall: 0.55, sway: 0.3 },
};

interface Volume {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

/** The street the walk-in looks across, in front of the shop; kept tight so the drops land in view. */
const STREET_VOL: Volume = { x0: -8, x1: 8, y0: 0, y1: 6.5, z0: 0.3, z1: 10 };
/** The strip of alley seen through the back window from the couch. */
const ALLEY_VOL: Volume = { x0: -3.4, x1: -0.6, y0: 1.4, y1: 4.6, z0: -10.4, z1: -8.35 };

// On the street nothing falls under the awning over the display window, and
// flakes and drift keep off the walk-in path (`clear`): a point drawn a hand's
// width from the lens swells into a blob, where a near raindrop still reads as rain.
function streetBlocked(x: number, z: number, clear: boolean) {
  const sheltered = x > DISPLAY.x0 - 0.35 && x < DISPLAY.x1 + 0.35 && z < 1.05;
  const onPath = clear && x > -1.9 && x < 0.1 && z > 1.2;
  return sheltered || onPath;
}

function field(v: Volume, n: number, seed: number, blocked?: (x: number, z: number) => boolean) {
  const r = mulberry32(seed);
  const base = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    let x = 0;
    let z = 0;
    do {
      x = v.x0 + r() * (v.x1 - v.x0);
      z = v.z0 + r() * (v.z1 - v.z0);
    } while (blocked?.(x, z));
    base.set([x, v.y0 + r() * (v.y1 - v.y0), z], i * 3);
  }
  return base;
}

/** A soft sprite for points: round for flakes, a leaf-ish ellipse for drift. */
function sprite(leaf: boolean) {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d')!;
  const grad = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = grad;
  x.beginPath();
  if (leaf) x.ellipse(16, 16, 15, 9, 0.5, 0, Math.PI * 2);
  else x.arc(16, 16, 15, 0, Math.PI * 2);
  x.fill();
  return new THREE.CanvasTexture(c);
}

/**
 * Rain, snow and seasonal drift in one volume. Runs only while the camera is
 * on the matching side of the shop front (`outside`), so the street and the
 * alley never both animate.
 */
function Fall({ v, counts, outside, street = false, rainOpacity = 0.55, nightRain = '#b8c4d2' }: { v: Volume; counts: [number, number, number]; outside: boolean; street?: boolean; rainOpacity?: number; nightRain?: string }) {
  const { state } = useScene();
  const stateRef = useRef(state);
  stateRef.current = state;
  const span = v.y1 - v.y0;

  const rainRef = useRef<THREE.LineSegments>(null);
  const snowRef = useRef<THREE.Points>(null);
  const driftRef = useRef<THREE.Points>(null);
  const driftMat = useRef<THREE.PointsMaterial>(null);
  const rainMat = useRef<THREE.LineBasicMaterial>(null);

  // The particle positions are rewritten every frame, so their buffers are
  // marked dynamic: left static, ANGLE on Direct3D stalls the GPU each upload
  // (the rain alone halved the walk-in frame rate on low tier).
  const [nRain, nSnow, nDrift] = counts;
  const rain = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nRain * 6), 3).setUsage(THREE.DynamicDrawUsage));
    return { n: nRain, base: field(v, nRain, 11, street ? (x, z) => streetBlocked(x, z, false) : undefined), g };
  }, [v, nRain, street]);
  const snow = useMemo(() => {
    const base = field(v, nSnow, 13, street ? (x, z) => streetBlocked(x, z, true) : undefined);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3).setUsage(THREE.DynamicDrawUsage));
    return { n: nSnow, base, g, tex: sprite(false) };
  }, [v, nSnow, street]);
  const drift = useMemo(() => {
    const base = field(v, nDrift, 17, street ? (x, z) => streetBlocked(x, z, true) : undefined);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3).setUsage(THREE.DynamicDrawUsage));
    return { n: nDrift, base, g, tex: sprite(true) };
  }, [v, nDrift, street]);

  // Blossom and leaves fall as tumbling shapes; the drift points are for fireflies and flurries.
  const shapes = useMemo(() => field(v, nDrift, 19, street ? (x, z) => streetBlocked(x, z, true) : undefined), [v, nDrift, street]);
  const fallCtl = useRef<FallControl>({ kind: null, dim: 0 });

  useFrame((s, dt) => {
    const st = stateRef.current;
    const sk = skyFor(st);
    const here = (s.camera.position.z > -0.3) === outside;
    const t = s.clock.elapsedTime;
    const wrap = (y: number) => (y < v.y0 ? y + span : y);

    const wet = st.weather === 'rain' || st.weather === 'storm';
    const showRain = wet && here;
    if (rainRef.current) {
      rainRef.current.visible = showRain;
      if (showRain) {
        // Streaks are unlit: dim them after dark, or they glare white.
        rainMat.current?.color.set(sk.night ? nightRain : '#dfe8f2');
        const speed = st.weather === 'storm' ? 20 : 13;
        const slant = st.weather === 'storm' ? 0.22 : 0.08;
        const p = rain.g.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < rain.n; i++) {
          const y = wrap(rain.base[i * 3 + 1] - dt * speed);
          rain.base[i * 3 + 1] = y;
          const x = rain.base[i * 3];
          const z = rain.base[i * 3 + 2];
          p.setXYZ(i * 2, x, y, z);
          p.setXYZ(i * 2 + 1, x - slant, y + 0.42, z);
        }
        p.needsUpdate = true;
      }
    }

    const showSnow = st.weather === 'snow' && here;
    if (snowRef.current) {
      snowRef.current.visible = showSnow;
      if (showSnow) {
        const p = snow.g.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < snow.n; i++) {
          const y = wrap(snow.base[i * 3 + 1] - dt * (0.7 + (i % 5) * 0.14));
          snow.base[i * 3 + 1] = y;
          p.setXYZ(i, snow.base[i * 3] + Math.sin(t * 0.6 + i) * 0.3, y, snow.base[i * 3 + 2] + Math.cos(t * 0.4 + i) * 0.15);
        }
        p.needsUpdate = true;
      }
    }

    const d = DRIFT[st.season];
    const fair = !wet && st.weather !== 'snow';
    const shaped = st.season === 'spring' ? 'blossom' : st.season === 'autumn' ? 'leaves' : null;
    fallCtl.current.kind = fair && here ? shaped : null;
    fallCtl.current.dim = sk.night ? 0.55 : 0;
    const showDrift = fair && here && !shaped && (!d.nightOnly || sk.night);
    if (driftRef.current && driftMat.current) {
      driftRef.current.visible = showDrift;
      if (showDrift) {
        const m = driftMat.current;
        m.color.set(d.color);
        if (sk.night && !d.glow) m.color.multiplyScalar(0.45);
        m.size = d.size;
        const blend = d.glow ? THREE.AdditiveBlending : THREE.NormalBlending;
        if (m.blending !== blend) {
          m.blending = blend;
          m.needsUpdate = true;
        }
        const p = drift.g.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < drift.n; i++) {
          const bx = drift.base[i * 3];
          const bz = drift.base[i * 3 + 2];
          if (d.glow) {
            // Fireflies hang low and wander; they blink by dropping out of view.
            const y = v.y0 + 0.3 + ((drift.base[i * 3 + 1] - v.y0) % Math.min(2.6, span)) + Math.sin(t * 0.7 + i) * 0.35;
            const on = Math.sin(t * 1.3 + i * 2.1) > -0.2;
            p.setXYZ(i, bx + Math.sin(t * 0.4 + i * 1.7) * 0.8, on ? y : -50, bz + Math.cos(t * 0.3 + i) * 0.6);
          } else {
            const y = wrap(drift.base[i * 3 + 1] - dt * d.fall * (0.7 + (i % 5) * 0.12));
            drift.base[i * 3 + 1] = y;
            p.setXYZ(i, bx + Math.sin(t * 0.8 + i) * d.sway, y, bz + Math.cos(t * 0.6 + i * 0.7) * d.sway * 0.4);
          }
        }
        p.needsUpdate = true;
      }
    }
  });

  return (
    <group>
      <lineSegments ref={rainRef} geometry={rain.g} visible={false} frustumCulled={false}>
        <lineBasicMaterial ref={rainMat} color="#dfe8f2" transparent opacity={rainOpacity} depthWrite={false} />
      </lineSegments>
      <points ref={snowRef} geometry={snow.g} visible={false} frustumCulled={false}>
        <pointsMaterial map={snow.tex} color="#ffffff" size={0.07} sizeAttenuation transparent opacity={0.9} alphaTest={0.02} depthWrite={false} />
      </points>
      <points ref={driftRef} geometry={drift.g} visible={false} frustumCulled={false}>
        <pointsMaterial ref={driftMat} map={drift.tex} size={0.12} sizeAttenuation transparent alphaTest={0.02} depthWrite={false} />
      </points>
      <FallingShapes base={shapes} y0={v.y0} span={span} size={0.14} fall={0.55} sway={0.8} control={fallCtl} />
    </group>
  );
}

export default function Weather({ dense = true }: { dense?: boolean }) {
  const { state } = useScene();
  const stateRef = useRef(state);
  stateRef.current = state;
  const scene = useThree((s) => s.scene);
  const tmp = useMemo(() => new THREE.Color(), []);
  const tmp2 = useMemo(() => new THREE.Color(), []);

  // Fog only in fog weather: a scene fog costs about 5 fps on the walk-in on an
  // iGPU even when pushed out of reach, and rain or snow barely show it over an
  // 8 m street. It stays attached inside the shop (pushed out of reach there),
  // so it compiles in or out only when the weather turns to or from fog.
  const fog = useMemo(() => new THREE.Fog('#8a929c', 400, 5000), []);
  const foggy = state.weather === 'fog';
  useEffect(() => {
    scene.fog = foggy ? fog : null;
    return () => {
      scene.fog = null;
    };
  }, [scene, fog, foggy]);

  useFrame((s, dt) => {
    if (scene.fog !== fog) return;
    const sk = skyFor(stateRef.current);
    const k = 1 - Math.pow(0.002, Math.min(dt, 0.1));
    // 1 on the street, easing to 0 a metre past the door, so the haze lifts as you walk in.
    const o = THREE.MathUtils.clamp((s.camera.position.z + 1) / 3, 0, 1);
    // Haze: grey-blue by day, near black at night. Fog weather (haze 0.7) greys
    // the facade from the kerb (about 1-18 m).
    fog.color.lerp(tmp.set(sk.night ? '#141821' : '#a4abb3').lerp(tmp2.set(sk.bottom), 0.25), k);
    const clearness = 1 - sk.haze;
    const near = THREE.MathUtils.lerp(400, 30 * clearness ** 3, o);
    const far = THREE.MathUtils.lerp(5000, 160 * clearness ** 1.8, o);
    fog.near += (near - fog.near) * k;
    fog.far += (far - fog.far) * k;
  });

  return (
    <>
      <Fall v={STREET_VOL} counts={dense ? [2000, 1400, 700] : [1100, 800, 400]} outside street />
      <Fall v={ALLEY_VOL} counts={dense ? [300, 320, 110] : [200, 200, 70]} outside={false} rainOpacity={0.3} nightRain="#6f7a88" />
    </>
  );
}
