'use client';

import { useSyncExternalStore } from 'react';

// Sound is opt-out: absent preference means ON. Browsers still block audio
// until a user gesture, so "on" means playback starts at the first gesture.
export const SOUND_STORAGE_KEY = 'scene:sound:v1';

let cached: boolean | null = null;
const listeners = new Set<() => void>();

function read(): boolean {
  if (cached !== null) return cached;
  let on = true;
  try {
    on = localStorage.getItem(SOUND_STORAGE_KEY) !== 'off';
  } catch {
    // storage blocked: stay on for this page view
  }
  cached = on;
  return on;
}

export function setSoundOn(on: boolean) {
  cached = on;
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    // storage blocked: the choice won't survive a reload
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Server snapshot is `true` (the default), so SSR and first client render agree. */
export function useSoundOn(): boolean {
  return useSyncExternalStore(subscribe, read, () => true);
}
