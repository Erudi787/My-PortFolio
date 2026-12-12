'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCapability } from '@/scene-core/three/capability';

// three.js and the room are only fetched when the browser can run them.
const CafeScene3D = dynamic(() => import('./CafeScene3D'), {
  ssr: false,
  loading: () => <p className="p-8 text-center text-muted-foreground">Opening the door…</p>,
});

export default function Cafe3DLab() {
  const cap = useCapability();
  if (cap === 'checking') return <p className="p-8 text-center text-muted-foreground">Checking your browser…</p>;
  if (cap === 'no') {
    return (
      <div className="mx-auto max-w-xl p-10 text-center">
        <h1 className="text-2xl font-bold">3D is not available here</h1>
        <p className="mt-2 text-muted-foreground">
          This browser has no WebGL2, or reduced motion or data saver is on. The 2D cafe works everywhere.
        </p>
        <Link href="/" className="cosmic-button mt-6 inline-block">Go to the 2D cafe</Link>
      </div>
    );
  }
  const hybrid = new URLSearchParams(window.location.search).has('hybrid');
  return <CafeScene3D hybrid={hybrid} onExit={() => (window.location.href = '/')} />;
}
