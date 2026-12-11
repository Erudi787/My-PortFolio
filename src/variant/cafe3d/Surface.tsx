'use client';

import { type RefObject, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { SECTIONS, type SectionId } from './pages';
import { SKINS } from './Surfaces';

export interface Reading {
  section: SectionId;
  project: string | null;
}

// What your order arrives on, read at the table: the bill for Experience, a
// card for About, a tasting board for Projects, the chalkboard for Skills and
// a napkin for Contact (see Surfaces.tsx). The page links sit at the foot.
export default function Surface({
  reading,
  onProject,
  onClose,
  onMenu,
  onOrder,
}: {
  reading: Reading | null;
  onProject: (slug: string | null) => void;
  /** Set it down and look around the room. */
  onClose: () => void;
  /** Back to the menu: pick it up again. */
  onMenu: () => void;
  /** Previous / next: order the neighbouring section. */
  onOrder: (id: SectionId) => void;
}) {
  const [shown, setShown] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const section = reading?.section;
  const project = reading?.project ?? null;

  useEffect(() => {
    if (!section) {
      setShown(false);
      return;
    }
    const id = requestAnimationFrame(() => setShown(true));
    body.current?.focus({ preventScroll: true });
    return () => cancelAnimationFrame(id);
  }, [section]);

  useEffect(() => {
    body.current?.scrollTo({ top: 0 });
  }, [section, project]);

  // Esc: out of a project first, then set the page down.
  useEffect(() => {
    if (!section) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('[role="dialog"], .yarl__root')) return; // a viewer on top owns Esc
      if (project) onProject(null);
      else onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [section, project, onProject, onClose]);

  if (!section) return null;
  const current = SECTIONS.find((s) => s.id === section)!;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 top-14 flex items-center justify-center px-3 pb-[max(3.5rem,calc(0.75rem+var(--juke-bar,0px)))] sm:px-6 sm:pb-[calc(1.25rem+var(--juke-bar,0px))]">
      <article
        key={section}
        aria-label={current.label}
        className={`pointer-events-auto relative h-full w-full ${SKINS[section].maxW}`}
        style={{
          maxHeight: '48rem',
          opacity: shown ? 1 : 0,
          transform: shown ? 'none' : 'translateY(36px) scale(0.97)',
          transition: 'opacity 0.45s ease, transform 0.6s cubic-bezier(.2,.8,.2,1)',
        }}
      >
        <SurfaceCard section={section} project={project} bodyRef={body} onProject={onProject} onClose={onClose} onMenu={onMenu} onOrder={onOrder} />
      </article>
    </div>
  );
}

/**
 * The order itself: its paper (or slate, or napkin), the page, and the links
 * along its foot. Placement and the arrival animation belong to whoever shows
 * it (the 3D table here, the 2D cafe's served layer).
 */
export function SurfaceCard({
  section,
  project,
  bodyRef,
  onProject,
  onClose,
  onMenu,
  onOrder,
}: {
  section: SectionId;
  project: string | null;
  bodyRef?: RefObject<HTMLDivElement | null>;
  onProject: (slug: string | null) => void;
  onClose: () => void;
  onMenu: () => void;
  onOrder: (id: SectionId) => void;
}) {
  const at = SECTIONS.findIndex((s) => s.id === section);
  const current = SECTIONS[at];
  const prev = at > 0 ? SECTIONS[at - 1] : null;
  const next = at < SECTIONS.length - 1 ? SECTIONS[at + 1] : null;
  const skin = SKINS[section];
  const { Frame, Body } = skin;
  const link = 'inline-flex items-center gap-1 rounded-sm px-2 py-1 transition-opacity hover:opacity-70 focus-visible:outline-2';

  return (
    <>
      <style>{'@keyframes surface-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}'}</style>
      <Frame>
        <div ref={bodyRef} tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto px-5 focus:outline-none md:px-9">
          <h2 id="surface-title" className="sr-only">{current.label}</h2>
          <div key={`${section}:${project}`} style={{ animation: 'surface-in 0.45s ease' }}>
            <Body project={project} onProject={onProject} />
          </div>
        </div>
        <nav aria-label="Pages" className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-t px-4 py-3 text-sm md:px-8" style={{ borderColor: skin.rule, color: skin.ink }}>
          {prev ? (
            <button type="button" onClick={() => onOrder(prev.id)} className={link}>
              <ArrowLeft size={14} aria-hidden="true" /> {prev.label}
            </button>
          ) : (
            <span />
          )}
          <button type="button" onClick={onMenu} className={`${link} font-serif italic underline-offset-2 hover:underline`}>
            Back to the menu
          </button>
          {next ? (
            <button type="button" onClick={() => onOrder(next.id)} className={`${link} justify-self-end`}>
              {next.label} <ArrowRight size={14} aria-hidden="true" />
            </button>
          ) : (
            <span />
          )}
        </nav>
      </Frame>

      <button
        type="button"
        onClick={onClose}
        aria-label="Set it down"
        className="absolute right-3 top-3 z-10 rounded-full p-1.5 transition-opacity hover:opacity-70 focus-visible:outline-2"
        style={{ color: skin.ink }}
      >
        <X size={18} aria-hidden="true" />
      </button>
    </>
  );
}
