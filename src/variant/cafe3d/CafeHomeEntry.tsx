'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { useCapability } from '@/scene-core/three/capability';
import { clearEnter3d, Enter3dLoading } from '@/scene-core/three/enter3d';
import { cafeView, useCafeView } from '../cafe/view-store';

// three.js and the room are only fetched once the browser is known to run them.
const CafeScene3D = dynamic(() => import('./CafeScene3D'), { ssr: false, loading: Enter3dLoading });

// Home: the 2D cafe table (rendered by the shell) is always underneath; it is
// the SEO surface and the fallback. Where WebGL2 works the 3D room covers it.
// There is no sound prompt: sound is on by default and starts at the visitor's
// first click or key press (browsers require one); the top bar can turn it off.
/** `hybrid`: the cafe with the rental corner through the arch (the hybrid design). */
export default function CafeHomeEntry({ hybrid = false }: { hybrid?: boolean }) {
  const cap = useCapability();
  const view = useCafeView();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const show3d = cap === 'yes' && ready && !view.plain;

  // Known now that the 3D room will not show: lift the pre-paint cover (the room lifts it itself when it does).
  useEffect(() => {
    if (ready && cap !== 'checking' && !show3d) clearEnter3d();
  }, [ready, cap, show3d]);

  // The room is a full-screen overlay: keep the page behind it from scrolling.
  useEffect(() => {
    if (!show3d) return;
    cafeView.showing3d(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      cafeView.showing3d(false);
      document.body.style.overflow = prev;
    };
  }, [show3d]);

  return show3d ? <CafeScene3D hybrid={hybrid} instant={view.walked} onExit={cafeView.leave3d} /> : null;
}
