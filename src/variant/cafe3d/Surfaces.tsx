'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Caveat } from 'next/font/google';
import type { CSSProperties, ReactNode } from 'react';
import { CATEGORY_ORDER, catalog, shortTitle } from '@/scene-core/content/catalog';
import { vocab } from '@/variant/vocab';
import { experiences } from '../../../lib/experience';
import { INK, Ornament, PaperContactForm, ProjectDetail, RULE, type SectionId, SECTIONS, SOFT } from './pages';

// Handwriting for the chalkboard and the napkin. Only headings and labels use
// it; reading text stays in the site's sans and serif.
const hand = Caveat({ subsets: ['latin'], weight: ['500', '700'], display: 'swap' });

const RESUME = '/resume/Elwison Denampo Resume.pdf';
const PROFILE = '/images/profile.jpg';

export interface SkinProps {
  project: string | null;
  onProject: (slug: string | null) => void;
}

/**
 * How a section is served. `frame` is the object itself (receipt, card, board,
 * chalkboard, napkin) and wraps the scrolling body and the page links; `ink`
 * and `rule` colour those links so they sit on the surface.
 */
export interface Skin {
  maxW: string;
  ink: string;
  rule: string;
  Frame: (p: { children: ReactNode }) => ReactNode;
  Body: (p: SkinProps) => ReactNode;
}

const num = (id: SectionId) => String(SECTIONS.findIndex((s) => s.id === id) + 1).padStart(2, '0');

/* ---------------------------------------------------------------- receipt */

const RECEIPT = '#fdfbf5';
// Torn thermal-paper edges: a row of small teeth above and below the strip.
const zigzag = (dir: 'top' | 'bottom'): CSSProperties => ({
  height: 7,
  flexShrink: 0,
  background:
    dir === 'top'
      ? `conic-gradient(from -45deg at bottom, ${RECEIPT} 90deg, transparent 0) bottom / 14px 100% repeat-x`
      : `conic-gradient(from 135deg at top, ${RECEIPT} 90deg, transparent 0) top / 14px 100% repeat-x`,
});

function ReceiptFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full flex-col" style={{ filter: 'drop-shadow(0 24px 40px rgba(0,0,0,0.55))' }}>
      <div aria-hidden="true" style={zigzag('top')} />
      <div className="flex min-h-0 flex-1 flex-col" style={{ background: RECEIPT, color: '#1c1a17' }}>
        {children}
      </div>
      <div aria-hidden="true" style={zigzag('bottom')} />
    </div>
  );
}

