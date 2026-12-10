'use client';

import Link from 'next/link';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { CATEGORY_ORDER, catalog, shortTitle } from '@/scene-core/content/catalog';
import { vocab } from '@/variant/vocab';
import { projectsData } from '../../../lib/data';
import { experiences } from '../../../lib/experience';
import { MENU_ITEMS } from './room-data';

export type PageId = 'home' | 'about' | 'experience' | 'projects' | 'skills' | 'contact';

/** The book is controlled by the scene so the top nav can open it at a page. */
export interface BookState {
  open: boolean;
  page: PageId;
  project: string | null;
}
export const CLOSED_BOOK: BookState = { open: false, page: 'home', project: null };

/** The readable sections, in menu order (the arcade is a cabinet, not a page). */
export const SECTIONS = MENU_ITEMS.filter((m) => m.href !== 'arcade').map((m) => ({ ...m, id: m.id as Exclude<PageId, 'home'> }));

const INK = '#2a1a0e';
const SOFT = '#5a3a22';
const RULE = '#7a5638';
const PAPER = 'linear-gradient(160deg, #f6ead2 0%, #ecdcb9 100%)';
const COVER = 'linear-gradient(160deg, #7a2f24 0%, #54201a 100%)';
const RESUME = '/resume/Elwison Denampo Resume.pdf';

// The left page carries the section title on wide screens, so the in-page
// heading only shows on the single-page phone layout.
function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-4 font-serif text-3xl md:hidden" style={{ color: INK }}>
      {children}
    </h2>
  );
}

function Leader() {
  return <span aria-hidden="true" className="min-w-4 flex-1 translate-y-[-3px] border-b border-dotted" style={{ borderColor: RULE }} />;
}

function Ornament() {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 16" className="mx-auto h-4 w-28" style={{ color: RULE }}>
      <path d="M2 8h44M74 8h44" stroke="currentColor" strokeWidth="1" />
      <path d="M60 2c-5 0-8 3-8 6s3 6 8 6 8-3 8-6-3-6-8-6Zm0 3c2 1 2 5 0 6" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="49" cy="8" r="1.3" fill="currentColor" />
      <circle cx="71" cy="8" r="1.3" fill="currentColor" />
    </svg>
  );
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

const SUBJECTS = ['Job opportunity', 'Freelance project', 'Collaboration', 'Just saying hi', 'Other'] as const;

