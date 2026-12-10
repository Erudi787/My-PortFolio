'use client';

import SceneControls from './SceneControls';
import { SEASONS, TIMES, WEATHERS, paletteFor } from './scene-types';
import { setScene, useScene } from './useScene';

// Dev page for the scene state: live readout, the controls, a preview of the
// chosen combination, and a grid of every season x weather x time combination.
// Grid cells set and save the scene, like the controls do. The ?season=&weather=&time=
// form is for sharing a preview link (it applies to that page view only).

const SWATCHES = ['background', 'foreground', 'primary', 'secondary', 'muted', 'border'] as const;

// Renders the chosen combination without touching the site's own theme: the
// palette tokens are scoped to this element through its own data-theme, and
// the weather tokens through data-weather.
function Preview() {
  const { state } = useScene();

  return (
    <div
      data-theme={paletteFor(state)}
      data-season={state.season}
      data-weather={state.weather}
      data-time={state.time}
      className="relative overflow-hidden rounded-xl border border-border bg-background text-foreground p-6"
    >
      <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-primary mb-2">
        [ Preview ]
      </p>
      <p className="text-2xl font-semibold mb-1 capitalize">
        {state.weather} {state.season}, {state.time}
      </p>
      <p className="text-muted-foreground text-sm mb-5">
        Palette <span className="font-mono">{paletteFor(state)}</span>
      </p>

      <div className="flex flex-wrap gap-3 mb-5">
        {SWATCHES.map((name) => (
          <div key={name} className="text-center">
            <div
              className="h-10 w-10 rounded-full border border-border"
              style={{ background: `hsl(var(--${name}))` }}
            />
            <p className="text-[10px] font-mono text-muted-foreground mt-1">{name}</p>
          </div>
        ))}
      </div>

      <div
        className="rounded-lg border border-border px-4 py-3 text-sm bg-card/60"
        style={{ backdropFilter: 'blur(var(--glass-blur))' }}
      >
        Window glass: <span className="font-mono">--glass-blur</span> follows the weather.
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: 'var(--weather-tint)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: 'hsl(0 0% 0% / var(--weather-dim))' }}
      />
    </div>
  );
}

export default function SceneLab() {
  const { state } = useScene();
  const shareQuery = `?season=${state.season}&weather=${state.weather}&time=${state.time}`;

  return (
    <section className="relative pt-32 pb-24 px-4">
      <div className="container mx-auto max-w-5xl space-y-12">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-primary mb-6">
            [ Scene lab ]
          </p>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
            Season, weather, <span className="text-primary">time</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-3xl">
            The scene state every variant builds on. Picking a combination here
            saves it. The page&apos;s own colours still come from the site theme; the
            preview below shows what the scene state selects.
          </p>
        </div>

        <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono text-sm">
          {(
            [
              ['season', state.season],
              ['weather', state.weather],
              ['time', state.time],
              ['palette', paletteFor(state)],
            ] as const
          ).map(([term, value]) => (
            <div key={term} className="gradient-border p-4">
              <dt className="text-muted-foreground text-xs uppercase tracking-[0.18em]">
                {term}
              </dt>
              <dd className="text-primary mt-1">{value}</dd>
            </div>
          ))}
        </dl>

        <Preview />

        <SceneControls />

        <p className="text-sm text-muted-foreground">
          Share this combination as a preview link:{' '}
          <code className="font-mono text-primary">{shareQuery}</code>
        </p>

        <div>
          <h2 className="text-2xl font-semibold mb-4">Every combination</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr>
                  <th className="text-left p-2 text-muted-foreground font-normal">weather</th>
                  {SEASONS.map((season) => (
                    <th key={season} className="text-left p-2 capitalize">
                      {season}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {WEATHERS.map((weather) => (
                  <tr key={weather} className="border-t border-border">
                    <th scope="row" className="text-left p-2 capitalize font-medium">
                      {weather}
                    </th>
                    {SEASONS.map((season) => (
                      <td key={season} className="p-2 space-x-2">
                        {TIMES.filter((time) => !(weather === 'meteors' && time === 'day')).map(
                          (time) => {
                            const active =
                              state.season === season &&
                              state.weather === weather &&
                              state.time === time;
                            return (
                              <button
                                key={time}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setScene({ season, weather, time })}
                                className={`px-2 py-0.5 rounded border text-xs transition-colors ${
                                  active
                                    ? 'border-primary bg-primary/15 text-primary'
                                    : 'border-border text-muted-foreground hover:text-foreground'
                                }`}
                              >
                                {time}
                              </button>
                            );
                          },
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
