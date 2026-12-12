'use client';

import Image from 'next/image';
import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Expand, ExternalLink, FastForward, Github, Rewind, Square } from 'lucide-react';
import Lightbox from 'yet-another-react-lightbox';
import { catalog, CATEGORY_ORDER, shortTitle } from '@/scene-core/content/catalog';
import { vocab } from '@/variant/vocab';
import { projectsData } from '../../../lib/data';
import { type AisleId, PICKS, type SectionId, type StopId } from './store-data';

// Reading in the video store happens on the TV. Once you have leaned in, the
// tape's section plays as a page on the CRT: phosphor text, scanlines, the
// VCR's on-screen display, and REW / EJECT / FF for previous, close and next.

const PHOSPHOR = '#f3e6cc';
const AMBER = '#ffc857';
const EJECT = '#d23b2e';
const EJECT_EDGE = '#ff8a7a';
const ROSE = '#f0937a';
const SAGE = '#9ed6c4';
const OSD_TINT = '#ffb86b';
const OSD = 'font-mono font-bold uppercase tracking-widest';

const CSS = `
@keyframes crt-on{0%{transform:scale(0,.004);filter:brightness(4)}35%{transform:scale(1,.004);filter:brightness(3)}100%{transform:none;filter:none}}
@keyframes crt-off{0%{transform:none;filter:none}60%{transform:scale(1,.004);filter:brightness(3)}100%{transform:scale(0,.004);filter:brightness(4)}}
@keyframes crt-flicker{0%,100%{opacity:1}50%{opacity:.985}}
@keyframes crt-track{from{transform:translateY(-30%)}to{transform:translateY(130vh)}}
@keyframes crt-in{from{opacity:0;filter:blur(2px)}to{opacity:1;filter:none}}
@keyframes crt-blink{50%{opacity:0}}
.crt-glow{text-shadow:0 0 6px rgba(255,190,120,.4),1px 0 rgba(255,90,60,.22),-1px 0 rgba(120,220,200,.18)}
`;

/** Every project tape, in the order the projects screen lists them. */
const PROJECT_ORDER = CATEGORY_ORDER.flatMap((c) => catalog.projects.filter((p) => p.category === c));

/**
 * The VCR's running time, restarting with each section. Its own component, so
 * the tick re-renders only the counter and not the page on the screen (which
 * would also send the picture viewer back to its first picture every second).
 */
function Counter({ run, className, style }: { run: string; className: string; style: CSSProperties }) {
  const [s, setS] = useState(0);
  useEffect(() => {
    setS(0);
    const id = window.setInterval(() => setS((v) => v + 1), 1000);
    return () => window.clearInterval(id);
  }, [run]);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <span className={className} style={style} aria-hidden="true">
      0:{pad(Math.floor(s / 60) % 60)}:{pad(s % 60)}
    </span>
  );
}

function Heading({ kicker, children }: { kicker: string; children: ReactNode }) {
  return (
    <header className="mb-6">
      <p className={`${OSD} text-xs`} style={{ color: SAGE }}>{kicker}</p>
      <h2 className="mt-1 text-4xl font-black uppercase leading-none sm:text-5xl" style={{ color: AMBER }}>{children}</h2>
    </header>
  );
}

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5">
      {items.map((t) => (
        <li key={t} className="rounded-sm border px-2 py-0.5 text-xs" style={{ borderColor: 'rgba(158,214,196,0.45)', color: SAGE }}>{t}</li>
      ))}
    </ul>
  );
}