// The contact form, set on paper. Same endpoint and payload as the site's
// ContactForm (including its honeypot field), styled for the book.
function PaperContactForm() {
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<'' | 'sent' | 'error'>('');
  const [error, setError] = useState('');

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setSending(true);
    setStatus('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: String(fd.get('name') ?? ''),
          email: String(fd.get('email') ?? ''),
          subject: String(fd.get('subject') ?? 'Other'),
          message: String(fd.get('message') ?? ''),
          website: String(fd.get('website') ?? ''),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'The message did not send.');
      }
      setStatus('sent');
      form.reset();
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'The message did not send.');
    } finally {
      setSending(false);
    }
  };

  const field = 'w-full rounded-sm border bg-[rgba(255,250,238,0.6)] px-3 py-2 text-[0.95rem] placeholder:text-[#8a6a4e] focus:outline-none focus:ring-2 focus:ring-[#7a5638]';
  const label = 'mb-1 block font-serif text-sm font-semibold';
  return (
    <form onSubmit={submit} className="space-y-3">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px]" />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="book-name" className={label}>Name</label>
          <input id="book-name" name="name" required maxLength={120} className={field} style={{ borderColor: RULE }} />
        </div>
        <div>
          <label htmlFor="book-email" className={label}>Email</label>
          <input id="book-email" name="email" type="email" required maxLength={254} className={field} style={{ borderColor: RULE }} />
        </div>
      </div>
      <div>
        <label htmlFor="book-subject" className={label}>About</label>
        <select id="book-subject" name="subject" className={field} style={{ borderColor: RULE }} defaultValue={SUBJECTS[0]}>
          {SUBJECTS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="book-message" className={label}>Message</label>
        <textarea id="book-message" name="message" required rows={5} maxLength={5000} className={`${field} resize-none`} style={{ borderColor: RULE }} />
      </div>
      <button
        type="submit"
        disabled={sending}
        className="rounded-full px-6 py-2 text-sm font-medium disabled:opacity-60"
        style={{ background: INK, color: '#f6ead2' }}
      >
        {sending ? 'Sending…' : 'Send the note'}
      </button>
      <p role="status" className="min-h-5 text-sm" style={{ color: status === 'error' ? '#9b2c1c' : SOFT }}>
        {status === 'sent' ? 'Thank you. Your note is on its way, and I will reply soon.' : status === 'error' ? error : ''}
      </p>
    </form>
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
            {about.bio.map((p, i) => (
              <p key={p} className={i === 0 ? 'first-letter:float-left first-letter:mr-2 first-letter:font-serif first-letter:text-5xl first-letter:leading-[0.85]' : undefined}>
                {p}
              </p>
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
                        <button type="button" onClick={() => onProject(p.id)} className="-mx-2 block w-[calc(100%+1rem)] rounded-sm px-2 py-1 text-left hover:bg-[rgba(122,86,56,0.14)] focus-visible:outline-2">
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
          <p className="mb-4">Have a project, a role or a question? Leave a note and I will reply.</p>
          <PaperContactForm />
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-4 text-sm" style={{ borderColor: RULE }}>
            <span style={{ color: SOFT }}>{catalog.about.location}</span>
            <a href={RESUME} download className="underline underline-offset-2">Download CV</a>
            <Link href="/contact" className="underline underline-offset-2">Contact page</Link>
          </div>
        </>
      );
    default:
      return (
        <div className="flex h-full flex-col justify-center text-center">
          <p className="font-serif text-xs uppercase tracking-[0.3em]" style={{ color: RULE }}>Today&rsquo;s host</p>
          <h2 className="mt-2 font-serif text-4xl" style={{ color: INK }}>{about.name}</h2>
          <p className="mt-2" style={{ color: SOFT }}>{about.headline}</p>
          <div className="my-5">
            <Ornament />
          </div>
          <p className="mx-auto max-w-xs text-sm" style={{ color: SOFT }}>Choose a page from the contents. Each one opens here for you to read.</p>
        </div>
      );
  }
}

// The section's title page: what the visitor sees first when the book turns to it.
function TitlePage({ index, label, blurb }: { index: number; label: string; blurb: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <p className="font-serif text-xs uppercase tracking-[0.35em]" style={{ color: RULE }}>No. {String(index + 1).padStart(2, '0')}</p>
      <h2 className="mt-3 font-serif text-5xl lg:text-6xl" style={{ color: INK }}>{label}</h2>
      <p className="mt-3 font-serif text-lg italic" style={{ color: SOFT }}>{blurb}</p>
      <div className="mt-6">
        <Ornament />
      </div>
    </div>
  );
}

const CLOSED_STYLE = { opacity: 0, transform: 'translateY(24px)', pointerEvents: 'none' as const };

// The menu you pick up off the table: opened, it is a two-page spread.
// The cover swings open on its spine to the contents; each section opens on a
// title page (left) facing its text (right), with Previous / Next at the foot.
export default function MenuBook({
  visible,
  book,
  onBook,
  onArcade,
}: {
  visible: boolean;
  book: BookState;
  onBook: (next: BookState) => void;
  /** The arcade is not a page: you get up and walk over to the cabinet. */
  onArcade: () => void;
}) {
  const { open, page, project } = book;
  const [shown, setShown] = useState(false);
  const [coverOpen, setCoverOpen] = useState(false);
  const [coverGone, setCoverGone] = useState(false);
  const openBtn = useRef<HTMLButtonElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(open);

  // Opening: the 3D menu lifts off the table first (≈0.5 s), then the spread
  // takes over from it and the cover swings over the spine.
  useEffect(() => {
    if (!open) {
      setShown(false);
      setCoverOpen(false);
      setCoverGone(false);
      if (wasOpen.current) openBtn.current?.focus();
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lift = reduce ? 0 : 480;
    let raf = 0;
    const reveal = window.setTimeout(() => {
      setShown(true);
      raf = requestAnimationFrame(() => setCoverOpen(true));
    }, lift);
    const gone = window.setTimeout(() => setCoverGone(true), reduce ? 0 : lift + 1300);
    pageRef.current?.focus({ preventScroll: true });
    return () => {
      window.clearTimeout(reveal);
      cancelAnimationFrame(raf);
      window.clearTimeout(gone);
    };
  }, [open]);

  // Esc steps back: project, then contents, then close the book.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('[role="dialog"]')) return; // arcade dialog owns Esc
      if (project) onBook({ ...book, project: null });
      else if (page !== 'home') onBook({ ...book, page: 'home' });
      else onBook({ ...book, open: false });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, page, project, book, onBook]);

  useEffect(() => {
    pageRef.current?.scrollTo({ top: 0 });
  }, [page, project]);

  const go = (id: PageId) => onBook({ open: true, page: id, project: null });
  const at = SECTIONS.findIndex((s) => s.id === page);
  const current = at >= 0 ? SECTIONS[at] : null;
  const prev = at > 0 ? SECTIONS[at - 1] : null;
  const next = at >= 0 && at < SECTIONS.length - 1 ? SECTIONS[at + 1] : null;

  const keyframes =
    '@keyframes menu-page-in{from{opacity:0;transform:translateX(18px) rotateY(-8deg)}to{opacity:1;transform:none}}' +
    '@keyframes menu-title-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}' +
    '@media (prefers-reduced-motion: reduce){[data-book-anim]{animation:none!important;transition:none!important}}';

  return (
    <div
      inert={!visible}
      className={`absolute inset-x-0 bottom-0 flex justify-center px-2 sm:px-4 ${open ? 'top-14 items-center pb-2 sm:pb-4' : 'top-auto pb-3 sm:pb-6'}`}
      style={{ transition: 'opacity 0.9s ease, transform 0.9s ease', ...(visible ? { opacity: 1, transform: 'none' } : CLOSED_STYLE), pointerEvents: 'none' }}
    >
      <style>{keyframes}</style>
      {!open ? (
        // The menu itself lies on the table in the 3D room (tap it there);
        // this is the same action for keyboards, screen readers and small screens.
        <button
          ref={openBtn}
          type="button"
          onClick={() => onBook({ ...book, open: true })}
          aria-expanded={false}
          className="pointer-events-auto rounded-full border border-amber-100/40 bg-black/45 px-5 py-2 font-serif text-sm italic text-amber-50 shadow-lg backdrop-blur transition-colors hover:border-amber-100/80 hover:bg-black/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          Pick up the menu
        </button>
      ) : (
        <section
          aria-label="Menu"
          data-book-anim
          className="pointer-events-auto relative grid h-full w-full max-w-6xl md:grid-cols-2"
          style={{
            maxHeight: '48rem',
            perspective: '3200px',
            opacity: shown ? 1 : 0,
            transform: shown ? 'translateY(0) scale(1)' : 'translateY(40px) scale(0.94)',
            transition: 'opacity 0.45s ease, transform 0.6s cubic-bezier(.2,.8,.2,1)',
          }}
        >
          {/* Paper and binding */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-sm"
            style={{ background: PAPER, boxShadow: '0 30px 90px rgba(0,0,0,0.7), 0 0 0 6px #4a1c16, 0 0 0 7px rgba(246,234,210,0.2)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-16 -translate-x-1/2 md:block"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(90,58,34,0.16) 45%, rgba(60,36,20,0.28) 50%, rgba(90,58,34,0.16) 55%, transparent)' }}
          />

          {/* Left page: the contents, or the section's title page */}
          <div className={`${page === 'home' ? 'flex' : 'hidden md:flex'} relative min-h-0 flex-col px-6 py-6 md:px-10 md:py-8`} style={{ color: INK }}>
            <p className="text-center font-serif text-xs uppercase tracking-[0.3em]" style={{ color: RULE }}>{vocab.place}</p>
            {page === 'home' ? (
              <nav aria-label="Contents" className="mt-1 flex min-h-0 flex-1 flex-col">
                <p className="mb-4 text-center font-serif text-4xl">Menu</p>
                <ul className="m-0 min-h-0 flex-1 list-none space-y-1 overflow-y-auto p-0">
                  {MENU_ITEMS.map((item, i) => {
                    const cls = 'flex w-full items-baseline gap-3 rounded-sm px-2 py-2.5 text-left transition-colors hover:bg-[rgba(122,86,56,0.14)] focus-visible:outline-2';
                    const inner = (
                      <>
                        <span className="w-6 shrink-0 font-mono text-xs" style={{ color: RULE }}>{String(i + 1).padStart(2, '0')}</span>
                        <span className="flex-1">
                          <span className="block font-serif text-2xl font-semibold">{item.label}</span>
                          <span className="block text-sm" style={{ color: SOFT }}>{item.blurb}</span>
                        </span>
                      </>
                    );
                    return (
                      <li key={item.id}>
                        {item.href === 'arcade' ? (
                          <button type="button" className={cls} onClick={onArcade}>
                            {inner}
                          </button>
                        ) : (
                          <button type="button" className={cls} onClick={() => go(item.id as PageId)}>
                            {inner}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </nav>
            ) : (
              current && (
                <div key={page} data-book-anim className="min-h-0 flex-1" style={{ animation: 'menu-title-in 0.6s ease' }}>
                  <TitlePage index={at} label={current.label} blurb={current.blurb} />
                </div>
              )
            )}
          </div>

          {/* Right page: the section's text */}
          <div className={`${page === 'home' ? 'hidden md:flex' : 'flex'} relative min-h-0 flex-col`} style={{ color: INK }}>
            <div
              ref={pageRef}
              tabIndex={-1}
              className="min-h-0 flex-1 overflow-y-auto px-6 pb-4 pt-10 text-[0.98rem] leading-relaxed focus:outline-none md:px-10 md:pt-8"
            >
              {current && (
                <p className="mb-1 font-mono text-xs uppercase tracking-[0.25em] md:hidden" style={{ color: RULE }}>
                  No. {String(at + 1).padStart(2, '0')}
                </p>
              )}
              <div key={`${page}:${project}`} data-book-anim className="h-full" style={{ animation: 'menu-page-in 0.45s cubic-bezier(.2,.8,.2,1)' }}>
                <Page id={page} project={project} onProject={(slug) => onBook({ ...book, project: slug })} />
              </div>
            </div>

            {current && (
              <nav aria-label="Pages" className="flex items-center justify-between gap-2 border-t px-4 py-3 text-sm md:px-8" style={{ borderColor: 'rgba(90,58,34,0.3)' }}>
                {prev ? (
                  <button type="button" onClick={() => go(prev.id)} className="inline-flex items-center gap-1 rounded-sm px-2 py-1 hover:bg-[rgba(122,86,56,0.14)]">
                    <ArrowLeft size={14} aria-hidden="true" /> {prev.label}
                  </button>
                ) : (
                  <span />
                )}
                <button type="button" onClick={() => go('home')} className="rounded-sm px-2 py-1 font-serif italic underline-offset-2 hover:underline">
                  Back to the menu
                </button>
                {next ? (
                  <button type="button" onClick={() => go(next.id)} className="inline-flex items-center gap-1 rounded-sm px-2 py-1 hover:bg-[rgba(122,86,56,0.14)]">
                    {next.label} <ArrowRight size={14} aria-hidden="true" />
                  </button>
                ) : (
                  <span />
                )}
              </nav>
            )}
          </div>

          {/* The cover, swinging open on the spine */}
          {!coverGone && (
            <div
              aria-hidden="true"
              data-book-anim
              className="pointer-events-none absolute inset-y-0 right-0 w-full md:w-1/2"
              style={{
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                transform: coverOpen ? 'rotateY(-178deg)' : 'rotateY(0deg)',
                transition: 'transform 1.1s cubic-bezier(.45,.05,.25,1)',
              }}
            >
              <div
                className="absolute inset-0 flex flex-col items-center justify-center rounded-r-sm text-center"
                style={{ background: COVER, color: '#f6ead2', backfaceVisibility: 'hidden', boxShadow: 'inset 0 0 0 10px #54201a, inset 0 0 0 12px rgba(246,234,210,0.35)' }}
              >
                <span className="font-serif text-xs uppercase tracking-[0.35em] opacity-80">{vocab.place}</span>
                <span className="mt-2 font-serif text-6xl">Menu</span>
              </div>
              <div className="absolute inset-0 rounded-l-sm" style={{ background: '#e9d6b0', transform: 'rotateY(180deg)', backfaceVisibility: 'hidden' }} />
            </div>
          )}

          <button
            type="button"
            onClick={() => onBook({ ...book, open: false })}
            aria-label="Close the menu"
            className="absolute right-2 top-2 z-10 rounded-full p-1.5 hover:bg-[rgba(122,86,56,0.18)] focus-visible:outline-2"
            style={{ color: INK }}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </section>
      )}
    </div>
  );
}
