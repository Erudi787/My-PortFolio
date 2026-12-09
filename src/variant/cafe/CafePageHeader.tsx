import { vocab } from '../vocab';

export default function CafePageHeader({ title, blurb }: { title: string; blurb: string }) {
  return (
    <header className="mb-10 text-center">
      <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-primary">{vocab.place}</p>
      <h1 className="mt-2 text-4xl font-bold md:text-5xl">{title}</h1>
      <p className="mx-auto mt-3 max-w-xl text-muted-foreground">{blurb}</p>
    </header>
  );
}
