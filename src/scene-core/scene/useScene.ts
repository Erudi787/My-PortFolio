'use client';

import { useSyncExternalStore } from 'react';
import {
  DEFAULT_SCENE,
  SCENE_STORAGE_KEY,
  applyPatch,
  isSeason,
  isTime,
  isWeather,
  paletteFor,
  randomScene,
  type SceneState,
  type StoredScene,
} from './scene-types';

// The scene's single source of truth is the data-* attributes on <html>, set
// by <SceneScript /> before paint. This store reads them, writes them back on
// change, and persists the visitor's choice. No provider needed.

const listeners = new Set<() => void>();
let cache: SceneState = DEFAULT_SCENE;
let cacheKey = '';

function read(): SceneState {
  const root = document.documentElement;
  const season = root.getAttribute('data-season');
  const weather = root.getAttribute('data-weather');
  const time = root.getAttribute('data-time');
  if (!isSeason(season) || !isWeather(weather) || !isTime(time)) return DEFAULT_SCENE;
  const key = `${season}|${weather}|${time}`;
  if (key !== cacheKey) {
    cache = { season, weather, time };
    cacheKey = key;
  }
  return cache;
}

function writeDom(state: SceneState) {
  const root = document.documentElement;
  root.setAttribute('data-season', state.season);
  root.setAttribute('data-weather', state.weather);
  root.setAttribute('data-time', state.time);
  if (root.getAttribute('data-scene-owns-theme') === 'true') {
    root.setAttribute('data-theme', paletteFor(state));
  }
}

function readStored(): StoredScene | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SCENE_STORAGE_KEY) || 'null');
    if (raw && isSeason(raw.season) && isWeather(raw.weather)) {
      return { season: raw.season, weather: raw.weather, time: isTime(raw.time) ? raw.time : undefined };
    }
  } catch {
    // storage blocked or corrupt: fall through
  }
  return null;
}

function persist(next: SceneState, keepTime: boolean) {
  const stored: StoredScene = { season: next.season, weather: next.weather };
  if (keepTime) stored.time = next.time;
  try {
    localStorage.setItem(SCENE_STORAGE_KEY, JSON.stringify(stored));
  } catch {
    // storage blocked: the choice just won't survive a reload
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setScene(patch: Partial<SceneState>) {
  const current = read();
  const next = applyPatch(current, patch);
  // Time is saved only when the visitor chose it, or a choice forced it.
  const timeExplicit =
    'time' in patch || next.time !== current.time || readStored()?.time !== undefined;
  writeDom(next);
  persist(next, timeExplicit);
  emit();
}

export function rerollScene() {
  const next = randomScene(Math.random, new Date().getHours());
  writeDom(next);
  persist(next, false);
  emit();
}

const setSeason = (season: SceneState['season']) => setScene({ season });
const setWeather = (weather: SceneState['weather']) => setScene({ weather });
const setTime = (time: SceneState['time']) => setScene({ time });

export function useScene() {
  const state = useSyncExternalStore(subscribe, read, () => DEFAULT_SCENE);
  return { state, setSeason, setWeather, setTime, reroll: rerollScene };
}
