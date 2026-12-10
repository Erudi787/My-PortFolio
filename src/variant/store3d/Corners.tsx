'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { CABINET, CABINET_SCREEN, CABINET_SCREEN_POS, COUNTER, type SpotId, TURNTABLE } from './store-data';
import { attract, memberForm, neonText, poster } from './store-textures';
import { glow, INK, TBox, TCyl, toon } from './toon';

// The rest of the shop you can walk up to from the couch: the turntable on the
// counter (the music), the membership clipboard by the till (contact), and the
// arcade cabinet against the back wall. Each is clickable while you are seated.

/** Hover and click for one prop, only while it can be used. */
function useTarget(interactive: boolean, onPick: () => void) {
  const [hover, setHover] = useState(false);
  const on = interactive && hover;
  useEffect(() => {
    if (!on) return;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [on]);
  const handlers = {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      if (!interactive) return;
      e.stopPropagation();
      setHover(true);
    },
    onPointerOut: () => setHover(false),
    onClick: (e: ThreeEvent<MouseEvent>) => {
      if (!interactive) return;
      e.stopPropagation();
      onPick();
    },
  };
  return [on, handlers] as const;
}

/** A record player facing the shop floor; the record turns while a song plays. */
function Turntable({ playing, interactive, onPick }: { playing: boolean; interactive: boolean; onPick: () => void }) {
  const record = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const sleeve = useMemo(() => poster(41), []);
  const [hover, handlers] = useTarget(interactive, onPick);
  useFrame((_, dt) => {
    const step = Math.min(dt, 0.1);
    if (record.current && playing) record.current.rotation.y -= step * 3.5;
    // The arm swings onto the record when a song starts and back off after.
    if (arm.current) {
      const want = playing ? -0.42 : 0;
      arm.current.rotation.y += (want - arm.current.rotation.y) * (1 - Math.pow(0.05, step));
    }
  });
  return (
    <group position={TURNTABLE} {...handlers}>
      <group position={[0, hover ? 0.015 : 0, 0]}>
        {/* Plinth, platter and the record */}
        <TBox p={[0, 0.04, 0]} s={[0.36, 0.08, 0.44]} c="#2b2b33" ink={2} />
        <TBox p={[0.181, 0.04, 0]} s={[0.004, 0.02, 0.38]} c="#ff5ca8" />
        <TCyl p={[0, 0.088, 0.03]} args={[0.155, 0.155, 0.016, 32]} c="#9aa0aa" />
        <group ref={record} position={[0, 0.098, 0.03]}>
          <TCyl p={[0, 0, 0]} args={[0.15, 0.15, 0.006, 40]} c="#141018" />
          <TCyl p={[0, 0.0035, 0]} args={[0.05, 0.05, 0.002, 24]} c="#ffd23f" />
          {/* A stripe on the label, so you can see it turn */}
          <TBox p={[0.025, 0.005, 0]} s={[0.04, 0.002, 0.012]} c="#ff5ca8" />
        </group>
        {/* Tonearm: pivot at the back corner */}
        <group ref={arm} position={[-0.13, 0.11, -0.17]}>
          <TCyl p={[0, -0.01, 0]} args={[0.022, 0.022, 0.03, 12]} c="#d9dde6" />
          <TBox p={[0.0, 0.006, 0.12]} s={[0.012, 0.012, 0.24]} r={[0, 0.25, 0]} c="#d9dde6" />
          <TBox p={[0.035, 0.0, 0.24]} s={[0.03, 0.014, 0.04]} r={[0, 0.25, 0]} c="#1b1220" />
        </group>
        {/* Buttons along the front edge */}
        {[-0.14, -0.1].map((z) => (
          <TBox key={z} p={[0.15, 0.084, z]} s={[0.03, 0.008, 0.025]} c="#e9e2d4" />
        ))}
        <mesh position={[0.15, 0.086, 0.18]} rotation={[-Math.PI / 2, 0, 0]} material={glow(playing ? '#5dff9a' : '#ff3b3b', 1.2)}>
          <circleGeometry args={[0.008, 10]} />
        </mesh>
      </group>
      {/* What's playing: its sleeve stood up behind the deck */}
      <mesh position={[-0.33, 0.17, 0.0]} rotation={[0, Math.PI / 2, 0.06]} material={toon('#ffffff', sleeve)}>
        <boxGeometry args={[0.3, 0.3, 0.008]} />
      </mesh>
    </group>
  );
}

/** The clipboard with the membership form, by the till. */
function Clipboard({ interactive, onPick }: { interactive: boolean; onPick: () => void }) {
  const form = useMemo(() => memberForm(), []);
  const [hover, handlers] = useTarget(interactive, onPick);
  return (
    <group position={[COUNTER.x + 0.22, COUNTER.top + (hover ? 0.02 : 0), -1.72]} rotation={[0, Math.PI / 2 + 0.25, 0]} {...handlers}>
      <TBox p={[0, 0.006, 0]} s={[0.24, 0.012, 0.32]} c="#9a5a3a" ink={1.5} />
      <mesh position={[0, 0.0125, 0.01]} rotation={[-Math.PI / 2, 0, 0]} material={toon('#ffffff', form)}>
        <planeGeometry args={[0.2, 0.27]} />
      </mesh>
      <TBox p={[0, 0.02, -0.145]} s={[0.1, 0.02, 0.03]} c="#9aa0aa" />
      {/* A pen on a string */}
      <TCyl p={[0.14, 0.01, 0.02]} r={[Math.PI / 2, 0, 0.3]} args={[0.006, 0.006, 0.14, 8]} c="#2ec4d6" />
      {/* "Join" sticker propped up behind it */}
      <mesh position={[-0.05, 0.13, -0.2]} rotation={[-0.25, 0, 0.08]} material={glow('#ffd23f', 1.0)}>
        <circleGeometry args={[0.07, 6]} />
      </mesh>
    </group>
  );
}

