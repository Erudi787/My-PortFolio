'use client';

import { SEASONS, TIMES, WEATHERS } from './scene-types';
import { useScene } from './useScene';

// Default skin for the scene controls: three radiogroups plus a re-roll.
// Variants render their own UI on top of useScene(); this one is used by the
// scene lab and as the fallback.

interface GroupProps<T extends string> {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}

function Group<T extends string>({ label, options, value, onChange }: GroupProps<T>) {
  return (
    <div>
      <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-muted-foreground mb-2">
        {label}
      </p>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
        {options.map((option) => {
          const checked = option === value;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={checked}
              onClick={() => onChange(option)}
              className={`px-3 py-1.5 rounded-full border text-sm capitalize transition-colors ${
                checked
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function SceneControls() {
  const { state, setSeason, setWeather, setTime, reroll } = useScene();

  return (
    <div className="space-y-5">
      <Group label="Season" options={SEASONS} value={state.season} onChange={setSeason} />
      <Group label="Weather" options={WEATHERS} value={state.weather} onChange={setWeather} />
      <Group label="Time of day" options={TIMES} value={state.time} onChange={setTime} />
      <button
        type="button"
        onClick={reroll}
        className="px-4 py-2 rounded-full border border-primary text-primary text-sm hover:bg-primary/10 transition-colors"
      >
        Re-roll
      </button>
    </div>
  );
}
