'use client';

import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { CATEGORY_ORDER, catalog, shortTitle } from '@/scene-core/content/catalog';
import { vocab } from '@/variant/vocab';
import { projectsData } from '../../../lib/data';
import { experiences } from '../../../lib/experience';
import { MENU_ITEMS } from './room-data';

// The site's sections as they read in the cafe: content shared by the menu
// (its host page) and the surfaces your orders arrive on.

export type SectionId = 'about' | 'experience' | 'projects' | 'skills' | 'contact';
export type PageId = 'home' | SectionId;

/** The readable sections, in menu order (the arcade is a cabinet, not a page). */
export const SECTIONS = MENU_ITEMS.filter((m) => m.href !== 'arcade').map((m) => ({ ...m, id: m.id as SectionId }));

export const INK = '#2a1a0e';
export const SOFT = '#5a3a22';
export const RULE = '#7a5638';
export const PAPER = 'linear-gradient(160deg, #f6ead2 0%, #ecdcb9 100%)';
export const COVER = 'linear-gradient(160deg, #7a2f24 0%, #54201a 100%)';
const RESUME = '/resume/Elwison Denampo Resume.pdf';

export function Leader() {
  return <span aria-hidden="true" className="min-w-4 flex-1 translate-y-[-3px] border-b border-dotted" style={{ borderColor: RULE }} />;
}

export function Ornament() {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 16" className="mx-auto h-4 w-28" style={{ color: RULE }}>
      <path d="M2 8h44M74 8h44" stroke="currentColor" strokeWidth="1" />
      <path d="M60 2c-5 0-8 3-8 6s3 6 8 6 8-3 8-6-3-6-8-6Zm0 3c2 1 2 5 0 6" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="49" cy="8" r="1.3" fill="currentColor" />
      <circle cx="71" cy="8" r="1.3" fill="currentColor" />
    </svg>
  );
}

export function ProjectDetail({ slug, onBack }: { slug: string; onBack: () => void }) {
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
export function PaperContactForm() {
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

export function Page({ id, project, onProject }: { id: PageId; project: string | null; onProject: (slug: string | null) => void }) {
  const { about, capabilities } = catalog;
  switch (id) {
    case 'about':
      return (
        <>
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
export function TitlePage({ index, label, blurb }: { index: number; label: string; blurb: string }) {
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