function ReceiptBody() {
  const years = experiences.flatMap((e) => e.period.match(/\d{4}/g) ?? []).map(Number);
  const since = years.length ? Math.min(...years) : null;
  const dash = <div aria-hidden="true" className="my-3 border-t border-dashed border-[#1c1a17]/40" />;
  return (
    <div className="font-mono text-[0.8rem] leading-snug">
      <header className="pt-6 text-center">
        <p className="text-base font-bold uppercase tracking-[0.2em]">{vocab.place}</p>
        <p>Table for one · Order No. {num('experience')}</p>
        <h2 className="mt-3 font-sans text-2xl font-bold tracking-tight">Experience</h2>
        <p className="opacity-70">Where I have worked</p>
      </header>
      {dash}
      <ol className="space-y-5">
        {experiences.map((e, i) => (
          <li key={e.id}>
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="opacity-60">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="font-sans text-[0.95rem] font-semibold">{e.title}</h3>
              <span aria-hidden="true" className="hidden min-w-3 flex-1 translate-y-[-3px] border-b border-dotted border-[#1c1a17]/40 sm:block" />
              <span className="w-full whitespace-nowrap pl-7 sm:w-auto sm:pl-0">{e.period}</span>
            </div>
            <p className="pl-7 opacity-70">{e.company} · {e.location}</p>
            <ul className="mt-2 space-y-1.5 pl-7 font-sans text-[0.85rem] leading-relaxed">
              {e.description.map((d) => (
                <li key={d} className="relative pl-3 before:absolute before:left-0 before:content-['–']">{d}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      {dash}
      <dl className="space-y-0.5">
        <div className="flex justify-between"><dt>ROLES</dt><dd>{experiences.length}</dd></div>
        {since && <div className="flex justify-between"><dt>SINCE</dt><dd>{since}</dd></div>}
        <div className="flex justify-between font-bold"><dt>STATUS</dt><dd>Open to full-time</dd></div>
      </dl>
      {dash}
      <p className="text-center">
        <a href={RESUME} download className="underline underline-offset-2">Take the full receipt (CV)</a>
      </p>
      <p className="mt-3 text-center tracking-[0.2em]">THANK YOU · COME AGAIN</p>
      <div
        aria-hidden="true"
        className="mx-auto mb-4 mt-3 h-10 w-48"
        style={{ background: 'repeating-linear-gradient(90deg,#1c1a17 0 2px,transparent 2px 4px,#1c1a17 4px 7px,transparent 7px 9px,#1c1a17 9px 10px,transparent 10px 13px)' }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------- card */

function CardFrame({ children }: { children: ReactNode }) {
  return (
    <div
      className="flex h-full flex-col rounded-md"
      style={{
        background: 'linear-gradient(170deg, #fbf3e2, #f1e3c5)',
        color: INK,
        boxShadow: '0 30px 80px rgba(0,0,0,0.65), inset 0 0 0 10px #fbf3e2, inset 0 0 0 11px rgba(122,86,56,0.55), inset 0 0 0 14px #fbf3e2, inset 0 0 0 15px rgba(122,86,56,0.35)',
      }}
    >
      {children}
    </div>
  );
}

function CardBody() {
  const { about, capabilities } = catalog;
  return (
    <div className="px-2 pt-8 md:px-6">
      <header className="text-center">
        {/* A photo tucked into the card, like a snapshot behind the till */}
        <div className="mx-auto mb-5 w-32 rotate-[-3deg] bg-white p-1.5 pb-5 md:w-36" style={{ boxShadow: '0 10px 24px rgba(42,26,14,0.35)' }}>
          <Image src={PROFILE} alt={catalog.about.name} width={288} height={288} sizes="9rem" className="aspect-square w-full object-cover" priority={false} />
        </div>
        <p className="font-serif text-xs uppercase tracking-[0.35em]" style={{ color: RULE }}>No. {num('about')} · About the host</p>
        <h2 className="mt-3 font-serif text-4xl md:text-5xl">{about.name}</h2>
        <p className="mt-2" style={{ color: SOFT }}>{about.headline} · {about.location}</p>
        <div className="my-5">
          <Ornament />
        </div>
      </header>
      <div className="space-y-3 text-[1rem] leading-relaxed">
        {about.bio.map((p, i) => (
          <p key={p} className={i === 0 ? 'first-letter:float-left first-letter:mr-2 first-letter:font-serif first-letter:text-5xl first-letter:leading-[0.85]' : undefined}>
            {p}
          </p>
        ))}
      </div>
      <h3 className="mb-3 mt-7 text-center font-serif text-xs uppercase tracking-[0.35em]" style={{ color: RULE }}>On offer</h3>
      <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {capabilities.map((c) => (
          <li key={c.id}>
            <p className="font-serif text-lg font-semibold">{c.title}</p>
            <p className="text-sm" style={{ color: SOFT }}>{c.body}</p>
          </li>
        ))}
      </ul>
      <p className="mb-6 mt-6 text-center text-sm">
        <a href={RESUME} download className="underline underline-offset-2">Download the CV</a>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ board */

const CREAM = '#f6ead2';

function BoardFrame({ children }: { children: ReactNode }) {
  return (
    <div
      className="flex h-full flex-col rounded-xl"
      style={{
        color: CREAM,
        // A serving board: long grain running across, a warm sheen, darker ends.
        background:
          'radial-gradient(120% 80% at 30% 15%, rgba(255,220,170,0.16), transparent 60%), repeating-linear-gradient(178.5deg, rgba(0,0,0,0.07) 0 2px, transparent 2px 13px), repeating-linear-gradient(181deg, rgba(255,225,180,0.05) 0 1px, transparent 1px 7px), linear-gradient(90deg, rgba(0,0,0,0.18), transparent 8%, transparent 92%, rgba(0,0,0,0.18)), linear-gradient(170deg, #7d5131, #5e3a20)',
        boxShadow: '0 30px 80px rgba(0,0,0,0.7), inset 0 2px 0 rgba(255,230,190,0.25), inset 0 -6px 12px rgba(0,0,0,0.35)',
      }}
    >
      {children}
    </div>
  );
}

function BoardBody({ project, onProject }: SkinProps) {
  if (project) {
    return (
      <div className="mx-auto my-6 max-w-2xl rounded-sm px-6 py-6 md:px-9" style={{ background: CREAM, color: INK, boxShadow: '0 16px 40px rgba(0,0,0,0.45)' }}>
        <ProjectDetail slug={project} onBack={() => onProject(null)} />
      </div>
    );
  }
  return (
    <div className="px-1 pt-7 md:px-4">
      <header className="text-center" style={{ textShadow: '0 2px 6px rgba(0,0,0,0.5)' }}>
        <p className="font-serif text-xs uppercase tracking-[0.35em] opacity-80">No. {num('projects')} · Tasting board</p>
        <h2 className="mt-2 font-serif text-4xl md:text-5xl">Projects</h2>
        <p className="mt-1 font-serif italic opacity-85">A little of everything. Tap one to taste it properly.</p>
      </header>
      <div className="mt-6 space-y-7 pb-6">
        {CATEGORY_ORDER.map((cat) => {
          const list = catalog.projects.filter((p) => p.category === cat);
          if (list.length === 0) return null;
          return (
            <section key={cat}>
              <h3 className="mb-3 font-serif text-xs uppercase tracking-[0.35em] opacity-85">{vocab.categories[cat]}</h3>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((p, i) => (
                  <li key={p.id} style={{ transform: `rotate(${[-0.8, 0.6, -0.3, 0.9][i % 4]}deg)` }}>
                    <button
                      type="button"
                      onClick={() => onProject(p.id)}
                      className="flex h-full w-full flex-col justify-start rounded-sm px-4 py-3 text-left transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-100"
                      style={{ background: CREAM, color: INK, boxShadow: '0 10px 22px rgba(0,0,0,0.45)' }}
                    >
                      {p.image && (
                        <Image
                          src={p.image}
                          alt=""
                          width={480}
                          height={300}
                          sizes="(min-width: 1024px) 18rem, (min-width: 640px) 45vw, 90vw"
                          className="-mx-1 mb-3 mt-1 block aspect-[16/10] w-[calc(100%+0.5rem)] rounded-[2px] object-cover object-top"
                        />
                      )}
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="font-serif text-lg font-semibold leading-tight">{shortTitle(p.title)}</span>
                        <span className="shrink-0 font-mono text-[0.7rem]" style={{ color: SOFT }}>{p.when}</span>
                      </span>
                      <span className="mt-1 block text-sm" style={{ color: SOFT }}>{p.blurb}</span>
                      <span className="mt-2 block text-xs italic" style={{ color: RULE }}>{p.tags.slice(0, 4).join(' · ')}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- chalkboard */

const CHALK = '#eef0e8';

function ChalkFrame({ children }: { children: ReactNode }) {
  return (
    <div
      className="flex h-full flex-col rounded-md"
      style={{
        color: CHALK,
        background:
          'radial-gradient(60% 40% at 20% 15%, rgba(255,255,255,0.06), transparent 70%), radial-gradient(50% 50% at 80% 70%, rgba(255,255,255,0.05), transparent 70%), #1f2b25',
        boxShadow: '0 30px 80px rgba(0,0,0,0.7), 0 0 0 12px #6b4426, 0 0 0 14px #4a2e1a, inset 0 0 40px rgba(0,0,0,0.5)',
      }}
    >
      {children}
    </div>
  );
}

function ChalkBody() {
  const chalky = { textShadow: '0 0 1px rgba(238,240,232,0.6), 0 0 6px rgba(238,240,232,0.15)' };
  return (
    <div className="px-2 pt-7 md:px-6" style={chalky}>
      <header className="text-center">
        <p className="font-serif text-xs uppercase tracking-[0.35em] opacity-70">No. {num('skills')} · On the board today</p>
        <h2 className={`mt-1 text-6xl font-bold ${hand.className}`}>Skills</h2>
        <p className={`text-2xl opacity-80 ${hand.className}`}>what I build with</p>
      </header>
      <div className="mt-6 grid gap-x-10 gap-y-7 pb-6 md:grid-cols-2">
        {catalog.skills.map((g) => (
          <section key={g.id}>
            <h3 className={`text-3xl font-bold leading-none ${hand.className}`} style={{ color: '#f3d98b' }}>{g.title}</h3>
            <p className="mb-2 mt-1 text-sm opacity-70">{g.blurb}</p>
            <ul className="flex flex-wrap gap-x-2 gap-y-1 text-[0.95rem]">
              {g.tags.map((t, i) => (
                <li key={t}>
                  {t}
                  {i < g.tags.length - 1 && <span aria-hidden="true" className="ml-2 opacity-40">·</span>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- napkin */

const PEN = '#1f2a44';

function NapkinFrame({ children }: { children: ReactNode }) {
  return (
    <div
      className="flex h-full flex-col rounded-[3px]"
      style={{
        color: PEN,
        background:
          'linear-gradient(90deg, transparent calc(50% - 1px), rgba(0,0,0,0.05) 50%, transparent calc(50% + 1px)), linear-gradient(0deg, transparent calc(50% - 1px), rgba(0,0,0,0.05) 50%, transparent calc(50% + 1px)), radial-gradient(circle at 1px 1px, rgba(0,0,0,0.05) 1px, transparent 1.5px) 0 0 / 6px 6px, #fbf8f1',
        boxShadow: '0 24px 60px rgba(0,0,0,0.55)',
        outline: '1px dashed rgba(31,42,68,0.18)',
        outlineOffset: -12,
      }}
    >
      {children}
    </div>
  );
}

function NapkinBody() {
  return (
    <div className="px-2 pt-7 md:px-4">
      <header>
        <p className="font-serif text-xs uppercase tracking-[0.35em] opacity-60">No. {num('contact')} · A napkin and a pen</p>
        <h2 className={`mt-1 text-5xl font-bold ${hand.className}`}>Leave a note</h2>
        <p className="mb-5 mt-1">Have a project, a role or a question? Write it here and I will reply.</p>
      </header>
      <PaperContactForm variant="napkin" hand={hand.className} />
      <p className="mb-5 mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm opacity-80">
        <span>{catalog.about.location}</span>
        <a href={RESUME} download className="underline underline-offset-2">Download CV</a>
        <Link href="/contact" className="underline underline-offset-2">Contact page</Link>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ table */

export const SKINS: Record<SectionId, Skin> = {
  experience: { maxW: 'max-w-xl', ink: '#1c1a17', rule: 'rgba(28,26,23,0.35)', Frame: ReceiptFrame, Body: ReceiptBody },
  about: { maxW: 'max-w-2xl', ink: INK, rule: 'rgba(122,86,56,0.35)', Frame: CardFrame, Body: CardBody },
  projects: { maxW: 'max-w-5xl', ink: CREAM, rule: 'rgba(246,234,210,0.3)', Frame: BoardFrame, Body: BoardBody },
  skills: { maxW: 'max-w-4xl', ink: CHALK, rule: 'rgba(238,240,232,0.25)', Frame: ChalkFrame, Body: ChalkBody },
  contact: { maxW: 'max-w-xl', ink: PEN, rule: 'rgba(31,42,68,0.25)', Frame: NapkinFrame, Body: NapkinBody },
};

