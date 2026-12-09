'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import ProjectDetailClient from '@/components/sections/ProjectDetailClient';
import { useFocusTrap } from '@/scene-core/a11y/useFocusTrap';
import { ambience } from '@/scene-core/audio/AmbienceEngine';
import { shortTitle } from '@/scene-core/content/catalog';
import type { Project } from '../../../lib/data';
import { vocab } from '../vocab';

type Phase = 'slip' | 'tray' | 'served';

// Serving a dish: the order slip lands with a bell, a tray slides in under it,
// then the project opens as the table content. Reduced motion skips straight to
// served. Any click on the slip skips ahead.
export default function OrderTable({ project, orderNo }: { project: Project; orderNo: number }) {
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>('slip');

  const close = () => router.back();
  useFocusTrap(ref, true, () => {
    // Esc closes the image lightbox first when one is open.
    if (document.querySelector('.yarl__root')) return;
    close();
  });

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPhase('served');
      return;
    }
    ambience.chime();
    const t1 = window.setTimeout(() => setPhase('tray'), 900);
    const t2 = window.setTimeout(() => setPhase('served'), 1800);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  const title = shortTitle(project.title);
  const served = phase === 'served';

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-black/60 p-3 pt-6 backdrop-blur-sm md:pt-12" onClick={close}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={`${vocab.openProject}: ${title}`}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl rounded-3xl border border-border bg-background shadow-2xl"
      >
        <button
          type="button"
          onClick={close}
          aria-label="Close (Esc)"
          className="absolute right-3 top-3 z-10 rounded-full p-2 hover:bg-secondary"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Order slip */}
        <div
          className={`mx-auto transition-all duration-500 ease-out ${
            served ? 'max-w-none px-6 pt-5 text-left' : 'max-w-xs px-4 py-10 text-center'
          }`}
        >
          <button
            type="button"
            onClick={() => setPhase('served')}
            tabIndex={served ? -1 : 0}
            aria-hidden={served}
            className={`block w-full rounded-lg border border-dashed border-border bg-card px-5 py-4 text-left font-mono text-sm shadow-md transition-all duration-500 ${
              served ? 'pointer-events-none h-0 overflow-hidden border-0 p-0 opacity-0' : 'translate-y-0 opacity-100'
            }`}
            style={{ transform: phase === 'slip' && !served ? 'rotate(-1.5deg)' : undefined }}
          >
            <span className="block text-xs uppercase tracking-widest text-muted-foreground">
              {vocab.place} · Table by the window
            </span>
            <span className="mt-2 block text-foreground">Order #{String(orderNo).padStart(3, '0')}</span>
            <span className="block text-primary">1 × {title}</span>
            <span className="mt-2 block text-xs text-muted-foreground">
              {phase === 'slip' ? 'Taking your order…' : 'On its way…'} (click to skip)
            </span>
          </button>

          {/* Tray */}
          <div
            aria-hidden="true"
            className={`mx-auto mt-4 h-3 rounded-full bg-primary/40 shadow transition-all duration-700 ease-out ${
              phase === 'slip' ? 'w-0 opacity-0' : phase === 'tray' ? 'w-56 opacity-100' : 'w-0 opacity-0'
            } ${served ? 'hidden' : ''}`}
          />
        </div>

        {/* The dish */}
        <div
          className={`px-2 transition-opacity duration-500 md:px-4 ${served ? 'opacity-100' : 'pointer-events-none h-0 overflow-hidden opacity-0'}`}
          aria-hidden={!served}
        >
          {served && <ProjectDetailClient project={project} embedded />}
        </div>
      </div>
    </div>
  );
}
