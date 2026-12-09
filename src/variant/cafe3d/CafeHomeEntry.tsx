'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { GATE_CLOSED_EVENT } from '@/scene-core/gate/IntroGate';
import { useCapability } from '@/scene-core/three/capability';
import CafeHome from '../cafe/CafeHome';

// three.js and the room are only fetched once the visitor is past the gate and
// the browser can run them.
const CafeScene3D = dynamic(() => import('./CafeScene3D'), { ssr: false });

const GATE_KEY = 'scene:gate-seen';
const VIEW_KEY = 'scene:view'; // 'plain' once the visitor leaves the 3D room
const WALKED_KEY = 'scene:walked'; // the walk-in plays once per tab session

function read(key: string) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // ignore
  }
}

// Home: the 2D cafe page is always rendered underneath (it is the SEO surface
// and the fallback); where WebGL2 works the 3D room covers it after the gate.
export default function CafeHomeEntry() {
  const cap = useCapability();
  const [state, setState] = useState<{ ready: boolean; gate: boolean; plain: boolean; walked: boolean }>({
    ready: false,
    gate: false,
    plain: false,
    walked: false,
  });

  useEffect(() => {
    setState({ ready: true, gate: read(GATE_KEY) === '1', plain: read(VIEW_KEY) === 'plain', walked: read(WALKED_KEY) === '1' });
    const onGate = () => setState((s) => ({ ...s, gate: true }));
    window.addEventListener(GATE_CLOSED_EVENT, onGate);
    return () => window.removeEventListener(GATE_CLOSED_EVENT, onGate);
  }, []);

  const show3d = cap === 'yes' && state.ready && state.gate && !state.plain;

  // The room is a full-screen overlay: keep the page behind it from scrolling.
  useEffect(() => {
    if (!show3d) return;
    write(WALKED_KEY, '1');
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [show3d]);

  return (
    <>
      <CafeHome />
      {show3d && (
        <CafeScene3D
          instant={state.walked}
          onExit={() => {
            write(VIEW_KEY, 'plain');
            setState((s) => ({ ...s, plain: true }));
          }}
        />
      )}
      {cap === 'yes' && state.ready && state.plain && (
        <button
          type="button"
          onClick={() => {
            write(VIEW_KEY, '3d');
            setState((s) => ({ ...s, plain: false, walked: true }));
          }}
          className="fixed bottom-4 left-4 z-40 rounded-full border border-primary bg-background/90 px-4 py-2 text-sm font-medium text-primary shadow-lg backdrop-blur hover:bg-primary hover:text-primary-foreground"
        >
          Enter the 3D cafe
        </button>
      )}
    </>
  );
}
