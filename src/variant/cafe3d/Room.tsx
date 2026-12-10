'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MeshReflectorMaterial, RoundedBox, SpotLight } from '@react-three/drei';
import * as THREE from 'three';
import { useScene } from '@/scene-core/scene/useScene';
import type { Tier } from '@/scene-core/three/capability';
import { skyFor } from '@/scene-core/three/sky';
import { ambience } from '@/scene-core/audio/AmbienceEngine';
import { vocab } from '@/variant/vocab';
import { Cup, EspressoBar } from './Espresso';
import PastryCase from './PastryCase';
import { Barista, Reader } from './People';
import Prop, { MODELS } from './Prop';
import { usePbr } from './pbr';
import { ARCADE, ARCADE_SCREEN, mulberry32, ROOM, SEAT_TABLE } from './room-data';
import { arcadeScreen, beanBag, chalkboard, cloth, menuBoard, plaster, print, spine, woodDark, woodWarm } from './textures';


const CREAM = '#efe4cc';
const FLOOR_REPEAT: [number, number] = [2, 6];
const WALL_REPEAT: [number, number] = [4, 1.5];
const VELVET_REPEAT: [number, number] = [3, 1];
const BEAM_REPEAT: [number, number] = [4, 0.3];

interface BoxProps {
  p: [number, number, number];
  s: [number, number, number];
  c?: string;
  map?: THREE.Texture;
  r?: number;
  m?: number;
  cast?: boolean;
  recv?: boolean;
}

function Box({ p, s, c = '#ffffff', map, r = 0.75, m = 0, cast = false, recv = false }: BoxProps) {
  return (
    <mesh position={p} castShadow={cast} receiveShadow={recv}>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} map={map} roughness={r} metalness={m} />
    </mesh>
  );
}

// Many small objects as one draw call, each with its own transform and tint.
function Instances({
  geometry,
  items,
  map,
}: {
  geometry: THREE.BufferGeometry;
  items: { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; color: THREE.Color }[];
  map?: THREE.Texture;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new THREE.Object3D();
    items.forEach((it, i) => {
      o.position.set(it.x, it.y, it.z);
      o.scale.set(it.sx, it.sy, it.sz);
      o.rotation.set(0, it.ry, 0);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, it.color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, items.length]} castShadow={false}>
      <meshStandardMaterial map={map} roughness={0.55} />
    </instancedMesh>
  );
}

// Light shafts from the window: crossed, additive, soft-edged planes. Strength
// follows the sky (bright and hazy on clear days and fog, faint at night).
function shaftStrength(night: boolean, weather: string) {
  if (night) return 0.025;
  switch (weather) {
    case 'clear': return 0.13;
    case 'fog': return 0.15;
    case 'cloudy': return 0.06;
    case 'snow': return 0.08;
    case 'rain': return 0.07;
    default: return 0.03;
  }
}