/** The arcade cabinet against the back wall. Its screen shows the game while you play. */
function Cabinet({ playing, interactive, onPick }: { playing: boolean; interactive: boolean; onPick: () => void }) {
  const T = useMemo(() => ({ screen: attract(), marquee: neonText('ARCADE', '#2ec4d6') }), []);
  const blink = useRef<THREE.Mesh>(null);
  const [hover, handlers] = useTarget(interactive, onPick);
  useFrame(({ clock }) => {
    if (blink.current) blink.current.visible = !playing && Math.floor(clock.elapsedTime * 1.6) % 2 === 0;
  });
  const [x, , z] = CABINET;
  const back = z - 0.3;
  return (
    <group {...handlers}>
      {/* Body */}
      <TBox p={[x, 0.98, back]} s={[0.72, 1.96, 0.6]} c="#6c4bd6" ink={3} />
      {[-1, 1].map((s) => (
        <TBox key={s} p={[x + s * 0.362, 1.0, back]} s={[0.006, 1.7, 0.5]} c="#ff5ca8" />
      ))}
      {/* Screen bezel and the screen */}
      <TBox p={[x, CABINET_SCREEN.y, z - 0.01]} s={[CABINET_SCREEN.w + 0.1, CABINET_SCREEN.h + 0.1, 0.02]} c={INK} />
      <mesh position={CABINET_SCREEN_POS} material={playing ? toon('#05061a') : glow('#ffffff', hover ? 1.25 : 1.0, T.screen)}>
        <planeGeometry args={[CABINET_SCREEN.w, CABINET_SCREEN.h]} />
      </mesh>
      <mesh ref={blink} position={[x, CABINET_SCREEN.y - CABINET_SCREEN.h / 2 + 0.035, CABINET_SCREEN_POS[2] + 0.001]} material={glow('#05061a')}>
        <planeGeometry args={[CABINET_SCREEN.w * 0.8, 0.05]} />
      </mesh>
      {/* Marquee */}
      <TBox p={[x, 1.84, z - 0.02]} s={[0.72, 0.2, 0.06]} c={INK} />
      <mesh position={[x, 1.84, z + 0.012]}>
        <planeGeometry args={[0.66, 0.165]} />
        <meshBasicMaterial map={T.marquee} color={new THREE.Color('#2ec4d6').multiplyScalar(2)} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* Control panel: stick and buttons */}
      <TBox p={[x, 1.0, z + 0.1]} s={[0.72, 0.08, 0.26]} r={[0.25, 0, 0]} c="#3a2a4a" ink={2} />
      <TCyl p={[x - 0.15, 1.08, z + 0.1]} args={[0.008, 0.008, 0.09, 8]} c="#9aa0aa" />
      <mesh position={[x - 0.15, 1.13, z + 0.1]} material={toon('#e23b4a')}>
        <sphereGeometry args={[0.025, 12, 8]} />
      </mesh>
      {[0.05, 0.13].map((dx, i) => (
        <TCyl key={dx} p={[x + dx, 1.055, z + 0.11 - i * 0.02]} r={[0.25, 0, 0]} args={[0.022, 0.022, 0.02, 14]} c={i ? '#2ec4d6' : '#ffd23f'} />
      ))}
      {/* Coin door */}
      <TBox p={[x, 0.55, z + 0.005]} s={[0.3, 0.32, 0.02]} c="#3a2a4a" ink={1.5} />
      {[-0.06, 0.06].map((dx) => (
        <mesh key={dx} position={[x + dx, 0.6, z + 0.017]} material={glow('#ff7a3d', 1.3)}>
          <planeGeometry args={[0.04, 0.06]} />
        </mesh>
      ))}
      <pointLight position={[x, 1.4, z + 0.5]} intensity={playing ? 0.6 : 1.1} distance={1.8} decay={2} color="#5b7bff" />
    </group>
  );
}

export default function Corners({
  interactive,
  playing,
  arcade,
  onPick,
}: {
  /** Seated and idle: the props can be clicked. */
  interactive: boolean;
  /** A song is playing on the turntable. */
  playing: boolean;
  /** You are at the cabinet, playing. */
  arcade: boolean;
  onPick: (spot: SpotId) => void;
}) {
  return (
    <group>
      <Turntable playing={playing} interactive={interactive} onPick={() => onPick('records')} />
      <Clipboard interactive={interactive} onPick={() => onPick('counter')} />
      <Cabinet playing={arcade} interactive={interactive} onPick={() => onPick('arcade')} />
    </group>
  );
}
