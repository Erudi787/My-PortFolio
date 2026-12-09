// Layout shared by the 3D room and the DOM hotspot layer. Units are metres;
// x is right, y up, z toward the door. The window wall is at z = -8.
export interface MenuItem {
  id: string;
  label: string;
  blurb: string;
  /** Route, or 'arcade' for the corner cabinet. */
  href: string;
}

export const ROOM = { width: 8, depth: 17, height: 4.8, windowZ: -8 } as const;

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
export const START: [number, number, number] = [0, 1.6, 15.4];
export const DOOR_LOOK: [number, number, number] = [0, 1.55, 9];
export const PATH: [number, number, number][] = [
  [0, 1.6, 13.2],
  [0, 1.62, 9.8],
  [-0.2, 1.6, 6],
  [-0.9, 1.5, 0.6],
  [-1.6, 1.35, -3.0],
  [-2.4, 1.2, -4.35],
];
export const SEAT_LOOK: [number, number, number] = [-1.2, 1.3, -6.6];
/** Where the gaze rests along the walk: ahead, the boards, the shelves, the window, the table. */
export const LOOK_BEATS: [number, number, number][] = [
  [0, 1.55, 3],
  [-3.6, 1.9, 1.6],
  [3.4, 2.4, -1.5],
  [-0.5, 1.7, -7],
  SEAT_LOOK,
];
export const HOLD_SECONDS = 3.4;
export const WALK_SECONDS = 9;
export const JOURNEY_SECONDS = HOLD_SECONDS + WALK_SECONDS;
export const DOOR_OPEN_AT = 1.3;
export const DOOR_OPEN_FOR = 1.7;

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
