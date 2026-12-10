'use client';

import { useEffect, useRef, useState } from 'react';
import { useFocusTrap } from '../a11y/useFocusTrap';
import { ambience } from '../audio/AmbienceEngine';
import { setSoundOn } from '../audio/sound-pref';

// Headless entrance gate. A variant supplies the words and the art (children
// render above the buttons). Shown once per tab session; replayGate() reopens it.
//
// "Come in" turns sound on and starts audio (the click is the gesture browsers
// require); "Come in quietly" turns it off and the choice persists. Esc just
// closes the gate and keeps the saved preference.
const SEEN_KEY = 'scene:gate-seen';
const REPLAY_EVENT = 'scene:replay-gate';
export const GATE_CLOSED_EVENT = 'scene:gate-closed';

export function replayGate() {
  try {
    sessionStorage.removeItem(SEEN_KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(REPLAY_EVENT));
}

interface IntroGateProps {
  title: string;
  enterLabel?: string;
  quietLabel?: string;
  /** Plays the door chime when entering with sound. */
  chimeOnEnter?: boolean;
  children?: React.ReactNode;
}

export default function IntroGate({
  title,
  enterLabel = 'Come in',
  quietLabel = 'Come in quietly',
  chimeOnEnter = true,
  children,
}: IntroGateProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Opened after mount so server and first client render match.
  useEffect(() => {
    const show = () => setOpen(true);
    try {
      if (sessionStorage.getItem(SEEN_KEY) !== '1') show();
    } catch {
      show();
    }
    window.addEventListener(REPLAY_EVENT, show);
    return () => window.removeEventListener(REPLAY_EVENT, show);
  }, []);

  const close = () => {
    try {
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      // ignore
    }
    setOpen(false);
    window.dispatchEvent(new Event(GATE_CLOSED_EVENT));
  };

  const enter = () => {
    setSoundOn(true);
    ambience.setEnabled(true);
    ambience.unlock();
    if (chimeOnEnter) ambience.chime();
    close();
  };

  const enterQuietly = () => {
    setSoundOn(false);
    ambience.setEnabled(false);
    close();
  };

  useFocusTrap(ref, open, () => {
    ambience.unlock(); // Esc is a gesture too; audio starts only if the saved preference is on
    close();
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-background/95 p-6 backdrop-blur-sm">
      <div ref={ref} data-sound-gate role="dialog" aria-modal="true" aria-labelledby="gate-title" tabIndex={-1} className="max-w-md space-y-6 text-center">
        <h1 id="gate-title" className="text-3xl font-bold">{title}</h1>
        {children}
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" onClick={enter} className="cosmic-button">{enterLabel}</button>
          <button
            type="button"
            onClick={enterQuietly}
            className="rounded-full border border-primary px-6 py-2 text-primary hover:bg-primary/10"
          >
            {quietLabel}
          </button>
        </div>
        <p className="text-xs text-muted-foreground">Esc to skip</p>
      </div>
    </div>
  );
}
