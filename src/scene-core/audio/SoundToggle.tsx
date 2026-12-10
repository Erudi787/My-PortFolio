'use client';

import { Volume2, VolumeX } from 'lucide-react';
import { ambience } from './AmbienceEngine';
import { setSoundOn, useSoundOn } from './sound-pref';

export default function SoundToggle({ className = '' }: { className?: string }) {
  const on = useSoundOn();
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label="Sound"
      onClick={() => {
        const next = !on;
        setSoundOn(next);
        if (next) ambience.unlock(); // this click is the gesture that allows audio
      }}
      className={`inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-sm hover:border-primary ${className}`}
    >
      {on ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
      <span>Sound {on ? 'on' : 'off'}</span>
    </button>
  );
}
