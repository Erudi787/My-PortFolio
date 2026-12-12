'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useScene } from '@/scene-core/scene/useScene';
import FallingShapes, { type FallControl } from '@/scene-core/three/FallingShapes';
import { skyFor } from '@/scene-core/three/sky';
import type { Season } from '@/scene-core/scene/scene-types';
import { mulberry32, ROOM } from './room-data';
import SakuraTree from './SakuraTree';

// What drifts past the glass in each season, in fair weather: blossom in
// spring, fireflies on summer nights, leaves in autumn, a few flurries in winter.
const DRIFT: Record<Season, { color: string; size: number; fall: number; sway: number; nightOnly?: boolean; glow?: boolean }> = {
  spring: { color: '#f6bfd0', size: 0.2, fall: 0.55, sway: 0.9 },
  summer: { color: '#f8e38a', size: 0.22, fall: 0, sway: 0.5, nightOnly: true, glow: true },
  autumn: { color: '#d4692c', size: 0.28, fall: 0.85, sway: 1.3 },
  winter: { color: '#ffffff', size: 0.1, fall: 0.6, sway: 0.3 },
};
const METEORS = 4;
/** The land across the valley through the year: fresh green, deep green, ochre, bare winter brown. */
/** Clouds drift to +x and come round again from -x, out past the widest view. */
const CLOUD_WRAP = 70;
const LAND: Record<Season, string> = { spring: '#6f9a5a', summer: '#4f7d45', autumn: '#9a8a4e', winter: '#857c70' };

const lerpColor = (c: THREE.Color, hex: string, grey: number, dim: number, k: number) => {
  const target = new THREE.Color(hex).lerp(new THREE.Color('#8a929c'), grey).multiplyScalar(1 - dim);
  c.lerp(target, k);
};

// Everything seen through the window: gradient sky, sun or moon, stars, clouds,
// hills, and rain or snow. Driven by the scene state, eased so a change in the
// dial fades instead of snapping.
// Weather falls behind the window and around the doorstep, never inside the cafe.
// Positions are local to the window group (world z = local z - 8).
function dropletSpot(r: () => number): [number, number, number] {
  for (;;) {
    const x = (r() - 0.5) * 36;
    const z = -29 + r() * 47; // world -34.5 .. 12.5
    const insideRoom = Math.abs(x) < ROOM.width / 2 + 0.2 && z > -0.4 && z < ROOM.depth + 0.3;
    if (!insideRoom) return [x, r() * 14, z];
  }
}

