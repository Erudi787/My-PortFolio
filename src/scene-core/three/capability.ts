'use client';

import { useEffect, useState } from 'react';

// Decides whether the 3D scene should load at all. Anything that fails falls
// back to the 2D shell: no WebGL2, reduced motion, data saver, very low memory.
export type Capability = 'checking' | 'yes' | 'no';

export function detectCapability(): boolean {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if (nav.connection?.saveData) return false;
    if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 2) return false;
    const gl = document.createElement('canvas').getContext('webgl2');
    return !!gl;
  } catch {
    return false;
  }
}

/** 'checking' on the server and first render, then 'yes' or 'no'. */
export function useCapability(): Capability {
  const [cap, setCap] = useState<Capability>('checking');
  useEffect(() => {
    setCap(detectCapability() ? 'yes' : 'no');
  }, []);
  return cap;
}
