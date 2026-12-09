import type { Metadata } from 'next';
import {
  REPO_URL,
  exploredDesigns,
  siteVersions,
} from '../../../lib/changelog';

export const metadata: Metadata = {
  title: 'Changelog',
  description:
    'Every version of this portfolio so far, and the designs that were explored but never shipped.',
};

const formatMonth = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

export default function ChangelogPage() {
  const newestFirst = [...siteVersions].reverse();

  return (
    <section className="relative pt-32 pb-24 px-4">
      <div className="container mx-auto max-w-4xl">
        <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-primary mb-6 inline-flex items-baseline gap-1.5">
          <span aria-hidden="true">[</span>
          <span className="text-muted-foreground">§ 07</span>
          <span aria-hidden="true" className="text-muted-foreground">·</span>
          <span>Changelog</span>
          <span aria-hidden="true">]</span>
        </p>

        <div className="mb-12 max-w-3xl">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
            How this site has <span className="text-primary">changed</span>
          </h1>
          <p className="text-lg text-muted-foreground">
            {siteVersions.length} versions shipped so far, plus{' '}
            {exploredDesigns.length} designs that were built and set aside. Each
            version is a git tag in the repository.
          </p>
        </div>

        <ol className="space-y-8">
          {newestFirst.map((v) => (
            <li key={v.tag}>
              <article className="gradient-border p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 mb-3">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-sm text-primary">{v.tag}</span>
                    <h2 className="text-xl md:text-2xl font-semibold">{v.name}</h2>
                    {!v.to && (
                      <span className="text-[11px] font-mono uppercase tracking-[0.18em] px-2 py-0.5 rounded-full border border-primary text-primary">
                        Live
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {formatMonth(v.from)} – {v.to ? formatMonth(v.to) : 'Now'}
                  </p>
                </div>

                <p className="text-muted-foreground mb-4">{v.summary}</p>

                <ul className="text-muted-foreground space-y-2 mb-4 ml-4">
                  {v.highlights.map((item) => (
                    <li
                      key={item}
                      className="relative pl-4 before:content-['•'] before:absolute before:left-0 before:text-primary"
                    >
                      {item}
                    </li>
                  ))}
                </ul>

                <a
                  href={`${REPO_URL}/commit/${v.commit}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs text-muted-foreground hover:text-primary transition-colors"
                >
                  {v.tag} · {v.commit}
                </a>
              </article>
            </li>
          ))}
        </ol>

        <div className="mt-16">
          <h2 className="text-2xl font-semibold mb-2">Explored, not shipped</h2>
          <p className="text-muted-foreground mb-6">
            Built on a branch, compared, and never merged into the live site.
          </p>
          <ul className="space-y-4">
            {exploredDesigns.map((d) => (
              <li key={d.branch} className="border-l-2 border-border pl-4">
                <p className="font-mono text-sm text-primary">{d.branch}</p>
                <p className="text-muted-foreground">{d.note}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatMonth(d.date)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
