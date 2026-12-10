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
    if (!gl) return false;
    // ?force3d=1 skips the software-renderer check (used for headless testing).
    if (new URLSearchParams(location.search).get('force3d') === '1') return true;
    return !isSoftwareRenderer();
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

export type Tier = 'high' | 'low';

/** Software renderers (SwiftShader, llvmpipe) technically run WebGL but are far too slow. */
export function isSoftwareRenderer(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
    return /swiftshader|llvmpipe|software|basic render/i.test(name);
  } catch {
    return true;
  }
}

/** Phones and modest machines get the lighter pipeline: no shadows or ambient occlusion. */
export function detectTier(): Tier {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const coarse = window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(max-width: 63.99rem)').matches;
  if (coarse) return 'low';
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) return 'low';
  if ((nav.hardwareConcurrency ?? 8) <= 4) return 'low';
  return 'high';
}
