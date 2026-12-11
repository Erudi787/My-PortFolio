'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';

// At the counter: the membership card is the contact form. It posts to the
// same endpoint with the same payload as the site's other contact forms
// (including the honeypot field), dressed as a rental-store sign-up sheet.

const INK = '#2a1d16';
const PAPER = '#fbf6ea';
const PINK = '#b5615a';
const SUBJECTS = ['Job opportunity', 'Freelance project', 'Collaboration', 'Just saying hi', 'Other'] as const;

const LINKS = [
  { label: 'Email', href: 'mailto:elwisondenampo@gmail.com', text: 'elwisondenampo@gmail.com' },
  { label: 'GitHub', href: 'https://github.com/Erudi787', text: 'Erudi787' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/elwison-denampo-b2042b285/', text: 'elwison-denampo' },
  { label: 'Résumé', href: '/resume/Elwison Denampo Resume.pdf', text: 'PDF' },
];

function MemberForm() {
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<'' | 'sent' | 'error'>('');
  const [error, setError] = useState('');
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
  }, []);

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
        throw new Error(body.error || 'The card did not go through.');
      }
      setStatus('sent');
      form.reset();
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'The card did not go through.');
    } finally {
      setSending(false);
    }
  };

  const label = 'mb-1 block text-[0.7rem] font-black uppercase tracking-[0.2em]';
  const field = 'w-full rounded-none border-0 border-b-2 bg-transparent px-1 py-1.5 text-[0.95rem] focus:bg-white/70 focus:outline-none';
  const line = { borderColor: INK };
  return (
    <form onSubmit={submit} className="space-y-3">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px]" />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="member-name" className={label}>Name</label>
          <input ref={first} id="member-name" name="name" required maxLength={120} autoComplete="name" className={field} style={line} />
        </div>
        <div>
          <label htmlFor="member-email" className={label}>Email</label>
          <input id="member-email" name="email" type="email" required maxLength={254} autoComplete="email" className={field} style={line} />
        </div>
      </div>
      <div>
        <label htmlFor="member-subject" className={label}>Renting for</label>
        {/* The site runs a dark colour scheme; keep the native dropdown light on the card. */}
        <select id="member-subject" name="subject" className={field} style={{ ...line, colorScheme: 'light' }} defaultValue={SUBJECTS[0]}>
          {SUBJECTS.map((s) => (
            <option key={s} style={{ background: PAPER, color: INK }}>{s}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="member-message" className={label}>Message</label>
        <textarea id="member-message" name="message" required rows={4} maxLength={5000} className={`${field} resize-none`} style={line} />
      </div>
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={sending}
          className="rounded-sm border-2 px-5 py-2 text-sm font-black uppercase tracking-wide shadow-[0_2px_0_rgba(42,29,22,0.6),0_6px_14px_rgba(0,0,0,0.28)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
          style={{ borderColor: INK, background: '#d1a447', color: INK }}
        >
          {sending ? 'Stamping…' : 'Sign me up'}
        </button>
        <span className="text-xs opacity-70">No late fees. I reply within a day or two.</span>
      </div>
      <p role="status" className="min-h-5 text-sm font-semibold" style={{ color: status === 'error' ? '#b3261e' : INK }}>
        {status === 'sent' ? 'Card stamped. Your message is on its way, and I will reply soon.' : status === 'error' ? error : ''}
      </p>
    </form>
  );
}

/** Standing at the counter: the membership card, other ways to reach me, and the way back. */
export default function Membership({ onLeave }: { onLeave: () => void }) {
  // Esc heads back to the couch, unless you are typing in the card.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const el = document.activeElement;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
        el.blur();
        return;
      }
      onLeave();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onLeave]);

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 top-14 flex flex-col justify-end gap-3 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-8" data-counter="open">
      <nav aria-label="At the counter" className="pointer-events-auto max-w-sm">
        <p className="mb-2 inline-block -rotate-2 px-2 py-0.5 text-[0.7rem] font-black uppercase tracking-[0.25em]" style={{ background: PINK, color: INK }}>
          The counter
        </p>
        <ul className="hidden flex-wrap gap-2 sm:flex">
          {LINKS.map((l) => (
            <li key={l.label}>
              <a
                href={l.href}
                {...(l.href.startsWith('http') || l.href.endsWith('.pdf') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="block rounded-sm border-2 px-3 py-1.5 text-sm font-bold shadow-[0_2px_0_rgba(42,29,22,0.6),0_6px_14px_rgba(0,0,0,0.28)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                style={{ borderColor: INK, background: PAPER, color: INK }}
              >
                <span className="mr-1.5 text-[0.65rem] font-black uppercase tracking-[0.15em] opacity-60">{l.label}</span>
                {l.text}
              </a>
            </li>
          ))}
        </ul>
        <button type="button" onClick={onLeave} className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#efe6d2]/30 bg-[#2a1d16]/55 px-3 py-1.5 text-sm text-[#efe6d2] backdrop-blur hover:bg-[#2a1d16]/75 focus-visible:outline-2 focus-visible:outline-white">
          <ArrowLeft size={14} aria-hidden="true" /> Back to the couch
        </button>
      </nav>
      <section
        aria-label="Membership card"
        className="pointer-events-auto order-first max-h-[78%] w-full overflow-y-auto rounded-sm border-2 shadow-[0_24px_48px_rgba(0,0,0,0.5)] sm:order-none sm:max-h-full sm:w-[27rem]"
        style={{ borderColor: INK, background: PAPER, color: INK }}
      >
        <header className="flex items-end justify-between gap-3 px-4 py-3" style={{ background: PINK }}>
          <div>
            <p className="text-[0.65rem] font-black uppercase tracking-[0.3em]">Membership application</p>
            <h2 className="text-2xl font-black uppercase leading-none">Get in touch</h2>
          </div>
          <p className="shrink-0 -rotate-3 border-2 px-1.5 py-0.5 text-[0.6rem] font-black uppercase tracking-[0.2em]" style={{ borderColor: INK }}>
            Member No. 0001
          </p>
        </header>
        <div className="px-4 pb-2 pt-4">
          <p className="mb-3 text-sm leading-relaxed">
            Open to full-time roles and freelance work. Fill in the card and it comes straight to my inbox.
          </p>
          <MemberForm />
          {/* Phones: the other ways in, under the card */}
          <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-sm sm:hidden">
            {LINKS.map((l) => (
              <li key={l.label}>
                <a href={l.href} {...(l.href.startsWith('http') || l.href.endsWith('.pdf') ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="font-bold underline underline-offset-2">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
