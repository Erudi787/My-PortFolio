// Layout shared by the 3D room and the DOM hotspot layer. Units are metres;
// x is right, y up, z toward the door. The window wall is at z = -8.
export interface Hotspot {
  id: string;
  label: string;
  /** World position of the label anchor. */
  pos: [number, number, number];
  /** Route, or 'arcade' for the corner cabinet. */
  href: string;
}

export const ROOM = { width: 8, depth: 17, height: 3.4, windowZ: -8 } as const;

export const HOTSPOTS: Hotspot[] = [
  { id: 'story', label: 'House story', pos: [-3.7, 1.9, 3.4], href: '/about' },
  { id: 'specials', label: 'Specials', pos: [-3.7, 1.9, 0.2], href: '/experience' },
  { id: 'menu', label: 'Menu', pos: [-3.7, 1.9, -3.2], href: '/projects' },
  { id: 'pantry', label: 'Pantry', pos: [3.6, 2.1, 1.6], href: '/skills' },
  { id: 'bell', label: 'Reservations', pos: [3.0, 1.35, -1.6], href: '/contact' },
  { id: 'arcade', label: 'Corner arcade', pos: [-3.2, 1.6, -6.3], href: 'arcade' },
];

// Camera journey: through the door, down the aisle, to the window seat.
export const PATH: [number, number, number][] = [
  [0, 1.65, 10.5],
  [0.1, 1.6, 6.5],
  [0.3, 1.5, 1.5],
  [0.2, 1.4, -2.2],
  [0, 1.45, -3.0],
];
export const JOURNEY_SECONDS = 7;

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
