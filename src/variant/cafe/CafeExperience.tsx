import { experiences } from '../../../lib/experience';
import { vocab } from '../vocab';
import CafePageHeader from './CafePageHeader';

// "Specials": each role is a special of the day, newest first as listed in lib/experience.
export default function CafeExperience() {
  return (
    <section className="container mx-auto max-w-4xl px-4 py-12">
      <CafePageHeader title={vocab.sections.experience} blurb="Where the kitchen has been cooking, and what came out." />
      <div className="space-y-8">
        {experiences.map((e) => (
          <article key={e.id} className="rounded-3xl border border-border bg-card/60 p-6 md:p-8">
            <header className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="text-xl font-semibold text-primary">{e.title}</h2>
              <span aria-hidden="true" className="min-w-4 flex-1 border-b border-dotted border-muted-foreground/60" />
              <span className="font-mono text-sm text-muted-foreground">{e.period}</span>
            </header>
            <p className="mb-4 text-foreground">{e.company} · <span className="text-muted-foreground">{e.location}</span></p>
            <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
              {e.description.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
            <p className="mt-4 text-xs italic text-muted-foreground/80">{e.tags.join(' · ')}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