export default function Outside() {
  const { state } = useScene();
  const sky = skyFor(state);
  const skyRef = useRef(sky);
  skyRef.current = sky;
  const flash = useRef({ next: 3, level: 0 });

  const uniforms = useMemo(
    () => ({ top: { value: new THREE.Color('#bfe3f5') }, bottom: { value: new THREE.Color('#f8dfe8') } }),
    [],
  );
  const bodyRef = useRef<THREE.Mesh>(null);
  const starsRef = useRef<THREE.Points>(null);
  const cloudsRef = useRef<THREE.Group>(null);
  const hillsRef = useRef<THREE.Group>(null);
  const rainRef = useRef<THREE.LineSegments>(null);
  const snowRef = useRef<THREE.Points>(null);

  // Fair-weather cumulus: a row of puffs, heaped in the middle, on a flat
  // base, lit from above and shaded underneath. A few shapes, from seeds.
  const cloudTex = useMemo(
    () =>
      [5, 17, 29].map((seed) => {
        const r = mulberry32(seed);
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 128;
        const g = c.getContext('2d')!;
        const base = 108;
        const puffs: [number, number, number][] = [];
        const n = 6 + Math.floor(r() * 3);
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n;
          const x = 30 + t * 196 + (r() - 0.5) * 14;
          const rad = 16 + Math.sin(t * Math.PI) * (18 + r() * 12);
          puffs.push([x, base - rad * (0.45 + r() * 0.25), rad]);
        }
        g.filter = 'blur(2px)';
        // Shade first (offset down), then the lit body over it.
        for (const [shade, dy] of [['#97a3b2', 7], ['#ffffff', 0]] as const) {
          for (const [x, y, rad] of puffs) {
            const grad = g.createRadialGradient(x - rad * 0.2, y - rad * 0.35 + dy, rad * 0.1, x, y + dy, rad);
            grad.addColorStop(0, shade === '#ffffff' ? '#ffffff' : shade);
            grad.addColorStop(1, shade === '#ffffff' ? '#e4e9ef' : shade);
            g.fillStyle = grad;
            g.beginPath();
            g.arc(x, y + dy, rad, 0, Math.PI * 2);
            g.fill();
          }
        }
        // The flat base: faded out below it, not cut.
        g.filter = 'none';
        g.globalCompositeOperation = 'destination-out';
        const cut = g.createLinearGradient(0, base - 6, 0, base + 10);
        cut.addColorStop(0, 'rgba(0,0,0,0)');
        cut.addColorStop(1, 'rgba(0,0,0,1)');
        g.fillStyle = cut;
        g.fillRect(0, base - 6, 256, 128);
        g.globalCompositeOperation = 'source-over';
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      }),
    [],
  );

  const stars = useMemo(() => {
    const r = mulberry32(7);
    const pos = new Float32Array(400 * 3);
    for (let i = 0; i < 400; i++) {
      const a = r() * Math.PI * 2;
      const y = 0.15 + r() * 0.85;
      const rad = Math.sqrt(1 - y * y);
      pos.set([Math.cos(a) * rad * 80, y * 80, Math.sin(a) * rad * 80 - 20], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  const hills = useMemo(() => {
    const mk = (seed: number, base: number, amp: number) => {
      const r = mulberry32(seed);
      const s = new THREE.Shape();
      s.moveTo(-70, -10);
      for (let x = -70; x <= 70; x += 7) s.lineTo(x, base + r() * amp);
      s.lineTo(70, -10);
      return new THREE.ShapeGeometry(s);
    };
    return [mk(3, 1, 7), mk(9, 0, 5)];
  }, []);

  const rain = useMemo(() => {
    const n = 900;
    const r = mulberry32(11);
    const base = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) base.set(dropletSpot(r), i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    return { n, base, g };
  }, []);
  const snow = useMemo(() => {
    const n = 700;
    const r = mulberry32(13);
    const base = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) base.set(dropletSpot(r), i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
    return { n, base, g };
  }, []);

  // Seasonal drift: one set of points, recoloured per season (fireflies glow).
  const driftRef = useRef<THREE.Points>(null);
  const driftMat = useRef<THREE.PointsMaterial>(null);
  const drift = useMemo(() => {
    const n = 260;
    const r = mulberry32(17);
    const base = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) base.set(dropletSpot(r), i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const x = c.getContext('2d')!;
    const grad = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.85)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = grad;
    x.beginPath();
    x.ellipse(16, 16, 15, 9, 0.5, 0, Math.PI * 2); // a petal or leaf, more than a dot
    x.fill();
    return { n, base, g, tex: new THREE.CanvasTexture(c) };
  }, []);

  // Blossom and leaves fall as tumbling shapes; the points above are for fireflies and flurries.
  const shapes = useMemo(() => {
    const r = mulberry32(19);
    const base = new Float32Array(220 * 3);
    for (let i = 0; i < 220; i++) base.set(dropletSpot(r), i * 3);
    return base;
  }, []);
  const fallCtl = useRef<FallControl>({ kind: null, dim: 0 });

  // Meteors: a few streaks crossing the night sky, head bright, tail fading.
  const meteorRef = useRef<THREE.LineSegments>(null);
  const meteor = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(METEORS * 6), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(METEORS * 6), 3));
    const st = Array.from({ length: METEORS }, (_, i) => ({ t: -i * 1.3, life: 0.9, x: 0, y: 0, dx: 0, dy: 0 }));
    return { g, st };
  }, []);

  const bodyMat = useRef<THREE.MeshBasicMaterial>(null);
  const hillMats = useRef<THREE.MeshBasicMaterial[]>([]);
  const cloudMats = useRef<THREE.SpriteMaterial[]>([]);

  useFrame((s, dt) => {
    const sk = skyRef.current;
    const k = 1 - Math.pow(0.001, dt); // ~ eased per-frame blend
    lerpColor(uniforms.top.value, sk.top, sk.grey, sk.dim, k);
    lerpColor(uniforms.bottom.value, sk.bottom, sk.grey, sk.dim, k);

    // Lightning for storms: a brief brightening of the sky.
    const f = flash.current;
    if (state.weather === 'storm') {
      f.next -= dt;
      if (f.next <= 0) {
        f.level = 1;
        f.next = 6 + Math.random() * 10;
      }
    }
    f.level *= Math.pow(0.02, dt);
    if (f.level > 0.02) {
      uniforms.top.value.lerp(new THREE.Color('#ffffff'), f.level * 0.5);
      uniforms.bottom.value.lerp(new THREE.Color('#ffffff'), f.level * 0.5);
    }

    if (bodyRef.current && bodyMat.current) {
      bodyMat.current.color.set(sk.night ? '#fffdf2' : '#fff1c2');
      bodyMat.current.opacity += (sk.body - bodyMat.current.opacity) * k;
      const t = s.clock.elapsedTime;
      // Both in the window from the table: the sun to the right, the moon a little left of it, clear of the tree.
      bodyRef.current.position.set(sk.night ? 6 : 10, sk.night ? 15 : 12, -45);
      bodyRef.current.scale.setScalar(1 + Math.sin(t * 0.3) * 0.01);
    }
    if (starsRef.current) {
      const m = starsRef.current.material as THREE.PointsMaterial;
      m.opacity += ((sk.starry ? 0.9 : 0) - m.opacity) * k;
    }
    // The hills are land, coloured by the season (as the tree is), and fade
    // toward the sky with distance (the far ridge most): not shaded from the sky.
    hillMats.current.forEach((m, i) => {
      if (!m) return;
      const c = new THREE.Color(LAND[state.season]).lerp(new THREE.Color(sk.bottom), [0.4, 0.22, 0.1][i] ?? 0.1);
      if (sk.night) c.multiplyScalar(0.22 - i * 0.03);
      c.lerp(new THREE.Color('#7d8790'), sk.grey * 0.5);
      m.color.lerp(c.multiplyScalar(1 - sk.dim), k);
    });
    cloudMats.current.forEach((m, i) => {
      if (!m) return;
      // Eased toward the weather's cover, then faded at the ends of the loop
      // (close to the window you can see far enough out to catch the wrap).
      const cover = (m.userData.cover ?? m.opacity) as number;
      m.userData.cover = cover + (sk.cloud * (sk.night ? 0.5 : 1) - cover) * k;
      const x = cloudsRef.current?.children[i]?.position.x ?? 0;
      m.opacity = m.userData.cover * Math.min(Math.max((CLOUD_WRAP - Math.abs(x)) / 14, 0), 1);
      // Off-white by day, so the clouds stay under the bloom and keep their shading.
      const c = new THREE.Color('#e6e9ee').lerp(new THREE.Color('#4d5662'), state.weather === 'storm' ? 0.8 : sk.grey * 0.6);
      if (sk.night) c.multiplyScalar(0.4);
      m.color.lerp(c, k);
    });
    if (cloudsRef.current) {
      // Drifting across the window on the wind, left to right, and round again
      // from out of sight on the left (each crosses the view in half a minute or so).
      cloudsRef.current.children.forEach((c, i) => {
        c.position.x += dt * (0.8 + (i % 3) * 0.25);
        if (c.position.x > CLOUD_WRAP) c.position.x = -CLOUD_WRAP;
      });
    }

    // Rain: streaks falling and slanting.
    const showRain = state.weather === 'rain' || state.weather === 'storm';
    if (rainRef.current) {
      rainRef.current.visible = showRain;
      if (showRain) {
        const speed = state.weather === 'storm' ? 22 : 15;
        const p = rain.g.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < rain.n; i++) {
          let y = rain.base[i * 3 + 1] - dt * speed;
          if (y < -1) y += 15;
          rain.base[i * 3 + 1] = y;
          const x = rain.base[i * 3];
          const z = rain.base[i * 3 + 2];
          p.setXYZ(i * 2, x, y, z);
          p.setXYZ(i * 2 + 1, x - 0.12, y + 0.5, z);
        }
        p.needsUpdate = true;
      }
    }
    // Seasonal drift past the window, in fair weather.
    const d = DRIFT[state.season];
    const fair = state.weather !== 'rain' && state.weather !== 'storm' && state.weather !== 'snow';
    const shaped = state.season === 'spring' ? 'blossom' : state.season === 'autumn' ? 'leaves' : null;
    fallCtl.current.kind = fair ? shaped : null;
    fallCtl.current.dim = sk.night ? 0.55 : 0;
    const showDrift = fair && !shaped && (!d.nightOnly || sk.night);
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
        const t = s.clock.elapsedTime;
        for (let i = 0; i < drift.n; i++) {
          const bx = drift.base[i * 3];
          const bz = drift.base[i * 3 + 2];
          if (d.glow) {
            // Fireflies hang low and wander; they blink by dropping out of view.
            const y = 0.3 + (drift.base[i * 3 + 1] % 3.5) + Math.sin(t * 0.7 + i) * 0.4;
            const on = Math.sin(t * 1.3 + i * 2.1) > -0.2;
            p.setXYZ(i, bx + Math.sin(t * 0.4 + i * 1.7) * 0.8, on ? y : -50, bz + Math.cos(t * 0.3 + i) * 0.6);
          } else {
            let y = drift.base[i * 3 + 1] - dt * d.fall * (0.7 + (i % 5) * 0.12);
            if (y < -1) y += 15;
            drift.base[i * 3 + 1] = y;
            p.setXYZ(i, bx + Math.sin(t * 0.8 + i) * d.sway, y, bz + Math.cos(t * 0.6 + i * 0.7) * d.sway * 0.4);
          }
        }
        p.needsUpdate = true;
      }
    }

    // Meteors on clear nights when chosen.
    const showMeteors = state.weather === 'meteors' && sk.night;
    if (meteorRef.current) {
      meteorRef.current.visible = showMeteors;
      if (showMeteors) {
        const pos = meteor.g.attributes.position as THREE.BufferAttribute;
        const col = meteor.g.attributes.color as THREE.BufferAttribute;
        meteor.st.forEach((m, i) => {
          m.t += dt;
          if (m.t > m.life + 1.5 + (i % 3)) {
            // A new streak, high up, heading down and across.
            m.t = 0;
            m.life = 0.6 + Math.random() * 0.5;
            m.x = -40 + Math.random() * 80;
            m.y = 22 + Math.random() * 18;
            const a = -0.35 - Math.random() * 0.35;
            const dir = Math.random() < 0.5 ? -1 : 1;
            m.dx = Math.cos(a) * 55 * dir;
            m.dy = Math.sin(a) * 55;
          }
          const k = Math.min(Math.max(m.t / m.life, 0), 1);
          const lit = m.t >= 0 && m.t <= m.life ? Math.sin(k * Math.PI) : 0;
          const hx = m.x + m.dx * m.t;
          const hy = m.y + m.dy * m.t;
          pos.setXYZ(i * 2, hx, hy, -60);
          pos.setXYZ(i * 2 + 1, hx - m.dx * 0.12, hy - m.dy * 0.12, -60);
          col.setXYZ(i * 2, lit, lit, lit * 0.95);
          col.setXYZ(i * 2 + 1, 0, 0, 0);
        });
        pos.needsUpdate = true;
        col.needsUpdate = true;
      }
    }

    // Snow: slow drifting points.
    const showSnow = state.weather === 'snow';
    if (snowRef.current) {
      snowRef.current.visible = showSnow;
      if (showSnow) {
        const p = snow.g.attributes.position as THREE.BufferAttribute;
        const t = s.clock.elapsedTime;
        for (let i = 0; i < snow.n; i++) {
          let y = snow.base[i * 3 + 1] - dt * (0.8 + (i % 5) * 0.15);
          if (y < -1) y += 15;
          snow.base[i * 3 + 1] = y;
          p.setXYZ(i, snow.base[i * 3] + Math.sin(t * 0.6 + i) * 0.3, y, snow.base[i * 3 + 2]);
        }
        p.needsUpdate = true;
      }
    }
  });

  return (
    <group position={[0, 0, ROOM.windowZ]}>
      {/* Sky dome */}
      <mesh position={[0, 0, 30]} renderOrder={-10}>
        <sphereGeometry args={[90, 24, 16]} />
        <shaderMaterial
          side={THREE.BackSide}
          depthWrite={false}
          uniforms={uniforms}
          vertexShader={'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }'}
          fragmentShader={'uniform vec3 top; uniform vec3 bottom; varying float h; void main(){ gl_FragColor = vec4(mix(bottom, top, smoothstep(-0.05, 0.4, h)), 1.0); }'}
        />
      </mesh>
      <points ref={starsRef} geometry={stars} position={[0, 0, 30]}>
        <pointsMaterial color="#ffffff" size={0.35} sizeAttenuation transparent opacity={0} depthWrite={false} />
      </points>
      <mesh ref={bodyRef}>
        <circleGeometry args={[4.2, 32]} />
        <meshBasicMaterial ref={bodyMat} transparent opacity={1} depthWrite={false} />
      </mesh>
      <group ref={cloudsRef}>
        {[
          [-13, 13.5, -40, 15],
          [3, 17, -42, 18],
          [15, 11, -38, 12],
          [-30, 15, -44, 18],
          [30, 14.5, -44, 16],
          [-3, 9.5, -38, 10],
          [44, 12, -42, 15],
        ].map(([x, y, z, sc], i) => (
          <sprite key={i} position={[x, y, z]} scale={[sc, sc * 0.5, 1]}>
            <spriteMaterial
              ref={(m) => {
                if (m) cloudMats.current[i] = m;
              }}
              map={cloudTex[i % cloudTex.length]}
              transparent
              opacity={0.8}
              depthWrite={false}
            />
          </sprite>
        ))}
      </group>
      <group ref={hillsRef}>
        {hills.map((g, i) => (
          <mesh key={i} geometry={g} position={[0, -1.5, -26 + i * 9]}>
            <meshBasicMaterial
              ref={(m) => {
                if (m) hillMats.current[i] = m;
              }}
              color="#6b7b88"
            />
          </mesh>
        ))}
      </group>
      {/* across the street, to the left of the view from the window table */}
      <SakuraTree position={[-2.3, -0.9, -5.5]} />
      <lineSegments ref={rainRef} geometry={rain.g} visible={false} frustumCulled={false}>
        <lineBasicMaterial color="#dfeaff" transparent opacity={0.45} />
      </lineSegments>
      <points ref={driftRef} geometry={drift.g} visible={false} frustumCulled={false}>
        <pointsMaterial ref={driftMat} map={drift.tex} size={0.2} sizeAttenuation transparent alphaTest={0.02} depthWrite={false} />
      </points>
      <FallingShapes base={shapes} y0={-1} span={15} size={0.24} fall={0.6} sway={1} control={fallCtl} />
      <lineSegments ref={meteorRef} geometry={meteor.g} visible={false} frustumCulled={false}>
        <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} />
      </lineSegments>
      <points ref={snowRef} geometry={snow.g} visible={false} frustumCulled={false}>
        <pointsMaterial color="#ffffff" size={0.14} sizeAttenuation transparent opacity={0.9} depthWrite={false} />
      </points>
    </group>
  );
}
