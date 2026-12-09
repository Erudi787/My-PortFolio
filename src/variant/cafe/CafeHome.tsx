import Image from 'next/image';
import Link from 'next/link';
import ArcadeCabinet from '@/scene-core/arcade/ArcadeCabinet';
import { catalog, shortTitle } from '@/scene-core/content/catalog';
import { vocab } from '../vocab';
import ViewCaption from './ViewCaption';

// Front of house: who is behind the counter, today's specials (the three newest
// dishes), the corner arcade, and the way into every section. The cafe name and
// microcopy are working titles.
export default function CafeHome() {
  const specials = catalog.projects.slice(0, 3);
  const doors = [
    { href: '/about', title: vocab.sections.about, text: 'Who is behind the counter.' },
    { href: '/experience', title: vocab.sections.experience, text: 'Where the kitchen has been cooking.' },
    { href: '/skills', title: vocab.sections.skills, text: 'What is stocked on the shelves.' },
    { href: '/contact', title: vocab.sections.contact, text: 'Book a table, or just say hi.' },
  ];
  return (
    <div className="container mx-auto max-w-5xl space-y-16 px-4 py-12">
      <section className="grid items-center gap-8 md:grid-cols-[auto_1fr]">
        <Image
          src="/images/profile.jpg"
          alt="Portrait of Elwison Denampo"
          width={128}
          height={128}
          priority
          className="mx-auto h-28 w-28 rounded-full border-2 border-primary object-cover md:h-32 md:w-32"
        />
        <div className="text-center md:text-left">
          <h1 className="text-4xl font-bold md:text-5xl">
            {catalog.about.name} <span className="text-primary">at the {vocab.place}</span>
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
            {catalog.about.headline}. Pull up a chair, watch the weather, and order something from the menu.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3 md:justify-start">
            <Link href="/projects" className="cosmic-button">See the {vocab.sections.projects.toLowerCase()}</Link>
            <Link
              href="/contact"
              className="inline-flex items-center rounded-full border border-border px-5 py-2 hover:border-primary/60 hover:text-primary"
            >
              {vocab.sections.contact}
            </Link>
            <ArcadeCabinet>Corner arcade</ArcadeCabinet>
          </div>
          <div className="mt-4">
            <ViewCaption />
          </div>
        </div>
      </section>

      <section aria-labelledby="specials">
        <div className="mb-6 flex items-baseline justify-between gap-4">
          <h2 id="specials" className="text-2xl font-semibold">Today&apos;s specials</h2>
          <Link href="/projects" className="text-sm text-primary hover:underline">Full menu →</Link>
        </div>
        <ul className="grid gap-5 md:grid-cols-3">
          {specials.map((d) => (
            <li key={d.id}>
              <Link href={d.href!} className="group block h-full overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-primary">
                <div className="h-36 overflow-hidden bg-secondary/40">
                  {d.image ? (
                    <Image
                      src={d.image}
                      alt=""
                      width={600}
                      height={340}
                      unoptimized
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : null}
                </div>
                <div className="p-4">
                  <p className="font-mono text-xs text-muted-foreground">{d.when}</p>
                  <h3 className="mt-1 font-semibold group-hover:text-primary">{shortTitle(d.title)}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{d.blurb}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="doors">
        <h2 id="doors" className="sr-only">Around the cafe</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {doors.map((t) => (
            <li key={t.href}>
              <Link href={t.href} className="block h-full rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary">
                <h3 className="text-lg font-semibold">{t.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{t.text}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
