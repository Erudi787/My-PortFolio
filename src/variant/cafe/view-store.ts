'use client';

import { useSyncExternalStore } from 'react';
import { useCapability } from '@/scene-core/three/capability';

// Which cafe the visitor is in: the 3D room (home only, where WebGL2 works) or
// the 2D one. Kept per tab session, like the walk-in that plays once. The 2D
// table reads it to stay quiet (no second jukebox, no weather drawing) while
// the 3D room covers it, and its top bar offers the way back into 3D.

const VIEW_KEY = 'scene:view'; // 'plain' once the visitor leaves the 3D room
const WALKED_KEY = 'scene:walked'; // the walk-in plays once per tab session

export interface CafeView {
  /** The visitor chose the 2D cafe (left the 3D room). */
  plain: boolean;
  /** The walk-in has played this session: the next entry is instant. */
  walked: boolean;
  /** The 3D room is on screen right now. */
  in3d: boolean;
}

function read(key: string) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // private mode or storage off: the choice just lasts for this page
  }
}

const SERVER: CafeView = { plain: false, walked: false, in3d: false };
let state: CafeView | null = null;
const listeners = new Set<() => void>();

function current(): CafeView {
  if (!state) state = { plain: read(VIEW_KEY) === 'plain', walked: read(WALKED_KEY) === '1', in3d: false };
  return state;
}
function set(patch: Partial<CafeView>) {
  state = { ...current(), ...patch };
  listeners.forEach((l) => l());
}

export const cafeView = {
  /** Leave the 3D room for the 2D cafe. */
  leave3d() {
    write(VIEW_KEY, 'plain');
    set({ plain: true, in3d: false });
  },
  /** Reading in the 2D cafe: going back to the home page stays in 2D. */
  stay2d() {
    if (current().plain) return;
    write(VIEW_KEY, 'plain');
    set({ plain: true });
  },
  /** Back into the 3D room (the walk-in is skipped once it has played). */
  enter3d() {
    write(VIEW_KEY, '3d');
    set({ plain: false, walked: read(WALKED_KEY) === '1' });
  },
  /**
   * The 3D room mounted or went away. `walked` is only stored here, not
   * changed: flipping it mid-visit would cut the walk-in short.
   */
  showing3d(on: boolean) {
    if (on) write(WALKED_KEY, '1');
    set({ in3d: on });
  },
};

export function useCafeView(): CafeView {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    current,
    () => SERVER,
  );
}

/**
 * On the home page, the 3D room will cover (or is covering) the 2D table:
 * still checking WebGL, or it works and the visitor has not left the room.
 */
export function use3dCovers(): boolean {
  const cap = useCapability();
  const view = useCafeView();
  return cap !== 'no' && !view.plain;
}
