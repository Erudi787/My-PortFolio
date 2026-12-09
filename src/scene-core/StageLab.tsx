'use client';

import AmbienceController from './audio/AmbienceController';
import SoundToggle from './audio/SoundToggle';
import { ambience } from './audio/AmbienceEngine';
import ArcadeCabinet from './arcade/ArcadeCabinet';
import IntroGate, { replayGate } from './gate/IntroGate';
import SceneControls from './scene/SceneControls';
import WeatherCanvas from './weather/WeatherCanvas';

// Dev page that exercises the 1c building blocks together: gate, ambience,
// sound toggle, weather canvas and arcade cabinet. Variants compose the same parts.
export default function StageLab() {
  return (
    <div className="container mx-auto max-w-4xl space-y-8 px-4 pb-24 pt-28">
      <AmbienceController />
      <IntroGate title="Welcome in">
        <p className="text-muted-foreground">Placeholder gate. Variants supply their own words and art.</p>
      </IntroGate>

      <h1 className="text-3xl font-bold">Stage lab</h1>
      <div className="flex flex-wrap items-center gap-3">
        <SoundToggle />
        <button
          type="button"
          onClick={() => ambience.chime()}
          className="rounded-full border border-border px-3 py-1.5 text-sm hover:border-primary"
        >
          Door chime
        </button>
        <button
          type="button"
          onClick={replayGate}
          className="rounded-full border border-border px-3 py-1.5 text-sm hover:border-primary"
        >
          Replay entrance
        </button>
        <ArcadeCabinet />
      </div>

      <SceneControls />

      <div className="relative h-72 overflow-hidden rounded-2xl border border-border bg-secondary/40">
        <WeatherCanvas />
        <p className="relative p-4 text-sm text-muted-foreground">Weather canvas preview</p>
      </div>
    </div>
  );
}
