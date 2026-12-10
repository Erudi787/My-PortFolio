'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCapability } from '@/scene-core/three/capability';

// three.js and the store are only fetched when the browser can run them.
const StoreScene3D = dynamic(() => import('./StoreScene3D'), {
  ssr: false,
  loading: () => <p className="p-8 text-center text-muted-foreground">Rewinding…</p>,
});

export default function Store3DLab() {
  const cap = useCapability();
  if (cap === 'checking') return <p className="p-8 text-center text-muted-foreground">Checking your browser…</p>;
  if (cap === 'no') {
    return (
      <div className="mx-auto max-w-xl p-10 text-center">
        <h1 className="text-2xl font-bold">3D is not available here</h1>
        <p className="mt-2 text-muted-foreground">
          This browser has no WebGL2, or reduced motion or data saver is on.
        </p>
        <Link href="/" className="cosmic-button mt-6 inline-block">Go home</Link>
      </div>
    );
  }
  return <StoreScene3D onExit={() => (window.location.href = '/')} />;
}
