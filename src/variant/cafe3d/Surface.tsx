'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { vocab } from '@/variant/vocab';
import { INK, Ornament, Page, PAPER, RULE, SECTIONS, type SectionId, SOFT } from './pages';

export interface Reading {
  section: SectionId;
  project: string | null;
}

// What your order arrives on: the section, read at the table. One paper sheet
// for now; each section gets its own surface (receipt, card, board…) next.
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
      if (document.querySelector('[role="dialog"]')) return;
      if (project) onProject(null);
      else onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [section, project, onProject, onClose]);

  if (!section) return null;
  const at = SECTIONS.findIndex((s) => s.id === section);
  const current = SECTIONS[at];
  const prev = at > 0 ? SECTIONS[at - 1] : null;
  const next = at < SECTIONS.length - 1 ? SECTIONS[at + 1] : null;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 top-14 flex items-center justify-center px-2 pb-2 sm:px-4 sm:pb-4">
      <style>{'@keyframes surface-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}'}</style>
      <article
        aria-labelledby="surface-title"
        className="pointer-events-auto relative flex h-full w-full max-w-3xl flex-col overflow-hidden rounded-sm"
        style={{
          maxHeight: '48rem',
          background: PAPER,
          color: INK,
          boxShadow: '0 30px 90px rgba(0,0,0,0.7), inset 0 0 0 1px rgba(90,58,34,0.25)',
          opacity: shown ? 1 : 0,
          transform: shown ? 'none' : 'translateY(36px) scale(0.97)',
          transition: 'opacity 0.45s ease, transform 0.6s cubic-bezier(.2,.8,.2,1)',
        }}
      >
        <header key={section} className="px-6 pb-3 pt-6 text-center md:px-12 md:pt-8" style={{ animation: 'surface-in 0.5s ease' }}>
          <p className="font-serif text-xs uppercase tracking-[0.35em]" style={{ color: RULE }}>
            {vocab.place} · No. {String(at + 1).padStart(2, '0')}
          </p>
          <h2 id="surface-title" className="mt-2 font-serif text-4xl md:text-5xl">{current.label}</h2>
          <p className="mt-1 font-serif italic" style={{ color: SOFT }}>{current.blurb}</p>
          <div className="mt-3">
            <Ornament />
          </div>
        </header>

        <div ref={body} tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 text-[0.98rem] leading-relaxed focus:outline-none md:px-12">
          <div key={`${section}:${project}`} style={{ animation: 'surface-in 0.45s ease' }}>
            <Page id={section} project={project} onProject={onProject} />
          </div>
        </div>

        <nav aria-label="Pages" className="flex items-center justify-between gap-2 border-t px-4 py-3 text-sm md:px-8" style={{ borderColor: 'rgba(90,58,34,0.3)' }}>
          {prev ? (
            <button type="button" onClick={() => onOrder(prev.id)} className="inline-flex items-center gap-1 rounded-sm px-2 py-1 hover:bg-[rgba(122,86,56,0.14)]">
              <ArrowLeft size={14} aria-hidden="true" /> {prev.label}
            </button>
          ) : (
            <span />
          )}
          <button type="button" onClick={onMenu} className="rounded-sm px-2 py-1 font-serif italic underline-offset-2 hover:underline">
            Back to the menu
          </button>
          {next ? (
            <button type="button" onClick={() => onOrder(next.id)} className="inline-flex items-center gap-1 rounded-sm px-2 py-1 hover:bg-[rgba(122,86,56,0.14)]">
              {next.label} <ArrowRight size={14} aria-hidden="true" />
            </button>
          ) : (
            <span />
          )}
        </nav>

        <button
          type="button"
          onClick={onClose}
          aria-label="Set it down"
          className="absolute right-2 top-2 rounded-full p-1.5 hover:bg-[rgba(122,86,56,0.18)] focus-visible:outline-2"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </article>
    </div>
  );
}
