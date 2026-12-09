import { catalog } from '@/scene-core/content/catalog';
import { vocab } from '../vocab';
import CafePageHeader from './CafePageHeader';

// "Pantry": skills stocked on shelves, one shelf per group.
export default function CafeSkills() {
  return (
    <section className="container mx-auto max-w-4xl px-4 py-12">
      <CafePageHeader title={vocab.sections.skills} blurb="What is stocked, and which shelf it lives on." />
      <div className="space-y-6">
        {catalog.skills.map((g) => (
          <section key={g.id} aria-labelledby={g.id} className="rounded-3xl border border-border bg-card/60 p-6 md:p-8">
            <h2 id={g.id} className="text-xl font-semibold text-primary">{g.title}</h2>
            <p className="mb-4 text-sm text-muted-foreground">{g.blurb}</p>
            <ul className="flex flex-wrap gap-2 border-b-8 border-primary/30 pb-3">
              {g.tags.map((t) => (
                <li key={t} className="rounded-full border border-border bg-secondary px-3 py-1 text-sm">{t}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
