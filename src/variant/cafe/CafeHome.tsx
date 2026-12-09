import Link from 'next/link';
import ArcadeCabinet from '@/scene-core/arcade/ArcadeCabinet';
import { catalog } from '@/scene-core/content/catalog';
import { vocab } from '../vocab';

// Placeholder front-of-house page (2a). The menu board replaces the project
// list in 2b; the cafe name and microcopy are working titles.
export default function CafeHome() {
  const tiles = [
    { href: '/about', title: vocab.sections.about, text: 'Who is behind the counter.' },
    { href: '/experience', title: vocab.sections.experience, text: 'What came out of the kitchen lately.' },
    { href: '/skills', title: vocab.sections.skills, text: 'What is stocked on the shelves.' },
    { href: '/projects', title: vocab.sections.projects, text: `${catalog.projects.length} ${vocab.project.plural.toLowerCase()}, newest first.` },
    { href: '/contact', title: vocab.sections.contact, text: 'Book a table, or just say hi.' },
  ];
  return (
    <section className="container mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-4xl font-bold md:text-5xl">
        {catalog.about.name} <span className="text-primary">at the {vocab.place}</span>
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{catalog.about.headline}. Pull up a chair, watch the weather, and order something from the menu.</p>
      <div className="mt-6">
        <ArcadeCabinet>Corner arcade</ArcadeCabinet>
      </div>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map((t) => (
          <li key={t.href}>
            <Link href={t.href} className="block h-full rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary">
              <h2 className="text-xl font-semibold">{t.title}</h2>
              <p className="mt-1 text-muted-foreground">{t.text}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
