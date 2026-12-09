import type { SceneState, Season, TimeOfDay, Weather } from '../scene/scene-types';

// Sky and light parameters for the 3D scenes, mirroring the 2D sky variables in
// cafe.css so both renderings of a scene state read the same.
const SKY: Record<TimeOfDay, Record<Season, [string, string]>> = {
  day: {
    spring: ['#bfe3f5', '#f8dfe8'],
    summer: ['#58bdf0', '#d9f2ff'],
    autumn: ['#e8b57a', '#f7dcb4'],
    winter: ['#b6cde0', '#e9eff4'],
  },
  night: {
    spring: ['#1b1730', '#4b2f4f'],
    summer: ['#091530', '#1f3560'],
    autumn: ['#1c1324', '#4d2d2b'],
    winter: ['#0a1325', '#28394f'],
  },
};

// How much the weather greys and darkens the sky, and how thick the haze is.
const WEATHER: Record<Weather, { grey: number; dim: number; haze: number; cloud: number; sky: number }> = {
  clear: { grey: 0, dim: 0, haze: 0, cloud: 0.25, sky: 1 },
  cloudy: { grey: 0.45, dim: 0.08, haze: 0.1, cloud: 0.85, sky: 0.55 },
  rain: { grey: 0.6, dim: 0.16, haze: 0.2, cloud: 0.9, sky: 0.2 },
  storm: { grey: 0.75, dim: 0.3, haze: 0.25, cloud: 1, sky: 0 },
  fog: { grey: 0.5, dim: 0.12, haze: 0.7, cloud: 0.55, sky: 0.2 },
  snow: { grey: 0.35, dim: 0.06, haze: 0.3, cloud: 0.75, sky: 0.2 },
  meteors: { grey: 0, dim: 0, haze: 0, cloud: 0.1, sky: 1 },
};

export interface SkyParams {
  top: string;
  bottom: string;
  /** 0 = open sky colour, 1 = fully grey. */
  grey: number;
  dim: number;
  haze: number;
  cloud: number;
  /** Visibility of the sun or moon disc. */
  body: number;
  night: boolean;
  starry: boolean;
}

export function skyFor(s: Pick<SceneState, 'season' | 'weather' | 'time'>): SkyParams {
  const [top, bottom] = SKY[s.time][s.season];
  const w = WEATHER[s.weather];
  return {
    top,
    bottom,
    grey: w.grey,
    dim: w.dim,
    haze: w.haze,
    cloud: w.cloud,
    body: w.sky,
    night: s.time === 'night',
    starry: s.time === 'night' && (s.weather === 'clear' || s.weather === 'meteors'),
  };
}
