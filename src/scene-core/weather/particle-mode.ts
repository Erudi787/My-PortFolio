import type { SceneState } from '../scene/scene-types';

export type ParticleMode = 'rain' | 'snow' | 'petals' | 'leaves' | 'fireflies' | 'none';

// Weather wins; otherwise the season supplies gentle ambient particles.
export function particleMode(s: Pick<SceneState, 'season' | 'weather' | 'time'>): ParticleMode {
  if (s.weather === 'rain' || s.weather === 'storm') return 'rain';
  if (s.weather === 'snow') return 'snow';
  if (s.weather === 'fog' || s.weather === 'meteors') return 'none';
  if (s.season === 'spring') return 'petals';
  if (s.season === 'autumn') return 'leaves';
  if (s.season === 'summer' && s.time === 'night') return 'fireflies';
  return 'none';
}

export const PARTICLE_CAP: Record<ParticleMode, number> = {
  rain: 220,
  snow: 140,
  petals: 40,
  leaves: 36,
  fireflies: 28,
  none: 0,
};
