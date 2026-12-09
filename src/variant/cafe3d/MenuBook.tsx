'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import ArcadeCabinet from '@/scene-core/arcade/ArcadeCabinet';
import { CATEGORY_ORDER, catalog, shortTitle } from '@/scene-core/content/catalog';
import { vocab } from '@/variant/vocab';
import { projectsData } from '../../../lib/data';
import { experiences } from '../../../lib/experience';
import { MENU_ITEMS } from './room-data';

type PageId = 'home' | 'about' | 'experience' | 'projects' | 'skills' | 'contact';

const INK = '#2a1a0e';
const SOFT = '#5a3a22';
const RULE = '#7a5638';

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-4 font-serif text-3xl" style={{ color: INK }}>
      {children}
    </h2>
  );
}

function Leader() {
  return <span aria-hidden="true" className="min-w-4 flex-1 translate-y-[-3px] border-b border-dotted" style={{ borderColor: RULE }} />;
}

function ProjectDetail({ slug, onBack }: { slug: string; onBack: () => void }) {
  const p = projectsData.find((x) => x.slug === slug);
  if (!p) return null;
  return (
    <article>
      <button type="button" onClick={onBack} className="mb-3 inline-flex items-center gap-1 text-sm underline-offset-2 hover:underline">
        <ArrowLeft size={14} aria-hidden="true" /> All projects
      </button>
      <h2 className="font-serif text-3xl" style={{ color: INK }}>{shortTitle(p.title)}</h2>
      <p className="mb-4 mt-1 font-mono text-xs" style={{ color: SOFT }}>{[p.year, p.myRole].filter(Boolean).join(' · ')}</p>
      <p className="mb-4 whitespace-pre-line">{p.longDescription}</p>
      <h3 className="mb-1 font-serif text-xl font-semibold">What I built</h3>
      <ul className="mb-4 list-disc space-y-1 pl-5 text-sm">
        {[...p.backendFeatures, ...(p.frontendFeatures ?? [])].map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      {p.challengesAndSolutions.length > 0 && (
        <>
          <h3 className="mb-1 font-serif text-xl font-semibold">Challenges</h3>
          <ul className="mb-4 space-y-2 text-sm">
            {p.challengesAndSolutions.map((c) => (
              <li key={c.challenge}>
                <span className="font-semibold">{c.challenge}</span>
                <span className="block" style={{ color: SOFT }}>{c.solution}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <ul className="mb-4 flex flex-wrap gap-1.5">
        {p.techStack.map((t) => (
          <li key={t} className="rounded-full border px-2.5 py-0.5 text-xs" style={{ borderColor: RULE }}>{t}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3 text-sm">
        {p.liveDemoUrl && (
          <a href={p.liveDemoUrl} target="_blank" rel="noopener noreferrer" className="rounded-full px-4 py-1.5 font-medium" style={{ background: INK, color: '#f6ead2' }}>
            Live demo
          </a>
        )}
        {p.githubUrl && (
          <a href={p.githubUrl} target="_blank" rel="noopener noreferrer" className="rounded-full border px-4 py-1.5" style={{ borderColor: INK }}>
            Source
          </a>
        )}
        <Link href={`/projects/${p.slug}`} className="rounded-full border px-4 py-1.5" style={{ borderColor: INK }}>
          Full case study
        </Link>
      </div>
    </article>
  );
}

function Page({ id, project, onProject }: { id: PageId; project: string | null; onProject: (slug: string | null) => void }) {
  const { about, capabilities } = catalog;
  switch (id) {
    case 'about':
      return (
        <>
          <Heading>{vocab.sections.about}</Heading>
          <p className="mb-4 text-sm" style={{ color: SOFT }}>{about.headline} · {about.location}</p>
          <div className="space-y-3">
            {about.bio.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <h3 className="mb-2 mt-6 font-serif text-xl font-semibold">What I bring</h3>
          <ul className="space-y-3">
            {capabilities.map((c) => (
              <li key={c.id}>
                <p className="font-semibold">{c.title}</p>
                <p className="text-sm" style={{ color: SOFT }}>{c.body}</p>
              </li>
            ))}
          </ul>
        </>
      );
    case 'experience':
      return (
        <>
          <Heading>{vocab.sections.experience}</Heading>
          <div className="space-y-6">
            {experiences.map((e) => (
              <article key={e.id}>
                <header className="flex items-baseline gap-2">
                  <h3 className="font-serif text-xl font-semibold">{e.title}</h3>
                  <Leader />
                  <span className="font-mono text-xs" style={{ color: SOFT }}>{e.period}</span>
                </header>
                <p className="text-sm" style={{ color: SOFT }}>{e.company} · {e.location}</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                  {e.description.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </>
      );
    case 'projects':
      if (project) return <ProjectDetail slug={project} onBack={() => onProject(null)} />;
      return (
        <>
          <Heading>{vocab.sections.projects}</Heading>
          <p className="mb-5 text-sm" style={{ color: SOFT }}>{vocab.projectsIntro}</p>
          <div className="space-y-6">
            {CATEGORY_ORDER.map((cat) => {
              const list = catalog.projects.filter((p) => p.category === cat);
              if (list.length === 0) return null;
              return (
                <section key={cat}>
                  <h3 className="mb-2 border-b pb-1 font-serif text-xl font-semibold" style={{ borderColor: RULE }}>{vocab.categories[cat]}</h3>
                  <ul className="space-y-3">
                    {list.map((p) => (
                      <li key={p.id}>
                        <button type="button" onClick={() => onProject(p.id)} className="-mx-2 block w-[calc(100%+1rem)] rounded-sm px-2 py-1 text-left hover:bg-[rgba(122,86,56,0.14)] focus-visible:outline focus-visible:outline-2">
                          <span className="flex items-baseline gap-2">
                            <span className="font-semibold">{shortTitle(p.title)}</span>
                            <Leader />
                            <span className="font-mono text-xs" style={{ color: SOFT }}>{p.when}</span>
                          </span>
                          <span className="block text-sm" style={{ color: SOFT }}>{p.blurb}</span>
                          <span className="block text-xs italic" style={{ color: SOFT }}>{p.tags.slice(0, 5).join(' · ')}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </>
      );
    case 'skills':
      return (
        <>
          <Heading>{vocab.sections.skills}</Heading>
          <div className="space-y-5">
            {catalog.skills.map((g) => (
              <section key={g.id}>
                <h3 className="font-serif text-xl font-semibold">{g.title}</h3>
                <p className="mb-2 text-sm" style={{ color: SOFT }}>{g.blurb}</p>
                <ul className="flex flex-wrap gap-1.5">
                  {g.tags.map((t) => (
                    <li key={t} className="rounded-full border px-2.5 py-0.5 text-xs" style={{ borderColor: RULE }}>{t}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      );
    case 'contact':
      return (
        <>
          <Heading>{vocab.sections.contact}</Heading>
          <p className="mb-5">Have a project, a role or a question? Send a message and I will reply.</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/contact" className="rounded-full px-5 py-2 text-sm font-medium" style={{ background: INK, color: '#f6ead2' }}>
              Send a message
            </Link>
            <a href="/resume/Elwison Denampo Resume.pdf" download className="rounded-full border px-5 py-2 text-sm" style={{ borderColor: INK }}>
              Download CV
            </a>
          </div>
        </>
      );
    default:
      return (
        <>
          <Heading>{about.name}</Heading>
          <p className="mb-3" style={{ color: SOFT }}>{about.headline} · {about.location}</p>
          <p>Choose a page from the contents to read it.</p>
        </>
      );
  }
}

// The menu on the table: closed it is a cover, opened it is a two-page spread.
// The left page is the contents (the site navigation); each entry turns the
// right page to that section, so the visitor reads inside the menu.
export default function MenuBook({ visible, onReadingChange }: { visible: boolean; onReadingChange?: (reading: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState<PageId>('home');
  const [project, setProject] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const openBtn = useRef<HTMLButtonElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    onReadingChange?.(open);
  }, [open, onReadingChange]);

  // Animate in after the first paint of the open state.
  useEffect(() => {
    if (!open) {
      setShown(false);
      return;
    }
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, [open]);

  // Esc: back to the contents on a page, then close the book.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('[role="dialog"]')) return; // arcade dialog owns Esc
      if (project) setProject(null);
      else if (page !== 'home') setPage('home');
      else {
        setOpen(false);
        openBtn.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, page, project]);

  useEffect(() => {
    pageRef.current?.scrollTo({ top: 0 });
  }, [page, project]);

  const keyframes = '@keyframes menu-page-in{from{opacity:0;transform:translateX(18px) rotateY(-8deg)}to{opacity:1;transform:none}}';
  const hiddenStyle = { opacity: 0, transform: 'translateY(24px)', pointerEvents: 'none' as const };

  return (
    <div
      inert={!visible}
      className="absolute inset-x-0 bottom-0 flex justify-center px-3 pb-3 sm:pb-6"
      style={{ transition: 'opacity 0.9s ease, transform 0.9s ease', ...(visible ? { opacity: 1, transform: 'none' } : hiddenStyle), pointerEvents: 'none' }}
    >
      <style>{keyframes}</style>
      {!open ? (
        <button
          ref={openBtn}
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={false}
          className="pointer-events-auto group relative rounded-sm px-10 py-7 text-center shadow-2xl transition-transform hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
          style={{
            background: 'linear-gradient(160deg, #7a2f24 0%, #54201a 100%)',
            color: '#f6ead2',
            boxShadow: '0 24px 60px rgba(0,0,0,0.6), inset 0 0 0 2px rgba(246,234,210,0.35)',
            transform: 'rotate(-1.5deg)',
          }}
        >
          <span className="block font-serif text-xs uppercase tracking-[0.3em] opacity-80">{vocab.place}</span>
          <span className="mt-1 block font-serif text-4xl">Menu</span>
          <span className="mt-3 block text-sm opacity-80 group-hover:opacity-100">Tap to open</span>
        </button>
      ) : (
        <section
          aria-label="Menu"
          className="pointer-events-auto relative grid w-full max-w-4xl overflow-hidden rounded-sm md:grid-cols-[17rem_1fr]"
          style={{
            height: 'min(68vh, 34rem)',
            background: 'linear-gradient(160deg, #f6ead2 0%, #ecdcb9 100%)',
            color: INK,
            boxShadow: '0 30px 80px rgba(0,0,0,0.65), inset 0 0 0 1px rgba(90,58,34,0.25)',
            opacity: shown ? 1 : 0,
            transform: shown ? 'perspective(1600px) rotateX(0deg) scale(1)' : 'perspective(1600px) rotateX(35deg) scale(0.9)',
            transformOrigin: 'bottom center',
            transition: 'opacity 0.5s ease, transform 0.6s cubic-bezier(.2,.8,.2,1)',
          }}
        >
          {/* Left page: contents */}
          <nav
            aria-label="Contents"
            className={`${page === 'home' ? 'flex' : 'hidden md:flex'} flex-col border-r px-6 py-6`}
            style={{ borderColor: 'rgba(90,58,34,0.3)' }}
          >
            <p className="text-center font-serif text-xs uppercase tracking-[0.3em]" style={{ color: RULE }}>{vocab.place}</p>
            <p className="mb-4 mt-1 text-center font-serif text-3xl">Menu</p>
            <ul className="m-0 flex-1 list-none space-y-1 p-0">
              {MENU_ITEMS.map((item) => {
                const cls = 'block w-full rounded-sm px-2 py-2 text-left transition-colors hover:bg-[rgba(122,86,56,0.14)] focus-visible:outline focus-visible:outline-2';
                const inner = (
                  <>
                    <span className="block font-serif text-xl font-semibold">{item.label}</span>
                    <span className="block text-xs" style={{ color: SOFT }}>{item.blurb}</span>
                  </>
                );
                return (
                  <li key={item.id}>
                    {item.href === 'arcade' ? (
                      <ArcadeCabinet className={cls}>{inner}</ArcadeCabinet>
                    ) : (
                      <button
                        type="button"
                        className={cls}
                        aria-current={page === item.id ? 'page' : undefined}
                        style={page === item.id ? { background: 'rgba(122,86,56,0.2)' } : undefined}
                        onClick={() => {
                          setProject(null);
                          setPage(item.id as PageId);
                        }}
                      >
                        {inner}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Right page: the section */}
          <div
            ref={pageRef}
            className={`${page === 'home' ? 'hidden md:block' : 'block'} overflow-y-auto px-6 py-6 text-[0.95rem] leading-relaxed md:px-9`}
            tabIndex={-1}
          >
            {page !== 'home' && (
              <button
                type="button"
                onClick={() => setPage('home')}
                className="mb-3 inline-flex items-center gap-1 text-sm underline-offset-2 hover:underline md:hidden"
              >
                <ArrowLeft size={14} aria-hidden="true" /> Contents
              </button>
            )}
            <div key={`${page}:${project}`} style={{ animation: 'menu-page-in 0.45s cubic-bezier(.2,.8,.2,1)' }}>
              <Page id={page} project={project} onProject={setProject} />
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setPage('home');
            }}
            aria-label="Close the menu"
            className="absolute right-2 top-2 rounded-full p-1.5 hover:bg-[rgba(122,86,56,0.18)] focus-visible:outline focus-visible:outline-2"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </section>
      )}
    </div>
  );
}