function AboutScreen() {
  const { about, capabilities } = catalog;
  return (
    <>
      <Heading kicker={`Now playing · ${about.location}`}>{about.name}</Heading>
      <p className="text-lg font-bold" style={{ color: ROSE }}>{about.headline}</p>
      <div className="mt-4 space-y-3 text-[0.98rem] leading-relaxed">
        {about.bio.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {capabilities.map((c) => (
          <li key={c.id} className="border-l-2 pl-3" style={{ borderColor: AMBER }}>
            <h3 className="font-black uppercase tracking-wide" style={{ color: SAGE }}>{c.title}</h3>
            <p className="mt-1 text-sm leading-relaxed opacity-90">{c.body}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

function ExperienceScreen() {
  return (
    <>
      <Heading kicker="The credits">{vocab.sections.experience}</Heading>
      <ol className="space-y-6">
        {catalog.experience.map((e) => (
          <li key={e.id}>
            <p className={`${OSD} text-xs`} style={{ color: ROSE }}>{e.when}</p>
            <h3 className="text-xl font-black uppercase" style={{ color: AMBER }}>{e.title}</h3>
            <p className="text-sm opacity-80">{e.subtitle}</p>
            <p className="mt-2 leading-relaxed">{e.blurb}</p>
            <Chips items={e.tags} />
          </li>
        ))}
      </ol>
    </>
  );
}

function SkillsScreen() {
  return (
    <>
      <Heading kicker="Special features">{vocab.sections.skills}</Heading>
      <div className="grid gap-6 sm:grid-cols-2">
        {catalog.skills.map((g) => (
          <section key={g.id}>
            <h3 className="text-lg font-black uppercase" style={{ color: AMBER }}>{g.title}</h3>
            <p className="mt-1 text-sm opacity-85">{g.blurb}</p>
            <Chips items={g.tags} />
          </section>
        ))}
      </div>
    </>
  );
}

function ProjectDetail({ slug, onBack }: { slug: string; onBack: () => void }) {
  const [viewing, setViewing] = useState<number | null>(null);
  const p = projectsData.find((x) => x.slug === slug);
  // Every picture of the project, for the full-size viewer: the main one, then
  // the screens. Memoised: the viewer goes back to its starting picture
  // whenever it is handed a new slides array.
  const shots = useMemo(() => {
    if (!p) return [];
    const t = shortTitle(p.title);
    return [
      ...(p.imageUrl ? [{ src: p.imageUrl, alt: `${t}, main screen`, title: undefined as string | undefined }] : []),
      ...(p.carouselImages ?? []).filter((c) => c.src !== p.imageUrl).map((c) => ({ src: c.src, alt: c.alt, title: c.caption })),
    ];
  }, [p]);
  if (!p) return null;
  const title = shortTitle(p.title);
  const view = (src: string) => setViewing(Math.max(0, shots.findIndex((x) => x.src === src)));
  const zoom = 'group relative block w-full cursor-zoom-in overflow-hidden rounded-sm border focus-visible:outline-2 focus-visible:outline-offset-2';
  const frame = { borderColor: 'rgba(243,230,204,0.25)' };
  const hint = (
    <span aria-hidden="true" className={`${OSD} pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-sm bg-black/70 px-2 py-1 text-[10px] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100`} style={{ color: AMBER }}>
      <Expand size={11} /> View
    </span>
  );
  const features = [...p.backendFeatures, ...(p.frontendFeatures ?? [])];
  const sub = (text: string) => (
    <h3 className={`${OSD} mb-2 mt-6 text-sm`} style={{ color: ROSE }}>
      {text}
    </h3>
  );
  return (
    <article>
      <button type="button" onClick={onBack} className={`${OSD} mb-4 inline-flex items-center gap-1.5 text-xs hover:opacity-70 focus-visible:outline-2`} style={{ color: SAGE }}>
        <ArrowLeft size={14} aria-hidden="true" /> All {vocab.project.plural.toLowerCase()}
      </button>
      <Heading kicker={[p.year, p.myRole].filter(Boolean).join(' · ')}>{title}</Heading>
      {p.imageUrl && (
        <button type="button" onClick={() => view(p.imageUrl!)} aria-label={`View ${title} main screen full size`} className={`${zoom} mb-5`} style={frame}>
          <Image src={p.imageUrl} alt={`${title}, main screen`} width={1200} height={750} sizes="(max-width: 900px) 100vw, 800px" className="h-auto w-full" style={{ filter: 'saturate(1.1) contrast(1.05)' }} />
          {hint}
        </button>
      )}
      <p className="whitespace-pre-line leading-relaxed">{p.longDescription}</p>
      {features.length > 0 && (
        <>
          {sub('What I built')}
          <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed marker:text-[#9ed6c4]">
            {features.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </>
      )}
      {p.challengesAndSolutions.length > 0 && (
        <>
          {sub('Challenges')}
          <ul className="space-y-3 text-sm leading-relaxed">
            {p.challengesAndSolutions.map((c) => (
              <li key={c.challenge}>
                <span className="font-bold" style={{ color: AMBER }}>{c.challenge}</span>
                <span className="block opacity-85">{c.solution}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {p.carouselImages && p.carouselImages.length > 0 && (
        <>
          {sub('Screens')}
          <ul className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2" style={{ scrollbarColor: `${SAGE} transparent` }}>
            {p.carouselImages.map((img) => (
              <li key={img.src} className="w-64 shrink-0 snap-start">
                <figure>
                  <button type="button" onClick={() => view(img.src)} aria-label={`View ${img.alt} full size`} className={zoom} style={frame}>
                    <Image src={img.src} alt={img.alt} width={640} height={400} sizes="16rem" unoptimized={img.src.endsWith('.gif')} className="h-40 w-full object-cover object-top" />
                    {hint}
                  </button>
                  {img.caption && <figcaption className="mt-1 text-xs opacity-75">{img.caption}</figcaption>}
                </figure>
              </li>
            ))}
          </ul>
        </>
      )}
      {sub('Starring')}
      <Chips items={p.techStack} />
      {(p.liveDemoUrl || p.githubUrl) && (
        <div className="mt-5 flex flex-wrap gap-3 text-sm">
          {p.liveDemoUrl && (
            <a href={p.liveDemoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 font-bold uppercase hover:opacity-80 focus-visible:outline-2" style={{ background: AMBER, color: '#2a1d16' }}>
              Live demo <ExternalLink size={13} aria-hidden="true" />
            </a>
          )}
          {p.githubUrl && (
            <a href={p.githubUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 hover:opacity-80 focus-visible:outline-2" style={{ borderColor: SAGE, color: SAGE }}>
              <Github size={13} aria-hidden="true" /> Source
            </a>
          )}
        </div>
      )}
      {viewing !== null && (
        <Lightbox open close={() => setViewing(null)} index={viewing} on={{ view: ({ index }) => setViewing(index) }} slides={shots} styles={{ root: { zIndex: 120 } }} />
      )}
    </article>
  );
}

function ProjectsScreen({ project, onProject, onAisle }: { project: string | null; onProject: (slug: string | null) => void; onAisle: (id: AisleId) => void }) {
  if (project) return <ProjectDetail slug={project} onBack={() => onProject(null)} />;
  return (
    <>
      <Heading kicker="Coming attractions">{vocab.sections.projects}</Heading>
      {CATEGORY_ORDER.map((cat) => {
        const list = catalog.projects.filter((p) => p.category === cat);
        if (!list.length) return null;
        return (
          <section key={cat} className="mb-6">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h3 className={`${OSD} text-sm`} style={{ color: ROSE }}>{vocab.categories[cat]}</h3>
              <button type="button" onClick={() => onAisle(cat)} className={`${OSD} text-[0.65rem] underline-offset-4 hover:underline focus-visible:outline-2`} style={{ color: SAGE }}>
                Walk to the aisle →
              </button>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {list.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onProject(p.id)}
                    className="flex w-full gap-3 rounded-sm border p-2 text-left transition-colors hover:bg-white/5 focus-visible:outline-2"
                    style={{ borderColor: 'rgba(243,230,204,0.2)' }}
                  >
                    {p.image && (
                      <span className="relative block h-16 w-24 shrink-0 overflow-hidden rounded-sm">
                        <Image src={p.image} alt="" fill sizes="96px" className="object-cover" />
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block font-black uppercase leading-tight" style={{ color: AMBER }}>{shortTitle(p.title)}</span>
                      <span className="mt-0.5 line-clamp-2 block text-sm opacity-85">{p.blurb}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}

function ContactScreen({ onCounter }: { onCounter: () => void }) {
  const row = 'flex items-center justify-between gap-3 border-b py-3 hover:opacity-80 focus-visible:outline-2';
  const line = { borderColor: 'rgba(243,230,204,0.2)' };
  return (
    <>
      <Heading kicker="After the credits">{vocab.sections.contact}</Heading>
      <p className="mb-4 leading-relaxed">Open to full-time roles and freelance work. The quickest way to reach me is email.</p>
      <button type="button" onClick={onCounter} className={`${OSD} mb-4 text-xs underline-offset-4 hover:underline focus-visible:outline-2`} style={{ color: SAGE }}>
        Or fill in a membership card at the counter →
      </button>
      <ul>
        <li>
          <a href="mailto:elwisondenampo@gmail.com" className={row} style={line}>
            <span className={`${OSD} text-xs`} style={{ color: SAGE }}>Email</span>
            <span style={{ color: AMBER }}>elwisondenampo@gmail.com</span>
          </a>
        </li>
        <li>
          <a href="https://github.com/Erudi787" target="_blank" rel="noopener noreferrer" className={row} style={line}>
            <span className={`${OSD} text-xs`} style={{ color: SAGE }}>GitHub</span>
            <span style={{ color: AMBER }}>github.com/Erudi787</span>
          </a>
        </li>
        <li>
          <a href="https://www.linkedin.com/in/elwison-denampo-b2042b285/" target="_blank" rel="noopener noreferrer" className={row} style={line}>
            <span className={`${OSD} text-xs`} style={{ color: SAGE }}>LinkedIn</span>
            <span style={{ color: AMBER }}>linkedin.com/in/elwison-denampo</span>
          </a>
        </li>
        <li>
          <a href="/resume/Elwison Denampo Resume.pdf" target="_blank" rel="noopener noreferrer" className={row} style={line}>
            <span className={`${OSD} text-xs`} style={{ color: SAGE }}>Résumé</span>
            <span style={{ color: AMBER }}>PDF</span>
          </a>
        </li>
      </ul>
    </>
  );
}

/**
 * The CRT page. `on` false plays the power-off and then calls `onGone`, so
 * the camera only leans back once the picture has collapsed.
 */
export default function Crt({
  section,
  project,
  on,
  onProject,
  onChange,
  onEject,
  onGone,
  onGo,
  only,
}: {
  section: SectionId;
  project: string | null;
  on: boolean;
  onProject: (slug: string | null) => void;
  onChange: (id: SectionId) => void;
  onEject: () => void;
  onGone: () => void;
  /** Leave the TV and walk somewhere: a genre aisle, or the counter. */
  onGo: (id: StopId) => void;
  /**
   * A TV that only plays one kind of tape (the hybrid's rental corner plays
   * projects): REW / FF step through those tapes instead of the sections.
   */
  only?: 'projects';
}) {
  const body = useRef<HTMLDivElement>(null);
  // What REW / FF step through: the section tapes, or the project tapes.
  const tapes: { key: string; label: string; play: () => void }[] =
    only === 'projects'
      ? PROJECT_ORDER.map((p) => ({ key: p.id, label: shortTitle(p.title), play: () => onProject(p.id) }))
      : PICKS.map((p) => ({ key: p.id, label: vocab.sections[p.id], play: () => onChange(p.id) }));
  const at = tapes.findIndex((t) => t.key === (only ? project : section));
  const prev = at > 0 ? tapes[at - 1] : null;
  const next = at < tapes.length - 1 ? tapes[at + 1] : null;

  useEffect(() => {
    body.current?.scrollTo({ top: 0 });
    body.current?.focus({ preventScroll: true });
  }, [section, project]);

  useEffect(() => {
    if (on) return;
    const id = window.setTimeout(onGone, 380);
    return () => window.clearTimeout(id);
  }, [on, onGone]);

  // Esc: out of a project first, then eject.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !on) return;
      if (document.querySelector('.yarl__root')) return; // the picture viewer owns Esc
      if (project) onProject(null);
      else onEject();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [on, project, onProject, onEject]);

  const btn = `${OSD} inline-flex items-center gap-1.5 rounded-sm px-3 py-2 text-xs transition-colors hover:bg-white/10 focus-visible:outline-2 disabled:opacity-30 disabled:hover:bg-transparent`;
  const label = (id: SectionId) => vocab.sections[id];

  return (
    <div className="absolute inset-x-0 bottom-0 top-14 flex items-stretch justify-center p-2 sm:p-4" data-crt={on ? 'on' : 'off'}>
      <style>{CSS}</style>
      <section
        aria-label={`${label(section)}, playing on the TV`}
        className="relative flex h-full w-full max-w-5xl flex-col overflow-hidden"
        style={{
          borderRadius: '28px / 22px',
          background: 'radial-gradient(ellipse at 50% 45%, #2a1a10 0%, #170e08 60%, #070403 100%)',
          boxShadow: '0 0 0 100vmax rgba(10,6,3,0.55), inset 0 0 80px rgba(0,0,0,0.85), 0 0 40px rgba(255,170,90,0.2)',
          color: PHOSPHOR,
          animation: on ? 'crt-on 0.45s cubic-bezier(.2,.8,.2,1) both, crt-flicker 0.12s steps(2) infinite 0.45s' : 'crt-off 0.38s ease-in both',
        }}
      >
        {/* On-screen display */}
        <div className={`${OSD} crt-glow pointer-events-none flex items-center justify-between px-6 pt-4 text-sm sm:px-9`} style={{ color: OSD_TINT }}>
          <span>
            <span style={{ animation: 'crt-blink 1.2s steps(1) infinite' }}>▶</span> PLAY
          </span>
          <span>SP · CH {String(Math.max(at, 0) + 3).padStart(2, '0')}</span>
        </div>

        <div ref={body} tabIndex={-1} className="crt-glow min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-3 focus:outline-none sm:px-9" style={{ scrollbarColor: `${SAGE} transparent` }}>
          <div key={`${section}:${project}`} style={{ animation: 'crt-in 0.5s ease both' }}>
            {section === 'about' && <AboutScreen />}
            {section === 'experience' && <ExperienceScreen />}
            {section === 'skills' && <SkillsScreen />}
            {section === 'projects' && <ProjectsScreen project={project} onProject={onProject} onAisle={onGo} />}
            {section === 'contact' && <ContactScreen onCounter={() => onGo('counter')} />}
          </div>
        </div>

        {/* Transport */}
        <nav aria-label="Tapes" className="flex items-center justify-between gap-2 border-t px-3 py-2 sm:px-6" style={{ borderColor: 'rgba(243,230,204,0.15)', background: 'rgba(0,0,0,0.25)' }}>
          <button type="button" disabled={!prev} onClick={() => prev?.play()} className={btn} style={{ color: PHOSPHOR }}>
            <Rewind size={14} aria-hidden="true" /> <span className="hidden sm:inline">REW</span>
            {prev && <span className="sr-only sm:not-sr-only sm:opacity-70">· {prev.label}</span>}
            {!prev && <span className="sr-only">No earlier tape</span>}
          </button>
          {/* Red, so the way out is the first thing found */}
          <button type="button" onClick={onEject} className={`${btn} !opacity-100`} style={{ color: '#fff', background: EJECT, boxShadow: `0 0 0 1px ${EJECT_EDGE}, 0 0 14px rgba(226,74,58,0.45)` }}>
            <Square size={13} aria-hidden="true" fill="currentColor" /> Eject
          </button>
          <Counter run={section} className={`${OSD} hidden text-xs sm:inline`} style={{ color: OSD_TINT }} />
          <button type="button" disabled={!next} onClick={() => next?.play()} className={btn} style={{ color: PHOSPHOR }}>
            {next && <span className="sr-only sm:not-sr-only sm:opacity-70">{next.label} ·</span>}
            {!next && <span className="sr-only">No later tape</span>}
            <span className="hidden sm:inline">FF</span> <FastForward size={14} aria-hidden="true" />
          </button>
        </nav>

        {/* Scanlines, curvature shade and a tracking band as a tape starts */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: 'repeating-linear-gradient(180deg, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 2px, rgba(0,0,0,0.22) 3px)',
            boxShadow: 'inset 0 0 120px rgba(0,0,0,0.6)',
            borderRadius: 'inherit',
          }}
        />
        <div
          key={`track:${section}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-10"
          style={{
            background: 'linear-gradient(180deg, transparent, rgba(255,255,255,0.12) 40%, rgba(255,255,255,0.05) 60%, transparent)',
            animation: 'crt-track 0.9s linear 1 both',
          }}
        />
      </section>
    </div>
  );
}
