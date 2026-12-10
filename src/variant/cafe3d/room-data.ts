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

// Camera journey. Beat 1: right at the door (black until the room has loaded),
// which opens as the view fades up. Beat 2: through the door, past the counter
// and the pastry case. Beat 3: sit at the window table.
export const START: [number, number, number] = [0, 1.6, 7.7];
export const DOOR_LOOK: [number, number, number] = [0, 1.5, 5.5];
export const PATH: [number, number, number][] = [
  [0, 1.6, 7.0],
  [0, 1.62, 4.9],
  [-0.3, 1.6, 3.0],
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
/** Where the folded menu lies on your table (you pick it up from here). */
export const MENU_REST: [number, number, number] = [SEAT_TABLE[0] - 0.05, 0.772, SEAT_TABLE[1] - 0.18];

// Orders: the server comes in from the counter side (off frame to the right of
// the seated view), stands beside your table and sets the order down here.
export const TABLE_TOP = 0.765;
export const SERVE_SPOT: [number, number, number] = [SEAT_TABLE[0] + 0.2, TABLE_TOP, SEAT_TABLE[1] - 0.24];
export const SERVER_FROM: [number, number] = [0.4, -2.5];
export const SERVER_STAND: [number, number] = [-1.3, -3.95];
/** Delivery timeline (seconds): walk in, set it down, walk out. */
export const SERVE_ARRIVE = 1.3;
export const SERVE_PLACED = 1.9;
export const SERVE_GONE = 3.4;

// Stations you can walk to once seated. Each has where you stand, where you
// look, the lens, and the waypoints out from the seat (walked in reverse to come back).
export type StationId = 'seat' | 'arcade';
export interface Station {
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  /** Waypoints from the seat to here, not counting either end. */
  via: [number, number, number][];
}
export const STATIONS: Record<StationId, Station> = {
  seat: { pos: [-2.0, 1.2, -1.95], look: SEAT_LOOK, fov: 56, via: [] },
  // In front of the cabinet on the left wall, eyes on its screen.
  arcade: {
    pos: [-1.72, 1.45, -0.9],
    look: [-2.76, 1.2, -0.9],
    fov: 50,
    via: [
      [-1.85, 1.5, -1.75],
      [-1.55, 1.58, -1.25],
    ],
  },
};
export const MOVE_SECONDS = 2.6;

export const HOLD_SECONDS = 1.9;
export const WALK_SECONDS = 6.0;
export const JOURNEY_SECONDS = HOLD_SECONDS + WALK_SECONDS;
export const DOOR_OPEN_AT = 0.45;
export const DOOR_OPEN_FOR = 1.3;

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
