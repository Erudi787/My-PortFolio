'use client';

import { useEffect } from 'react';
import { useScene } from '../scene/useScene';
import { ambience } from './AmbienceEngine';
import { useSoundOn } from './sound-pref';

// Renders nothing. Keeps the engine in step with the saved preference and the
// scene weather, and unlocks audio on the first user gesture (browsers block
// it before that, so "on by default" means "starts at the first click or key").
export default function AmbienceController() {
  const soundOn = useSoundOn();
  const { state } = useScene();

  useEffect(() => {
    ambience.setEnabled(soundOn);
  }, [soundOn]);

  useEffect(() => {
    ambience.setWeather(state.weather);
  }, [state.weather]);

  useEffect(() => {
    // The intro gate is where the visitor chooses sound on or off, so gestures
    // inside it are left to the gate (otherwise "Come in quietly" would start
    // audio on pointerdown, before the click that mutes it).
    const unlock = (e: Event) => {
      if (e.target instanceof Element && e.target.closest('[data-sound-gate]')) return;
      ambience.unlock();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  return null;
}
