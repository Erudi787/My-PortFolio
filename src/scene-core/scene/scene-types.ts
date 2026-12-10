// Shared types and pure logic for the season x weather x time-of-day scene.
// Kept free of React and the DOM so the head script and the client store can
// both build on it, and so it can be run directly in Node for checks.

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
// `meteors` is a night-only special: it maps to the existing meteors-night palette.
export const WEATHERS = ['clear', 'cloudy', 'rain', 'storm', 'fog', 'snow', 'meteors'] as const;
export const TIMES = ['day', 'night'] as const;

export type Season = (typeof SEASONS)[number];
export type Weather = (typeof WEATHERS)[number];
export type TimeOfDay = (typeof TIMES)[number];

export interface SceneState {
  season: Season;
  weather: Weather;
  time: TimeOfDay;
}

// localStorage shape. `time` is only stored when the visitor picked it
// explicitly; otherwise it follows the clock on every load.
export interface StoredScene {
  season: Season;
  weather: Weather;
  time?: TimeOfDay;
}

export const SCENE_STORAGE_KEY = 'scene:v1';

// What the server renders and what the first client render sees before the
// head script's values are read. Matches the site's current defaultTheme.
export const DEFAULT_SCENE: SceneState = {
  season: 'spring',
  weather: 'clear',
  time: 'night',
};

export const isSeason = (v: unknown): v is Season =>
  typeof v === 'string' && (SEASONS as readonly string[]).includes(v);
export const isWeather = (v: unknown): v is Weather =>
  typeof v === 'string' && (WEATHERS as readonly string[]).includes(v);
export const isTime = (v: unknown): v is TimeOfDay =>
  typeof v === 'string' && (TIMES as readonly string[]).includes(v);

// Same rule ThemePicker uses today: 06:00-17:59 is day.
export const timeFromHour = (hour: number): TimeOfDay =>
  hour >= 6 && hour < 18 ? 'day' : 'night';

// Existing palette name (a data-theme value) for a scene.
export function paletteFor(state: SceneState): string {
  if (state.weather === 'meteors') return 'meteors-night';
  return `${state.season}-${state.time === 'day' ? 'morning' : 'night'}`;
}

// Apply a change and keep the invalid pairings out. Meteors only happen at
// night: choosing meteors moves time to night; choosing day while meteors are
// showing swaps the weather to clear. Snow only falls in winter: choosing snow
// moves the season to winter; choosing another season while it snows clears it.
export function applyPatch(state: SceneState, patch: Partial<SceneState>): SceneState {
  const next = { ...state, ...patch };
  if (next.weather === 'meteors' && next.time === 'day') {
    if (patch.weather === 'meteors') next.time = 'night';
    else next.weather = 'clear';
  }
  if (next.weather === 'snow' && next.season !== 'winter') {
    if (patch.weather === 'snow') next.season = 'winter';
    else next.weather = 'clear';
  }
  return next;
}

// Random season and weather for a first visit. `rand` returns [0, 1).
export function randomScene(rand: () => number, hour: number): SceneState {
  const time = timeFromHour(hour);
  const season = SEASONS[Math.floor(rand() * SEASONS.length)];
  const weathers = WEATHERS.filter((w) => (w !== 'meteors' || time === 'night') && (w !== 'snow' || season === 'winter'));
  return { season, weather: weathers[Math.floor(rand() * weathers.length)], time };
}
