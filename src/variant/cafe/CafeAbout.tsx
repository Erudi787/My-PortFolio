import Link from 'next/link';
import { catalog } from '@/scene-core/content/catalog';
import { vocab } from '../vocab';
import CafePageHeader from './CafePageHeader';

// "House story": the person behind the counter and what the kitchen is good at.
export default function CafeAbout() {
  const { about, capabilities } = catalog;
  return (
    <section className="container mx-auto max-w-4xl px-4 py-12">
      <CafePageHeader title={vocab.sections.about} blurb={`${about.headline} · ${about.location}`} />
      <div className="space-y-4 rounded-3xl border border-border bg-card/60 p-6 text-lg md:p-10">
        {about.bio.map((p) => (
          <p key={p} className="text-muted-foreground">{p}</p>
        ))}
      </div>

      <h2 className="mb-4 mt-12 text-center text-2xl font-semibold text-primary">House rules</h2>
      <ul className="grid gap-4 sm:grid-cols-2">
        {capabilities.map((c) => (
          <li key={c.id} className="rounded-2xl border border-border bg-card p-5">
            <h3 className="font-semibold">{c.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{c.body}</p>
          </li>
        ))}
      </ul>

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link href="/contact" className="cosmic-button">Book a table</Link>
        <a
          href="/resume/Elwison Denampo Resume.pdf"
          download
          className="rounded-full border border-primary px-6 py-2 text-primary hover:bg-primary/10"
        >
          Take the recipe card (CV)
        </a>
      </div>
    </section>
  );
}
