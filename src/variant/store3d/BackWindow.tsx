'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useScene } from '@/scene-core/scene/useScene';
import { skyFor } from '@/scene-core/three/sky';
import { ALLEY_WALL_Z, BACK_WINDOW, SHOP } from './store-data';
import { frostGlass, rainGlass } from './store-textures';
import { useSurface } from './surfaces';
import { TBox, TCyl } from './paint';

// The back window: four small panes over the TV, onto the alley behind the
// shop. From the couch it is the one place the weather shows: rain and snow
// fall in the alley (see Weather), beads run down the glass in the wet, frost
// creeps in from the corners when it snows (a little on any winter night), fog
// greys the building opposite, and its one window is lit after dark.

const FRAME = '#e3d6b8';

export default function BackWindow() {
  const { state } = useScene();
  const stateRef = useRef(state);
  stateRef.current = state;
  const { x0, x1, y0, y1 } = BACK_WINDOW;
  const w = x1 - x0;
  const h = y1 - y0;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const wall = -SHOP.depth; // inner face of the back wall

  const T = useMemo(() => {
    const rain = rainGlass();
    rain.repeat.set(2.2, 1.3);
    return { rain, frost: frostGlass() };
  }, []);
  const glass = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#cfdde0',
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
      }),
    [],
  );
  const beads = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: T.rain,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    [T.rain],
  );
  const frost = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: T.frost,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    [T.frost],
  );
  const haze = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#a4abb3',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    [],
  );
  const lit = useMemo(() => new THREE.MeshBasicMaterial({ color: '#2a2f38' }), []);
  const brick = useSurface('brick', [1, 1], { color: '#b9a898' });
  const tmp = useMemo(() => new THREE.Color(), []);
  const alley = useRef<THREE.Group>(null);
  const overlays = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((s, dt) => {
    // The alley is behind the shop: from the street it is neither seen nor drawn.
    const inside = s.camera.position.z < -0.3;
    if (alley.current) alley.current.visible = inside;
    if (!inside) return;
    const st = stateRef.current;
    const sk = skyFor(st);
    const k = 1 - Math.pow(0.002, Math.min(dt, 0.1));
    const wet = st.weather === 'rain' || st.weather === 'storm';
    // Glass, beads and frost are unlit, so they take the light of the hour:
    // bright by day, a dim blue-grey at night (else they glow in the dark).
    const shade = sk.night ? '#4a5260' : '#ffffff';
    beads.opacity += ((wet ? 0.55 : 0) - beads.opacity) * k;
    beads.color.lerp(tmp.set(shade), k);
    if (wet) T.rain.offset.y = (T.rain.offset.y + dt * 0.035) % 1;
    const frosty = st.weather === 'snow' ? 0.85 : st.season === 'winter' && sk.night ? 0.5 : 0;
    frost.opacity += (frosty - frost.opacity) * k;
    frost.color.lerp(tmp.set(shade), k);
    haze.opacity += (sk.haze * 0.75 - haze.opacity) * k;
    haze.color.lerp(tmp.set(sk.night ? '#1b1f28' : '#b4bac1'), k);
    lit.color.lerp(tmp.set(sk.night ? '#e0a868' : '#3a4048'), k);
    // Skip the see-through layers while they are clear.
    overlays.current.forEach((m) => {
      if (m) {
        m.visible = (m.material as THREE.MeshBasicMaterial).opacity > 0.005;
      }
    });
  });

  const bar = 0.035;
  return (
    <group>
      {/* Frame and glazing bars, flush with the plaster */}
      <TBox p={[cx, y1 + bar / 2, wall + 0.015]} s={[w + bar * 2, bar, 0.05]} c={FRAME} />
      <TBox p={[cx, y0 - bar / 2, wall + 0.03]} s={[w + bar * 4, bar * 1.4, 0.09]} c={FRAME} />
      {[x0 - bar / 2, x1 + bar / 2].map((x) => (
        <TBox key={x} p={[x, cy, wall + 0.015]} s={[bar, h, 0.05]} c={FRAME} />
      ))}
      <TBox p={[cx, cy, wall - 0.1]} s={[0.022, h, 0.03]} c={FRAME} />
      <TBox p={[cx, cy, wall - 0.1]} s={[w, 0.022, 0.03]} c={FRAME} />
      {/* Glass, rain beads on its outside, frost on its inside */}
      <mesh ref={(m) => void (overlays.current[0] = m)} position={[cx, cy, wall - 0.125]} material={beads} renderOrder={2}>
        <planeGeometry args={[w, h]} />
      </mesh>
      <mesh position={[cx, cy, wall - 0.1]} material={glass} renderOrder={3}>
        <planeGeometry args={[w, h]} />
      </mesh>
      <mesh ref={(m) => void (overlays.current[1] = m)} position={[cx, cy, wall - 0.075]} material={frost} renderOrder={4}>
        <planeGeometry args={[w, h]} />
      </mesh>

      {/* The alley: haze, then the back of the building opposite */}
      <group ref={alley}>
        <mesh ref={(m) => void (overlays.current[2] = m)} position={[cx, 2.6, (wall - 0.2 + ALLEY_WALL_Z) / 2]} material={haze} renderOrder={1}>
          <planeGeometry args={[5, 4]} />
        </mesh>
        <TBox p={[-1.5, 1.5, ALLEY_WALL_Z - 0.1]} s={[7, 3.0, 0.2]} mat={brick} tile={1.1} />
        <TBox p={[-1.5, 3.04, ALLEY_WALL_Z + 0.02]} s={[7.1, 0.08, 0.28]} c="#8f8478" />
        {/* Its one window, lit after dark, a curtain half drawn across it */}
        <TBox p={[-2.55, 2.6, ALLEY_WALL_Z + 0.02]} s={[0.44, 0.56, 0.04]} c="#5b4a3c" />
        <mesh position={[-2.55, 2.6, ALLEY_WALL_Z + 0.045]} material={lit}>
          <planeGeometry args={[0.36, 0.48]} />
        </mesh>
        <TBox p={[-2.64, 2.6, ALLEY_WALL_Z + 0.05]} s={[0.17, 0.48, 0.01]} c="#7a4a3e" />
        <TBox p={[-2.55, 2.6, ALLEY_WALL_Z + 0.055]} s={[0.02, 0.48, 0.012]} c="#5b4a3c" />
        {/* A drainpipe down the wall */}
        <TCyl p={[-1.15, 1.5, ALLEY_WALL_Z + 0.08]} args={[0.035, 0.035, 3.0, 10]} c="#3d4a47" />
      </group>
    </group>
  );
}
