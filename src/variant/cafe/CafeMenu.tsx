import Link from 'next/link';
import { CATEGORY_ORDER, catalog, shortTitle } from '@/scene-core/content/catalog';
import { vocab } from '../vocab';

// The /projects page as a menu board: projects grouped into courses, each a
// dish with a dotted leader to its year and its tech stack as ingredients.
export default function CafeMenu() {
  return (
    <section className="container mx-auto max-w-4xl px-4 py-12">
      <header className="mb-10 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-primary">{vocab.place}</p>
        <h1 className="mt-2 text-4xl font-bold md:text-5xl">{vocab.sections.projects}</h1>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">{vocab.projectsIntro}</p>
      </header>

      <div className="space-y-12 rounded-3xl border border-border bg-card/60 p-6 md:p-10">
        {CATEGORY_ORDER.map((cat) => {
          const dishes = catalog.projects.filter((p) => p.category === cat);
          if (dishes.length === 0) return null;
          return (
            <section key={cat} aria-labelledby={`course-${cat}`}>
              <h2 id={`course-${cat}`} className="mb-5 border-b border-border pb-2 text-center text-2xl font-semibold text-primary">
                {vocab.categories[cat]}
              </h2>
              <ul className="space-y-6">
                {dishes.map((d) => (
                  <li key={d.id}>
                    <Link href={d.href!} className="group block rounded-lg p-2 -m-2 transition-colors hover:bg-primary/5">
                      <div className="flex items-baseline gap-3">
                        <h3 className="text-lg font-semibold group-hover:text-primary">{shortTitle(d.title)}</h3>
                        <span aria-hidden="true" className="min-w-4 flex-1 translate-y-[-3px] border-b border-dotted border-muted-foreground/60" />
                        <span className="font-mono text-sm text-muted-foreground">{d.when}</span>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{d.blurb}</p>
                      <p className="mt-1 text-xs italic text-muted-foreground/80">{d.tags.slice(0, 5).join(' · ')}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </section>
  );
}
