'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, CloudSun } from 'lucide-react';
import { useScene } from '@/scene-core/scene/useScene';
import { SEASONS, TIMES, WEATHERS, type Season, type TimeOfDay, type Weather } from '@/scene-core/scene/scene-types';

// "Out the window": the season, time of day and weather you see from your
// seat. Same scene store as the rest of the site, so the choice is kept.

const SEASON_DOT: Record<Season, string> = {
  spring: 'hsl(345 60% 68%)',
  summer: 'hsl(40 75% 62%)',
  autumn: 'hsl(20 70% 58%)',
  winter: 'hsl(205 55% 65%)',
};
const TIME_LABEL: Record<TimeOfDay, string> = { day: 'Day', night: 'Night' };
const WEATHER_LABEL: Record<Weather, string> = {
  clear: 'Clear',
  cloudy: 'Cloudy',
  rain: 'Rain',
  storm: 'Storm',
  fog: 'Fog',
  snow: 'Snow',
  meteors: 'Meteors',
};

function Choice({ checked, onClick, children }: { checked: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] capitalize transition-colors focus-visible:outline-2 focus-visible:outline-white ${
        checked ? 'border-amber-100/70 bg-amber-50/15 text-white' : 'border-white/15 text-white/70 hover:border-white/40 hover:text-white'
      }`}
    >
      {children}
    </button>
  );
}

export default function WindowPicker({ className = '' }: { className?: string }) {
  const { state, setSeason, setWeather, setTime } = useScene();
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  // Click outside or Esc closes it.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !btn.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setOpen(false);
      btn.current?.focus();
    };
    document.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  return (
    <div className={`relative ${className}`}>
      <button
        ref={btn}
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Out the window: ${state.season}, ${state.time}, ${WEATHER_LABEL[state.weather].toLowerCase()}`}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/30 px-2.5 py-1.5 sm:px-3 text-sm text-white/85 backdrop-blur transition-colors hover:border-white/60 focus-visible:outline-2 focus-visible:outline-white"
      >
        <CloudSun size={15} aria-hidden="true" />
        <span aria-hidden="true" className="hidden h-2 w-2 rounded-full sm:block" style={{ background: SEASON_DOT[state.season] }} />
        <span aria-hidden="true" className="hidden capitalize lg:inline">
          {state.season} · {WEATHER_LABEL[state.weather].toLowerCase()}
        </span>
      </button>
      {open && (
        <div
          ref={panel}
          role="dialog"
          aria-label="Out the window"
          // On a phone the button sits mid-header: pin the panel to the screen's edges instead.
          className="absolute right-0 z-20 mt-2 w-[min(20rem,calc(100vw-1.5rem))] max-sm:fixed max-sm:inset-x-3 max-sm:top-14 max-sm:mt-0 max-sm:w-auto max-sm:max-h-[calc(100dvh-4.5rem)] max-sm:overflow-y-auto rounded-2xl border border-white/15 bg-[rgba(18,12,8,0.88)] p-4 text-white shadow-2xl backdrop-blur-lg"
        >
          <p className="font-serif text-lg">Out the window</p>
          <p className="mb-3 text-xs text-white/60">The season, the hour and the weather past the glass.</p>
          <p className="mb-1.5 text-[10px] uppercase tracking-[0.25em] text-white/55">Season</p>
          <div role="radiogroup" aria-label="Season" className="mb-3 flex flex-wrap gap-1.5">
            {SEASONS.map((s) => (
              <Choice key={s} checked={state.season === s} onClick={() => setSeason(s)}>
                <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: SEASON_DOT[s] }} />
                {s}
              </Choice>
            ))}
          </div>
          <p className="mb-1.5 text-[10px] uppercase tracking-[0.25em] text-white/55">Time</p>
          <div role="radiogroup" aria-label="Time of day" className="mb-3 flex flex-wrap gap-1.5">
            {TIMES.map((t) => (
              <Choice key={t} checked={state.time === t} onClick={() => setTime(t)}>
                {TIME_LABEL[t]}
              </Choice>
            ))}
          </div>
          <p className="mb-1.5 text-[10px] uppercase tracking-[0.25em] text-white/55">Weather</p>
          <div role="radiogroup" aria-label="Weather" className="flex flex-wrap gap-1.5">
            {WEATHERS.map((w) => (
              <Choice key={w} checked={state.weather === w} onClick={() => setWeather(w)}>
                {state.weather === w && <Check size={12} aria-hidden="true" />}
                {WEATHER_LABEL[w]}
              </Choice>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-white/50">Meteors come out at night.</p>
        </div>
      )}
    </div>
  );
}
