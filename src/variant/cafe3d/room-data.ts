// Layout shared by the 3D room and the DOM hotspot layer. Units are metres;
// x is right, y up, z toward the door. The window wall is at z = -8.
export interface MenuItem {
  id: string;
  label: string;
  blurb: string;
  /** Route, or 'arcade' for the corner cabinet. */
  href: string;
}

export const ROOM = { width: 7, depth: 11, height: 3.6, windowZ: -5.5 } as const;

// The menu the visitor holds once seated: every item is a destination.
export const MENU_ITEMS: MenuItem[] = [
  { id: 'about', label: 'About', blurb: 'Who I am and how I work', href: '/about' },
  { id: 'experience', label: 'Experience', blurb: 'Where I have worked', href: '/experience' },
  { id: 'projects', label: 'Projects', blurb: 'Selected work', href: '/projects' },
  { id: 'skills', label: 'Skills', blurb: 'What I build with', href: '/skills' },
  { id: 'contact', label: 'Contact', blurb: 'Get in touch', href: '/contact' },
  { id: 'arcade', label: 'Arcade', blurb: 'A round of Pac-Man', href: 'arcade' },
];

// Camera journey. Beat 1: a pause on the doorstep in the weather while the door
// opens. Beat 2: through the door and down the aisle, glancing at the boards and
// the shelves. Beat 3: sit at the window table.
export const START: [number, number, number] = [0, 1.6, 11.8];
export const DOOR_LOOK: [number, number, number] = [0, 1.5, 5.5];
export const PATH: [number, number, number][] = [
  [0, 1.6, 9.6],
  [0, 1.62, 6.2],
  [-0.3, 1.6, 3.6],
  [-0.9, 1.5, 0.8],
  [-1.5, 1.35, -1.2],
  [-2.0, 1.2, -1.95],
];
/** The window table: you sit on its door side, the window off to your right. */
export const SEAT_TABLE: [number, number] = [-2.0, -3.1];
export const SEAT_LOOK: [number, number, number] = [-0.8, 1.3, -4.2];
/** Where the gaze rests along the walk: ahead, the pastry case, the espresso machine, the window, the table. */
export const LOOK_BEATS: [number, number, number][] = [
  [0, 1.5, 2],
  [2.3, 1.3, 2.0],
  [2.5, 1.45, 0.1],
  [-0.4, 1.6, -5.2],
  SEAT_LOOK,
];
export const HOLD_SECONDS = 3.2;
export const WALK_SECONDS = 6.5;
export const JOURNEY_SECONDS = HOLD_SECONDS + WALK_SECONDS;
export const DOOR_OPEN_AT = 1.2;
export const DOOR_OPEN_FOR = 1.6;

export function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
