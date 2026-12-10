// Server-rendered, semantic HTML for all portfolio content. This is the SEO,
// no-JS and screen-reader surface: variants position it as their hotspot layer
// or show it as the "Plain view", and never fork the content.
import Link from 'next/link';
import { catalog } from '../content/catalog';
import { vocab } from '../../variant/vocab';

export function PlainAbout() {
  const { about, capabilities } = catalog;
  return (
    <section aria-labelledby="plain-about" className="space-y-4">
      <h2 id="plain-about" className="text-2xl font-bold">{vocab.sections.about}</h2>
      <p className="text-lg font-semibold">{about.headline}</p>
      {about.bio.map((p) => (
        <p key={p} className="text-muted-foreground">{p}</p>
      ))}
      <ul className="space-y-3">
        {capabilities.map((c) => (
          <li key={c.id}>
            <h3 className="font-semibold">{c.title}</h3>
            <p className="text-muted-foreground">{c.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PlainExperience() {
  return (
    <section aria-labelledby="plain-experience" className="space-y-6">
      <h2 id="plain-experience" className="text-2xl font-bold">{vocab.sections.experience}</h2>
      {catalog.experience.map((e) => (
        <article key={e.id} className="space-y-2">
          <h3 className="text-lg font-semibold">{e.title}</h3>
          <p className="text-muted-foreground">
            {e.subtitle} · <span>{e.when}</span>
          </p>
          <p>{e.blurb}</p>
          <p className="text-sm text-muted-foreground">{e.tags.join(', ')}</p>
        </article>
      ))}
    </section>
  );
}

export function PlainSkills() {
  return (
    <section aria-labelledby="plain-skills" className="space-y-6">
      <h2 id="plain-skills" className="text-2xl font-bold">{vocab.sections.skills}</h2>
      {catalog.skills.map((g) => (
        <div key={g.id}>
          <h3 className="font-semibold">{g.title}</h3>
          <p className="text-muted-foreground">{g.blurb}</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {g.tags.map((t) => (
              <li key={t} className="rounded-full border border-border px-3 py-1 text-sm">{t}</li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

export function PlainProjects() {
  return (
    <section aria-labelledby="plain-projects" className="space-y-6">
      <h2 id="plain-projects" className="text-2xl font-bold">{vocab.sections.projects}</h2>
      <ul className="space-y-6">
        {catalog.projects.map((p) => (
          <li key={p.id}>
            <article className="space-y-1">
              <h3 className="text-lg font-semibold">
                <Link href={p.href!} className="hover:text-primary">{p.title}</Link>
              </h3>
              <p className="text-sm text-muted-foreground">
                {[p.when, p.subtitle].filter(Boolean).join(' · ')}
              </p>
              <p>{p.blurb}</p>
              <p className="text-sm text-muted-foreground">{p.tags.join(', ')}</p>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function PlainContent() {
  return (
    <div className="space-y-16">
      <PlainAbout />
      <PlainExperience />
      <PlainSkills />
      <PlainProjects />
    </div>
  );
}
