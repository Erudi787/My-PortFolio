'use client';

import Image from 'next/image';
import Link from 'next/link';
import { type FormEvent, useMemo, useState } from 'react';
import { ArrowLeft, Expand } from 'lucide-react';
import Lightbox from 'yet-another-react-lightbox';
import { shortTitle } from '@/scene-core/content/catalog';
import { projectsData } from '../../../lib/data';
import { isWalk, MENU_ITEMS } from './room-data';

// Shared pieces for the menu and the surfaces your orders arrive on: section
// list, paper palette, ornament, project detail and the contact form.

export type SectionId = 'about' | 'experience' | 'projects' | 'skills' | 'contact';
export type PageId = 'home' | SectionId;

/** The readable sections, in menu order (the arcade and jukebox are things you walk to). */
export const SECTIONS = MENU_ITEMS.filter((m) => !isWalk(m.href)).map((m) => ({ ...m, id: m.id as SectionId }));

export const INK = '#2a1a0e';
export const SOFT = '#5a3a22';
export const RULE = '#7a5638';
export const PAPER = 'linear-gradient(160deg, #f6ead2 0%, #ecdcb9 100%)';
export const COVER = 'linear-gradient(160deg, #7a2f24 0%, #54201a 100%)';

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
  const [viewing, setViewing] = useState<number | null>(null);
  const p = projectsData.find((x) => x.slug === slug);
  // Every picture of the project, for the full-size viewer: the main one, then
  // the screens. Memoised, with the viewer's slides built once: it goes back
  // to its starting picture whenever it is handed a new slides array.
  const shots = useMemo(
    () =>
      p
        ? [
            ...(p.imageUrl ? [{ src: p.imageUrl, alt: `${shortTitle(p.title)}, main screen`, caption: undefined as string | undefined }] : []),
            ...(p.carouselImages ?? []).filter((c) => c.src !== p.imageUrl),
          ]
        : [],
    [p],
  );
  const slides = useMemo(() => shots.map((s) => ({ src: s.src, alt: s.alt, title: s.caption })), [shots]);
  if (!p) return null;
  const view = (src: string) => setViewing(Math.max(0, shots.findIndex((s) => s.src === src)));
  const zoom = 'group relative block w-full cursor-zoom-in overflow-hidden rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2';
  const hint = (
    <span aria-hidden="true" className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
      <Expand size={11} /> View
    </span>
  );
  return (
    <article>
      <button type="button" onClick={onBack} className="mb-3 inline-flex items-center gap-1 text-sm underline-offset-2 hover:underline">
        <ArrowLeft size={14} aria-hidden="true" /> All projects
      </button>
      <h2 className="font-serif text-3xl" style={{ color: INK }}>{shortTitle(p.title)}</h2>
      <p className="mb-4 mt-1 font-mono text-xs" style={{ color: SOFT }}>{[p.year, p.myRole].filter(Boolean).join(' · ')}</p>
      {p.imageUrl && (
        <button type="button" onClick={() => view(p.imageUrl!)} aria-label={`View ${shortTitle(p.title)} main screen full size`} className={`${zoom} mb-5`} style={{ boxShadow: '0 8px 22px rgba(42,26,14,0.28)' }}>
          <Image
            src={p.imageUrl}
            alt={`${shortTitle(p.title)}, main screen`}
            width={1200}
            height={750}
            sizes="(min-width: 768px) 42rem, 100vw"
            className="h-auto w-full"
          />
          {hint}
        </button>
      )}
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
      {p.carouselImages && p.carouselImages.length > 0 && (
        <>
          <h3 className="mb-2 font-serif text-xl font-semibold">Screens</h3>
          <ul className="-mx-1 mb-5 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
            {p.carouselImages.map((img) => (
              <li key={img.src} className="w-64 shrink-0 snap-start">
                <figure>
                  <button type="button" onClick={() => view(img.src)} aria-label={`View ${img.alt} full size`} className={zoom} style={{ boxShadow: '0 6px 16px rgba(42,26,14,0.25)' }}>
                    <Image
                      src={img.src}
                      alt={img.alt}
                      width={640}
                      height={400}
                      sizes="16rem"
                      unoptimized={img.src.endsWith('.gif')}
                      className="h-40 w-full object-cover object-top"
                    />
                    {hint}
                  </button>
                  {img.caption && <figcaption className="mt-1 text-xs" style={{ color: SOFT }}>{img.caption}</figcaption>}
                </figure>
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
      {viewing !== null && (
        <Lightbox
          open
          close={() => setViewing(null)}
          index={viewing}
          on={{ view: ({ index }) => setViewing(index) }}
          slides={slides}
          styles={{ root: { zIndex: 120 } }}
        />
      )}
    </article>
  );
}

const SUBJECTS = ['Job opportunity', 'Freelance project', 'Collaboration', 'Just saying hi', 'Other'] as const;

// The contact form, set on paper. Same endpoint and payload as the site's
// ContactForm (including its honeypot field), styled for the book.
/**
 * `paper` suits the book's cream pages; `napkin` writes on lines in pen ink,
 * with `hand` as the class of the handwriting font for its labels.
 */
export function PaperContactForm({ variant = 'paper', hand = '' }: { variant?: 'paper' | 'napkin'; hand?: string }) {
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

  const napkin = variant === 'napkin';
  const field = napkin
    ? 'w-full border-0 border-b bg-transparent px-1 py-1.5 text-[0.95rem] focus:border-b-2 focus:outline-none'
    : 'w-full rounded-sm border bg-[rgba(255,250,238,0.6)] px-3 py-2 text-[0.95rem] placeholder:text-[#8a6a4e] focus:outline-none focus:ring-2 focus:ring-[#7a5638]';
  const label = napkin ? `block text-2xl leading-none ${hand}` : 'mb-1 block font-serif text-sm font-semibold';
  const line = { borderColor: napkin ? 'rgba(31,42,68,0.4)' : RULE };
  const pen = napkin ? '#1f2a44' : INK;
  return (
    <form onSubmit={submit} className={napkin ? 'space-y-4' : 'space-y-3'} style={napkin ? { color: pen } : undefined}>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px]" />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="book-name" className={label}>Name</label>
          <input id="book-name" name="name" required maxLength={120} className={field} style={line} />
        </div>
        <div>
          <label htmlFor="book-email" className={label}>Email</label>
          <input id="book-email" name="email" type="email" required maxLength={254} className={field} style={line} />
        </div>
      </div>
      <div>
        <label htmlFor="book-subject" className={label}>About</label>
        {/* The site runs a dark colour scheme, which would paint the native
            dropdown black under dark ink; keep this one on paper. */}
        <select id="book-subject" name="subject" className={field} style={{ ...line, colorScheme: 'light' }} defaultValue={SUBJECTS[0]}>
          {SUBJECTS.map((s) => (
            <option key={s} style={{ background: '#fbf8f1', color: pen }}>{s}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="book-message" className={label}>Message</label>
        <textarea id="book-message" name="message" required rows={5} maxLength={5000} className={`${field} resize-none`} style={line} />
      </div>
      <button
        type="submit"
        disabled={sending}
        className="rounded-full px-6 py-2 text-sm font-medium disabled:opacity-60"
        style={{ background: pen, color: '#f6ead2' }}
      >
        {sending ? 'Sending…' : 'Send the note'}
      </button>
      <p role="status" className="min-h-5 text-sm" style={{ color: status === 'error' ? '#9b2c1c' : SOFT }}>
        {status === 'sent' ? 'Thank you. Your note is on its way, and I will reply soon.' : status === 'error' ? error : ''}
      </p>
    </form>
  );
}