function Shafts({ z, top, run, drop, spread, cx = 0 }: { z: number; top: number; run: number; drop: number; spread: number; cx?: number }) {
  const { state } = useScene();
  const stateRef = useRef(state);
  stateRef.current = state;
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 256;
    const g = c.getContext('2d')!;
    const img = g.createImageData(64, 256);
    for (let y = 0; y < 256; y++) {
      const along = Math.sin((y / 255) * Math.PI) * (1 - y / 360); // fade at both ends, stronger near the window
      for (let x = 0; x < 64; x++) {
        const across = Math.pow(Math.sin((x / 63) * Math.PI), 1.6);
        const a = Math.max(0, along * across);
        const i = (y * 64 + x) * 4;
        img.data[i] = 255;
        img.data[i + 1] = 236;
        img.data[i + 2] = 200;
        img.data[i + 3] = Math.round(a * 255);
      }
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [tex],
  );
  useFrame((_, dt) => {
    const st = stateRef.current;
    const target = shaftStrength(skyFor(st).night, st.weather);
    mat.opacity += (target - mat.opacity) * (1 - Math.pow(0.01, dt));
  });
  const len = Math.hypot(run, drop);
  const phi = Math.atan2(run / len, -drop / len);
  const xs = [-1, -0.5, 0, 0.5, 1].map((f) => cx + f * spread);
  return (
    <group>
      {xs.map((x, i) => (
        <group key={x} position={[x, top - drop / 2, z + run / 2]} rotation={[phi, (i - 2) * 0.05, 0]}>
          {[0, Math.PI / 2].map((r) => (
            <mesh key={r} rotation={[0, r, 0]} renderOrder={5}>
              <planeGeometry args={[0.85, len]} />
              <primitive object={mat} attach="material" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

// The way in: two door leaves that swing out onto the street, the street outside, an
// awning and a sign. The street is wet-looking stone lit by the light spilling out.
function Doorstep({ doorRef, z }: { doorRef: React.MutableRefObject<number>; z: number }) {
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const sign = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#3b2415';
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#d9ab3d';
    g.lineWidth = 4;
    g.strokeRect(8, 8, 496, 112);
    g.fillStyle = '#f1d9a0';
    g.font = '600 50px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(vocab.place.toUpperCase(), 256, 66);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useFrame(() => {
    const a = doorRef.current * Math.PI * 0.96;
    // Outward onto the street, so the open leaves sit flat against the facade.
    if (left.current) left.current.rotation.y = -a;
    if (right.current) right.current.rotation.y = a;
  });
  // The visit starts right at this door, so it carries a little detail:
  // glass lit warm from inside, brass pull bars and a hanging "Open" sign.
  const openSign = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#f3e6c8';
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = '#7a2f24';
    g.lineWidth = 6;
    g.strokeRect(10, 10, 236, 108);
    g.fillStyle = '#7a2f24';
    g.font = 'italic 600 62px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('Open', 128, 68);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const leaf = (sign: boolean) => (
    <>
      <Box p={[0.6, 1.25, 0]} s={[1.2, 2.5, 0.07]} c="#4a2e1c" r={0.55} cast />
      <mesh position={[0.6, 1.5, 0.04]}>
        <planeGeometry args={[0.8, 1.2]} />
        <meshStandardMaterial color="#e9b977" emissive="#ffb766" emissiveIntensity={0.55} roughness={0.08} metalness={0.1} />
      </mesh>
      {/* Glazing bar and kick plate */}
      <Box p={[0.6, 1.5, 0.05]} s={[0.04, 1.2, 0.02]} c="#3a2416" r={0.5} />
      <Box p={[0.6, 0.18, 0.045]} s={[1.0, 0.22, 0.01]} c="#b08a4a" r={0.3} m={0.8} />
      {/* Brass pull bar near the meeting edge */}
      <mesh position={[1.05, 1.1, 0.11]}>
        <cylinderGeometry args={[0.016, 0.016, 0.55, 10]} />
        <meshStandardMaterial color="#c9a25a" metalness={0.9} roughness={0.25} />
      </mesh>
      {[0.85, 1.35].map((y) => (
        <Box key={y} p={[1.05, y, 0.075]} s={[0.025, 0.025, 0.07]} c="#c9a25a" r={0.25} m={0.9} />
      ))}
      {sign && (
        <group position={[0.6, 1.62, 0.07]} rotation={[0, 0, -0.04]}>
          <mesh position={[0, 0.2, 0]}>
            <boxGeometry args={[0.005, 0.18, 0.005]} />
            <meshStandardMaterial color="#2a1a0e" />
          </mesh>
          <mesh>
            <planeGeometry args={[0.44, 0.22]} />
            <meshStandardMaterial map={openSign} roughness={0.7} />
          </mesh>
        </group>
      )}
    </>
  );
  return (
    <group>
      <group ref={left} position={[-1.2, 0, z + 0.2]}>{leaf(true)}</group>
      <group ref={right} position={[1.2, 0, z + 0.2]} scale={[-1, 1, 1]}>{leaf(false)}</group>
      {/* Street and facade */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, z + 22]}>
        <planeGeometry args={[90, 44]} />
        <meshStandardMaterial color="#4b4640" roughness={0.3} metalness={0.08} />
      </mesh>
      {[-1, 1].map((s) => (
        <Box key={s} p={[s * (ROOM.width / 2 + 18), 2.4, z + 0.05]} s={[36, 4.8, 0.3]} c="#2c231d" r={0.9} />
      ))}
      <Box p={[0, ROOM.height + 0.6, z + 0.05]} s={[ROOM.width + 0.4, 1.2, 0.3]} c="#2c231d" r={0.9} />
      <Box p={[0, 2.75, z + 0.95]} s={[3.2, 0.09, 1.7]} c="#7a2f24" r={0.8} cast />
      <mesh position={[0, 3.25, z + 0.2]}>
        <planeGeometry args={[2.6, 0.65]} />
        <meshStandardMaterial map={sign} roughness={0.6} emissiveMap={sign} emissive="#ffffff" emissiveIntensity={0.35} />
      </mesh>
      <pointLight position={[0, 1.9, z + 1.2]} color="#ffc98a" intensity={14} distance={5} decay={1.6} />
    </group>
  );
}

function Lamp({ x = 0, z, lightRef, lit = true }: { x?: number; z: number; lightRef: (l: THREE.SpotLight | null) => void; lit?: boolean }) {
  return (
    <group position={[x, ROOM.height - 1.05, z]}>
      <mesh position={[0, 1.04, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 1.2, 6]} />
        <meshStandardMaterial color="#1c1410" metalness={0.6} roughness={0.5} />
      </mesh>
      <Prop url={MODELS.lamp} height={0.9} position={[0, 0.78, 0]} anchor="top" shadows={false} />
      <mesh position={[0, -0.1, 0]}>
        <sphereGeometry args={[0.09, 20, 14]} />
        <meshBasicMaterial color="#fff0c8" toneMapped={false} />
      </mesh>
      {lit && (
        <SpotLight
          ref={lightRef}
          position={[0, -0.12, 0]}
          target-position={[x, -1, z]}
          angle={0.6}
          penumbra={1}
          distance={10}
          attenuation={5.5}
          anglePower={5}
          opacity={0.16}
          color="#ffc27a"
          intensity={30}
          decay={1.6}
        />
      )}
    </group>
  );
}

function Table({ x, z, rot = 0, cup = true, square = false }: { x: number; z: number; rot?: number; cup?: boolean; square?: boolean }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <Prop url={square ? MODELS.squareTable : MODELS.table} height={0.76} />
      {cup && <Cup position={[0.12, 0.765, 0.08]} rotation={1.2} />}
      {[-1, 1].map((sd) => (
        <Prop key={sd} url={square ? MODELS.paintedChair : MODELS.chair} height={0.92} position={[0.78 * sd, 0, 0]} rotation={[0, sd > 0 ? -Math.PI / 2 : Math.PI / 2, 0]} />
      ))}
    </group>
  );
}

function Board({ z, tex, y = 1.9, w = 1.6, h = 1.1, side = -1 }: { z: number; tex: THREE.Texture; y?: number; w?: number; h?: number; side?: 1 | -1 }) {
  return (
    <group position={[side * (ROOM.width / 2 - 0.05), y, z]} rotation={[0, (-side * Math.PI) / 2, 0]}>
      <Box p={[0, 0, 0]} s={[w, h, 0.06]} c="#5a3a22" r={0.6} />
      <mesh position={[0, 0, 0.034]}>
        <planeGeometry args={[w - 0.14, h - 0.16]} />
        <meshStandardMaterial map={tex} roughness={0.9} />
      </mesh>
    </group>
  );
}

// The cafe: plastered walls, plank floor, beams, a dense back-bar of books, jars
// and cups, tables, the window seat, pendant lamps with light cones, and chalk
// boards that double as hotspots. Light follows the scene state.
export default function Room({
  tier,
  doorRef,
  brewRef,
  onReady,
}: {
  tier: Tier;
  doorRef: React.MutableRefObject<number>;
  /** Bumped when the barista pulls your order: the steam wand bursts now. */
  brewRef?: React.RefObject<number>;
  onReady?: () => void;
}) {
  // Runs once everything inside has resolved (models and textures suspend until loaded).
  const gl = useThree((st) => st.gl);
  useEffect(() => {
    // The room is static: draw its shadows once rather than every frame.
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    onReady?.();
  }, [onReady, gl]);
  const { state } = useScene();
  const sky = skyFor(state);
  const skyRef = useRef(sky);
  skyRef.current = sky;
  const lamps = useRef<(THREE.SpotLight | null)[]>([]);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const win = useRef<THREE.DirectionalLight>(null);
  const flash = useRef({ next: 4, level: 0 });
  const shadows = tier === 'high';

  const T = useMemo(
    () => ({
      plaster: plaster(),
      dark: woodDark(),
      warm: woodWarm(),
      spine: spine(),
      rug: cloth('#8a4b3a'),
      arcadeScreen: arcadeScreen(),
      menu: menuBoard('Coffee', [
        ['Espresso', '120'],
        ['Americano', '130'],
        ['Flat white', '150'],
        ['Cappuccino', '150'],
        ['Spanish latte', '170'],
        ['Barako brew', '110'],
        ['Hot chocolate', '140'],
        ['Calamansi tea', '120'],
      ]),
      beans: chalkboard(['Benguet arabica', 'Barako, Batangas', 'Mt. Apo blend'], "Today's beans"),
      prints: { cup: print('cup'), map: print('map'), beans: print('beans') },
      bags: ['BENGUET', 'BARAKO', 'MT. APO'].map((l) => beanBag(l)),
    }),
    [],
  );

  const W = ROOM.width / 2;
  const D = ROOM.depth;
  const H = ROOM.height;
  const wz = ROOM.windowZ;
  const fz = wz + D; // front wall (door)
  const midZ = wz + D / 2;
  const wall = { map: T.plaster, r: 0.95 };
  const pFloor = usePbr('floor', FLOOR_REPEAT);
  const pWall = usePbr('wall', WALL_REPEAT);
  const pVelvet = usePbr('velvet', VELVET_REPEAT);
  const pBeam = usePbr('beam', BEAM_REPEAT);

  // Counter along the right wall, from the reading nook to near the door.
  const counter = { x: W - 0.95, z0: -0.9, z1: 3.1 };
  const counterMid = (counter.z0 + counter.z1) / 2;
  const counterLen = counter.z1 - counter.z0;

  // Back-bar stock behind the counter (jars and cup stacks) and one small shelf
  // of books in the reading nook by the window.
  const stock = useMemo(() => {
    const r = mulberry32(42);
    type Item = { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; color: THREE.Color };
    const jars: Item[] = [];
    const cups: Item[] = [];
    const books: Item[] = [];
    const sx = W - 0.17;
    [1.35, 1.75, 2.15].forEach((y) => {
      let z = counter.z0 + 0.15;
      while (z < counter.z1 - 0.15) {
        const col = new THREE.Color();
        if (r() < 0.55) {
          const rad = 0.05 + r() * 0.03;
          const h = 0.14 + r() * 0.08;
          col.setHSL(0.07 + r() * 0.05, 0.25 + r() * 0.2, 0.45 + r() * 0.25);
          jars.push({ x: sx, y: y + 0.025 + h / 2, z: z + rad, sx: rad * 2, sy: h, sz: rad * 2, ry: 0, color: col });
          z += rad * 2 + 0.05;
        } else {
          const n = 3 + Math.floor(r() * 4);
          col.setHSL(0.1, 0.05 + r() * 0.08, 0.88 + r() * 0.08);
          cups.push({ x: sx, y: y + 0.025 + (n * 0.055) / 2, z: z + 0.05, sx: 0.1, sy: n * 0.055, sz: 0.1, ry: 0, color: col });
          z += 0.16;
        }
      }
    });
    const palette = [0.0, 0.03, 0.08, 0.33, 0.55, 0.6];
    [1.25, 1.65].forEach((y) => {
      let z = wz + 0.5;
      while (z < counter.z0 - 0.6) {
        const w = 0.035 + r() * 0.045;
        const h = 0.2 + r() * 0.1;
        const col = new THREE.Color().setHSL(palette[(r() * palette.length) | 0], 0.3 + r() * 0.3, 0.3 + r() * 0.18);
        books.push({ x: sx, y: y + 0.025 + h / 2, z: z + w / 2, sx: 0.2, sy: h, sz: w, ry: 0, color: col });
        z += w + 0.005;
        if (r() > 0.93) z += 0.25;
      }
    });
    return { jars, cups, books };
  }, [W, wz, counter.z0, counter.z1]);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.5, 0.5, 1, 18), []);

  useFrame((_, dt) => {
    const sk = skyRef.current;
    const k = 1 - Math.pow(0.002, dt);
    const day = !sk.night;
    const openness = 1 - sk.dim * 2.2;
    const f = flash.current;
    if (state.weather === 'storm') {
      f.next -= dt;
      if (f.next <= 0) {
        f.level = 1;
        f.next = 6 + Math.random() * 10;
      }
    }
    f.level *= Math.pow(0.02, dt);
    if (hemi.current) {
      const target = (day ? 1.7 : 0.6) * Math.max(openness, 0.5) + f.level * 0.8;
      hemi.current.intensity += (target - hemi.current.intensity) * k;
      hemi.current.color.lerp(new THREE.Color(sk.top), k);
    }
    if (win.current) {
      const target = (day ? 3.0 : 0.9) * Math.max(openness, 0.2) * (state.weather === 'fog' ? 0.6 : 1) + f.level * 4;
      win.current.intensity += (target - win.current.intensity) * k;
      win.current.color.lerp(new THREE.Color(day ? '#f4f0e6' : '#8fa8d8'), k);
    }
    lamps.current.forEach((l) => {
      if (!l) return;
      const target = day ? 28 : 60;
      l.intensity += (target - l.intensity) * k;
    });
  });

  const lampSpots: [number, number][] = [
    [counter.x - 0.2, counter.z0 + 1.0],
    [counter.x - 0.2, counter.z1 - 1.0],
    [-2.3, 3.6],
    [-2.3, 1.1],
    [SEAT_TABLE[0], SEAT_TABLE[1]],
  ];

  return (
    <group>
      <hemisphereLight ref={hemi} args={['#cfe3f0', '#3d3128', 0.8]} />
      <directionalLight
        ref={win}
        position={[0.5, 3.6, wz - 12]}
        intensity={3}
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-camera-near={6}
        shadow-camera-far={30}
        shadow-bias={-0.0004}
        shadow-radius={5}
      />

      <Shafts z={wz + 0.3} top={2.6} run={4.0} drop={2.1} spread={1.2} cx={0.5} />
      <Doorstep doorRef={doorRef} z={fz} />

      {/* Soft fill so the walls read, like bounce light */}
      {[wz + 2.2, fz - 2.5].map((z) => (
        <pointLight key={z} position={[0, H - 0.3, z]} color="#ffe2c0" intensity={6} distance={7} decay={1.6} />
      ))}

      {/* Floor and ceiling */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, midZ]} receiveShadow>
        <planeGeometry args={[ROOM.width, D]} />
        {shadows ? (
          <MeshReflectorMaterial
            {...pFloor}
            color="#e8c9a0"
            normalScale={new THREE.Vector2(0.8, 0.8)}
            blur={[300, 90]}
            resolution={512}
            mixBlur={1}
            mixStrength={0.45}
            mixContrast={1}
            mirror={0}
            depthScale={0.4}
            minDepthThreshold={0.6}
            maxDepthThreshold={1.4}
          />
        ) : (
          <meshStandardMaterial {...pFloor} color="#e8c9a0" normalScale={new THREE.Vector2(0.8, 0.8)} />
        )}
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, H, midZ]}>
        <planeGeometry args={[ROOM.width, D]} />
        <meshStandardMaterial color="#8a6a4c" map={T.plaster} roughness={0.95} />
      </mesh>
      {Array.from({ length: Math.floor(D / 2.2) }, (_, i) => (
        <mesh key={i} position={[0, H - 0.11, wz + 1.1 + i * 2.2]} castShadow>
          <boxGeometry args={[ROOM.width, 0.22, 0.2]} />
          <meshStandardMaterial {...pBeam} color="#9a7552" />
        </mesh>
      ))}

      {/* Side walls with a wainscot */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[W * s, H / 2, midZ]} rotation={[0, (-s * Math.PI) / 2, 0]} receiveShadow>
            <planeGeometry args={[D, H]} />
            <meshStandardMaterial {...pWall} color="#f1e2c6" />
          </mesh>
          <Box p={[(W - 0.04) * s, 0.5, midZ]} s={[0.08, 1.0, D]} map={T.dark} r={0.6} />
          <Box p={[(W - 0.05) * s, 1.02, midZ]} s={[0.12, 0.05, D]} map={T.warm} r={0.5} />
        </group>
      ))}

      {/* Back wall around the window opening */}
      <Box p={[-(W + 2.2) / 2, H / 2, wz]} s={[W - 2.2, H, 0.3]} {...wall} cast recv />
      <Box p={[(W + 2.2) / 2, H / 2, wz]} s={[W - 2.2, H, 0.3]} {...wall} cast recv />
      <Box p={[0, 0.475, wz]} s={[4.4, 0.95, 0.3]} map={T.dark} r={0.6} cast />
      <Box p={[0, (3.05 + H) / 2, wz]} s={[4.4, H - 3.05, 0.3]} {...wall} cast />
      {[-1.1, 0, 1.1].map((x) => (
        <Box key={x} p={[x, 2.0, wz + 0.05]} s={[0.06, 2.1, 0.1]} c={CREAM} r={0.5} />
      ))}
      <Box p={[0, 2.35, wz + 0.05]} s={[4.4, 0.06, 0.1]} c={CREAM} r={0.5} />
      <Box p={[0, 0.99, wz + 0.2]} s={[4.8, 0.07, 0.5]} map={T.warm} r={0.45} cast />
      <mesh position={[0, 2.0, wz + 0.02]}>
        <planeGeometry args={[4.4, 2.1]} />
        <meshBasicMaterial color="#cfe4f2" transparent opacity={0.05} depthWrite={false} />
      </mesh>

      {/* Front wall around the doorway */}
      <Box p={[-(W + 1.2) / 2, H / 2, fz]} s={[W - 1.2, H, 0.3]} {...wall} />
      <Box p={[(W + 1.2) / 2, H / 2, fz]} s={[W - 1.2, H, 0.3]} {...wall} />
      <Box p={[0, (2.5 + H) / 2, fz]} s={[2.4, H - 2.5, 0.3]} {...wall} />

      {/* Counter */}
      <Box p={[counter.x, 0.525, counterMid]} s={[0.9, 1.05, counterLen]} map={T.dark} r={0.55} cast recv />
      <Box p={[counter.x - 0.05, 1.08, counterMid]} s={[1.05, 0.06, counterLen + 0.1]} c="#ece3d2" r={0.25} cast recv />
      {/* Pastry case at the door end, till and tip jar beside it */}
      <PastryCase position={[counter.x - 0.15, 1.11, counter.z1 - 0.65]} />
      <Box p={[counter.x + 0.1, 1.22, counter.z1 - 1.85]} s={[0.36, 0.22, 0.32]} c="#2a2a2e" r={0.35} m={0.3} cast />
      <mesh position={[counter.x - 0.33, 1.19, counter.z1 - 1.5]}>
        <cylinderGeometry args={[0.07, 0.07, 0.16, 20, 1, true]} />
        <meshStandardMaterial color="#e6eef2" transparent opacity={0.35} roughness={0.05} side={THREE.DoubleSide} />
      </mesh>
      <Prop url={MODELS.kettle} height={0.24} position={[counter.x + 0.25, 1.11, counter.z0 + 0.15]} />
      <EspressoBar position={[counter.x + 0.05, 1.11, counter.z0 + 1.05]} onSteam={() => ambience.hiss()} kick={brewRef} />

      {/* Back-bar: three shelves of jars and cup stacks, bean bags on the counter end, the drinks board above */}
      {[1.35, 1.75, 2.15].map((y) => (
        <Box key={y} p={[W - 0.17, y, counterMid]} s={[0.3, 0.05, counterLen - 0.1]} map={T.warm} r={0.5} />
      ))}
      <Instances geometry={cylGeo} items={stock.jars} map={T.spine} />
      <Instances geometry={cylGeo} items={stock.cups} />
      {T.bags.map((tex, i) => (
        <RoundedBox key={i} args={[0.16, 0.26, 0.12]} radius={0.03} smoothness={3} position={[W - 0.18, 0.13 + 1.11, counter.z1 - 2.35 + i * 0.2]} rotation={[0, -Math.PI / 2 + (i - 1) * 0.12, 0]} castShadow>
          <meshStandardMaterial map={tex} roughness={0.9} />
        </RoundedBox>
      ))}
      <Board side={1} z={counterMid} y={2.95} w={2.8} h={1.05} tex={T.menu} />

      {/* Reading nook by the window: one short shelf of books and the lounge chair */}
      {[1.25, 1.65].map((y) => (
        <Box key={y} p={[W - 0.17, y, (wz + 0.5 + counter.z0 - 0.6) / 2]} s={[0.3, 0.04, counter.z0 - 0.6 - wz - 0.5]} map={T.warm} r={0.5} />
      ))}
      <Instances geometry={boxGeo} items={stock.books} map={T.spine} />
      <Prop url={MODELS.lounge} height={0.85} position={[W - 0.85, 0, -2.7]} rotation={[0, -1.9, 0]} />

      {/* Tables */}
      <Table x={-2.3} z={3.6} />
      <Table x={-2.3} z={1.1} square />
      <Table x={SEAT_TABLE[0]} z={SEAT_TABLE[1]} rot={Math.PI / 2} cup={false} />
      {/* Your table starts empty but for the menu: what you order is brought to it */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[SEAT_TABLE[0], 0.004, SEAT_TABLE[1]]} receiveShadow>
        <planeGeometry args={[2.0, 2.2]} />
        <meshStandardMaterial map={T.rug} roughness={1} />
      </mesh>

      {/* People: the barista at the machine, a regular reading by the door */}
      <Barista position={[counter.x + 0.45, 0, counter.z0 + 1.3]} />
      <Reader position={[-3.08 + 0.05, 0, 3.6]} />

      {/* Walls: prints and today's beans */}
      <Board z={3.6} y={1.85} w={0.62} h={0.78} tex={T.prints.cup} />
      <Board z={1.1} y={1.85} w={1.2} h={0.85} tex={T.beans} />
      <Board z={-2.0} y={1.95} w={0.62} h={0.78} tex={T.prints.map} />
      <Board side={1} z={-3.6} y={2.3} w={0.62} h={0.78} tex={T.prints.beans} />

      {/* Plants in the corners */}
      <Prop url={MODELS.plant} height={1.4} position={[-W + 0.45, 0, fz - 0.5]} />
      <Prop url={MODELS.plant} height={1.2} position={[W - 0.45, 0, fz - 0.6]} />
      <Prop url={MODELS.plant} height={1.6} position={[-W + 0.45, 0, wz + 0.5]} />
      <Prop url={MODELS.plant} height={1.1} position={[W - 0.45, 0, wz + 0.45]} />

      {/* Arcade cabinet against the left wall */}
      <group position={[ARCADE.x, 0, ARCADE.z]} rotation={[0, Math.PI / 2, 0]}>
        <Box p={[0, 0.9, 0]} s={[0.7, 1.8, 0.7]} c="#1b1f3a" r={0.4} cast />
        {/* Bezel, then the screen (the game is mounted over it while you play) */}
        <mesh position={[0, ARCADE_SCREEN.y, ARCADE_SCREEN.depth - 0.002]}>
          <planeGeometry args={[ARCADE_SCREEN.w + 0.06, ARCADE_SCREEN.h + 0.06]} />
          <meshStandardMaterial color="#05060c" roughness={0.4} />
        </mesh>
        <mesh position={[0, ARCADE_SCREEN.y, ARCADE_SCREEN.depth]}>
          <planeGeometry args={[ARCADE_SCREEN.w, ARCADE_SCREEN.h]} />
          <meshBasicMaterial map={T.arcadeScreen} toneMapped={false} />
        </mesh>
        {/* Marquee */}
        <mesh position={[0, 1.66, 0.36]}>
          <planeGeometry args={[0.6, 0.16]} />
          <meshBasicMaterial color="#ffcf4a" toneMapped={false} />
        </mesh>
        <Box p={[0, 0.72, 0.4]} s={[0.6, 0.12, 0.3]} c="#2b2f55" r={0.4} />
        <mesh position={[-0.1, 0.8, 0.45]}>
          <sphereGeometry args={[0.04, 16, 10]} />
          <meshStandardMaterial color="#e04040" roughness={0.3} />
        </mesh>
      </group>

      {/* Window seat: bench, cushions, pillows and its own small table */}
      <Box p={[0.7, 0.4, wz + 0.75]} s={[3.2, 0.18, 0.8]} map={T.warm} r={0.5} cast recv />
      {[-0.35, 0.7, 1.75].map((x) => (
        <RoundedBox key={x} args={[1.02, 0.15, 0.72]} radius={0.06} smoothness={4} position={[x, 0.56, wz + 0.75]} castShadow>
          <meshStandardMaterial {...pVelvet} color="#b5574a" />
        </RoundedBox>
      ))}
      {[-0.35, 0.7, 1.75].map((x, i) => (
        <RoundedBox key={x} args={[0.48, 0.38, 0.15]} radius={0.07} smoothness={4} position={[x, 0.8, wz + 0.46]} rotation={[0.22, 0.25 * (i - 1), 0.05 * (i - 1)]} castShadow>
          <meshStandardMaterial {...pVelvet} color={['#e9c46a', '#5e8c7a', '#d6805a'][i]} />
        </RoundedBox>
      ))}
      <Prop url={MODELS.sideTable} height={0.55} position={[0.9, 0, wz + 1.75]} />

      <pointLight position={[-2.3, H - 1.2, 2.35]} color="#ffc98a" intensity={10} distance={5} decay={1.6} />
      {/* Pendant lamps over the counter and the tables (spot lights only where it matters) */}
      {lampSpots.map(([x, z], i) => (
        <Lamp
          key={`${x}:${z}`}
          x={x}
          z={z}
          lit={i === 0 || i === 1 || i === lampSpots.length - 1}
          lightRef={(l) => {
            lamps.current[i] = l;
          }}
        />
      ))}
    </group>
  );
}
