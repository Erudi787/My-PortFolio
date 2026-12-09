'use client';

import { useScene } from '@/scene-core/scene/useScene';

// Says what the window is showing right now, in plain words.
export default function ViewCaption() {
  const { state } = useScene();
  const time = state.time === 'day' ? 'daytime' : 'night';
  return (
    <p className="text-sm text-muted-foreground" aria-live="polite">
      Through the window: {state.weather === 'meteors' ? 'a meteor shower' : state.weather} {state.season} {time}.
    </p>
  );
}
