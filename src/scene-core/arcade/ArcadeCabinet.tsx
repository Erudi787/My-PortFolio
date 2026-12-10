'use client';

import dynamic from 'next/dynamic';
import { useRef, useState } from 'react';
import { Gamepad2, X } from 'lucide-react';
import { useFocusTrap } from '../a11y/useFocusTrap';
import { useSoundOn } from '../audio/sound-pref';

// Pac-Man is ~1,000 lines of canvas code: only fetched once the cabinet opens.
const PacmanGame = dynamic(() => import('@/components/PacmanGame'), {
  ssr: false,
  loading: () => <p className="p-8 text-center text-sm text-muted-foreground">Loading cabinet…</p>,
});

// Trigger + modal dialog. Variants style the trigger via `className`/`children`
// (the cafe's corner arcade, the video store's cabinet by the door).
// Pass `open` + `onOpenChange` to control it from outside (the 3D cafe walks
// you to the cabinet first); `trigger={false}` drops the built-in button.
export default function ArcadeCabinet({
  className = '',
  children = 'Play arcade',
  open: controlled,
  onOpenChange,
  trigger = true,
}: {
  className?: string;
  children?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: boolean;
}) {
  const [own, setOwn] = useState(false);
  const open = controlled ?? own;
  const setOpen = (next: boolean) => {
    if (controlled === undefined) setOwn(next);
    onOpenChange?.(next);
  };
  const dialogRef = useRef<HTMLDivElement>(null);
  const soundOn = useSoundOn();
  useFocusTrap(dialogRef, open, () => setOpen(false));

  return (
    <>
      {trigger && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className={`inline-flex items-center gap-2 rounded-full border border-primary px-4 py-2 text-primary hover:bg-primary/10 ${className}`}
        >
          <Gamepad2 className="h-4 w-4" aria-hidden="true" />
          {children}
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4" onClick={() => setOpen(false)}>
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Arcade cabinet: Pac-Man"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-full w-full max-w-lg overflow-auto rounded-2xl border border-border bg-background p-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close arcade (Esc)"
              className="absolute right-3 top-3 rounded-full p-1.5 hover:bg-secondary"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <PacmanGame cellSize={16} initialMuted={!soundOn} />
          </div>
        </div>
      )}
    </>
  );
}
