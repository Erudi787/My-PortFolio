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
  { id: 'jukebox', label: 'Jukebox', blurb: 'Put a song on', href: 'jukebox' },
];

/** Menu lines that are a short walk, not an order. */
export type WalkId = 'arcade' | 'jukebox';
export const isWalk = (href: string): href is WalkId => href === 'arcade' || href === 'jukebox';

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
/**
 * Where the folded menu lies on your table (you pick it up from here): at your
 * left hand, clear of the serving spot so an order never lands on it.
 */
export const MENU_REST: [number, number, number] = [SEAT_TABLE[0] - 0.2, 0.772, SEAT_TABLE[1] + 0.02];

// Orders: the server comes in from the counter side (off frame to the right of
// the seated view), stands beside your table and sets the order down here.
export const TABLE_TOP = 0.765;
export const SERVE_SPOT: [number, number, number] = [SEAT_TABLE[0] + 0.2, TABLE_TOP, SEAT_TABLE[1] - 0.24];
export const SERVER_FROM: [number, number] = [0.4, -2.5];
export const SERVER_STAND: [number, number] = [-1.3, -3.95];
/** Delivery timeline (seconds): walk in, set it down, finish it at the table (pour, plate), walk out. */
export const SERVE_ARRIVE = 1.3;
export const SERVE_PLACED = 1.9;
export const SERVE_BUILT = 3.5;
export const SERVE_GONE = 5.0;

// Stations you can walk to once seated. Each has where you stand, where you
// look, the lens, and the waypoints out from the seat (walked in reverse to come back).
export type CafeStationId = 'seat' | 'arcade' | 'counter' | 'jukebox';
/** The cafe's stations, and the hybrid's two in the rental corner. */
export type StationId = CafeStationId | 'rentals' | 'couch';
export interface Station {
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  /** Waypoints from the seat to here, not counting either end. */
  via: [number, number, number][];
  /** How long the walk from the seat takes (and back). */
  seconds: number;
  /** The station the waypoints start from, if not the seat (the walk is from there, and back). */
  from?: StationId;
}
/** Every station a room has: the cafe's always, the corner's in the hybrid. */
export type StationTable = Record<CafeStationId, Station> & Partial<Record<StationId, Station>>;
export const STATIONS: Record<CafeStationId, Station> = {
  seat: { pos: [-2.0, 1.2, -1.95], look: SEAT_LOOK, fov: 56, via: [], seconds: 0 },
  // In front of the cabinet on the left wall, eyes on its screen.
  arcade: {
    pos: [-1.72, 1.45, -0.9],
    look: [-2.76, 1.2, -0.9],
    fov: 50,
    seconds: 2.6,
    via: [
      [-1.85, 1.5, -1.75],
      [-1.55, 1.58, -1.25],
    ],
  },
  // In front of the jukebox, just along the wall from the arcade.
  jukebox: {
    pos: [-1.2, 1.4, 0.45],
    look: [-3.0, 0.85, 0.05],
    fov: 56,
    seconds: 3.0,
    via: [
      [-1.85, 1.5, -1.65],
      [-1.5, 1.56, -0.7],
    ],
  },
  // At the bar, facing the espresso machine and the barista behind it.
  counter: {
    pos: [0.85, 1.62, 0.75],
    look: [2.7, 1.3, 0.25],
    fov: 58,
    seconds: 3.4,
    via: [
      [-1.8, 1.52, -1.6],
      [-0.6, 1.62, -0.85],
      [0.2, 1.62, 0.2],
    ],
  },
};
/**
 * Stations a step apart that you walk between directly, instead of going back
 * to the seat first: the arcade and the jukebox stand along the same wall.
 * Waypoints run from `a` to `b`.
 */
export const SHORTCUTS: { a: StationId; b: StationId; via: [number, number, number][]; seconds: number }[] = [
  {
    a: 'arcade',
    b: 'jukebox',
    via: [
      [-1.5, 1.5, -0.6],
      [-1.32, 1.46, -0.05],
    ],
    seconds: 2.2,
  },
];
/**
 * The arcade cabinet against the left wall, and its screen (portrait, as on a
 * real maze-game cabinet). The game is played on the screen itself.
 */
export const ARCADE = { x: -ROOM.width / 2 + 0.4, z: -0.9 } as const;
export const ARCADE_SCREEN = { y: 1.17, w: 0.46, h: 0.52, depth: 0.36 } as const;
/** World centre of the screen; it faces +x, into the room. */
export const ARCADE_SCREEN_POS: [number, number, number] = [ARCADE.x + ARCADE_SCREEN.depth + 0.004, ARCADE_SCREEN.y, ARCADE.z];
/** The jukebox, on the same wall: its front faces +x. */
export const JUKEBOX = { x: -ROOM.width / 2 + 0.3, z: 0.15 } as const;
/** Lens while playing; the rig leans in until the screen fills the view. */
export const ARCADE_PLAY_FOV = 45;

/**
 * The pass: where the barista sets your first order down on the counter. It
 * sits in the clear stretch between the espresso machine (its drip tray and
 * steam wand end at z 0.51) and the till (from z 1.09), so even the tasting
 * board (about 0.4 long) touches neither.
 */
export const PICKUP_SPOT: [number, number, number] = [2.3, 1.13, 0.85];
/** Seconds at the bar: your order is made on the pass while the machine runs, then you take it. */
export const BREW_SECONDS = 3.0;
export const PICKUP_SECONDS = 0.8;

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
