// Layout of the video store and its street, in metres.
//
// The street runs along x. The shop's front wall is the plane z = 0: outside
// (z > 0) is the pavement, the kerb and the road; inside (z < 0) is the shop
// floor, SHOP.depth deep. The door is at the left of the front, the display
// window to its right.

export const SHOP = { width: 7, depth: 8, height: 3.2 } as const;
export const HALF_W = SHOP.width / 2;

/** Door opening in the front wall (x range) and its height. */
export const DOOR = { x0: -1.75, x1: -0.75, height: 2.25 } as const;
/** Display window in the front wall (x range, sill and head heights). */
export const DISPLAY = { x0: -0.2, x1: 3.0, sill: 0.55, head: 2.55 } as const;
/** Upper storey of the building (the shop is the ground floor). */
export const FACADE_HEIGHT = 7.2;

/** Pavement, kerb and road, measured out from the shop front. */
export const STREET = { pavement: 2.6, road: 7.5, farPavement: 2.4 } as const;

// The walk-in. Beat 1: across the pavement, looking at the shop (black until
// the scene has loaded), while the door opens with its bell. Beat 2: through
// the door, past the counter and between the shelves. Beat 3: sit on the couch
// in front of the TV.
export const START: [number, number, number] = [-0.6, 1.62, 8.6];
export const DOOR_LOOK: [number, number, number] = [-0.2, 2.9, 0];
export const HOLD_SECONDS = 3.2;
export const WALK_SECONDS = 6.0;
export const JOURNEY_SECONDS = HOLD_SECONDS + WALK_SECONDS;
export const DOOR_OPEN_AT = 2.0;
export const DOOR_OPEN_FOR = 1.0;

/** The couch, facing the TV on the back wall, and the TV itself. */
export const COUCH: [number, number] = [-2.0, -5.2];
export const TV: [number, number, number] = [-2.0, 1.05, -7.55];
export const SEAT_POS: [number, number, number] = [-2.0, 1.18, -5.05];
/** Seated, the TV sits just left of centre with the shelves to the right. */
export const SEAT_LOOK: [number, number, number] = [-1.8, 1.0, -7.6];

export const PATH: [number, number, number][] = [
  [-1.15, 1.62, 3.2],
  [-1.2, 1.62, 0.6],
  [-1.1, 1.6, -1.6],
  [-0.95, 1.58, -3.3],
  [-1.35, 1.38, -4.45],
  SEAT_POS,
];
/** Where the gaze rests along the walk: the door, the counter, the shelves, the TV corner. */
export const LOOK_BEATS: [number, number, number][] = [
  [-1.2, 1.6, -1.0],
  [-3.0, 1.2, -2.2],
  [1.2, 1.4, -5.2],
  [-0.4, 1.2, -7.2],
  SEAT_LOOK,
];

// Playing a tape. Seated, you take a section's tape from the Staff Picks rack;
// it goes into the VCR under the TV and you lean in to the screen.

export type SectionId = 'about' | 'projects' | 'experience' | 'skills' | 'contact';

/** Section tapes on the rack, in the order they stand (also prev/next order). */
export const PICKS: { id: SectionId; bg: string }[] = [
  { id: 'about', bg: '#ffd23f' },
  { id: 'projects', bg: '#ff5ca8' },
  { id: 'experience', bg: '#2ec4d6' },
  { id: 'skills', bg: '#a98bff' },
  { id: 'contact', bg: '#ff7a3d' },
];

/** The rack: foot position and turn, and each tape's slot (x, y in the rack's frame). */
export const RACK = { p: [-HALF_W + 0.42, 0, TV[2] + 0.35] as [number, number, number], rotY: 0.55 };
export const RACK_SLOTS: [number, number][] = [
  [-0.22, 1.02],
  [0, 1.02],
  [0.22, 1.02],
  [-0.11, 0.66],
  [0.11, 0.66],
];
/** A tape case: 19 x 33 cm face, 2.5 cm deep. */
export const CASE: [number, number, number] = [0.19, 0.33, 0.025];

/** The VCR's tape slot (world), the TV's screen centre, and where you lean in to watch. */
export const VCR_SLOT: [number, number, number] = [TV[0] - 0.33, 0.255, TV[2] + 0.262];
export const SCREEN: [number, number, number] = [TV[0] - 0.08, 1.07, TV[2] + 0.405];
export const TV_FRONT: [number, number, number] = [TV[0] - 0.08, 1.07, TV[2] + 1.35];

/** Seconds: turn to the rack, lift, fly, slide in, lean in. */
export const LOAD = { lift: 0.45, fly: 0.85, insert: 1.6, lean: 1.9, done: 2.6 } as const;
export const LEAVE_SECONDS = 0.9;

// Browsing the genre aisles. Every aisle's shopping face looks toward -x, so a
// visit means getting up off the couch, walking round to stand a metre in
// front of the face-out project tapes, and turning to them.

export type AisleId = 'client' | 'platforms' | 'experiments';

export interface Aisle {
  /** x of the face-out tapes' fronts, and the z they centre on. */
  faceX: number;
  z: number;
  /** Height of the bottom of the face-out tapes. */
  base: number;
  /** Where you stand, and the walk there from the couch. */
  stand: [number, number, number];
  via: [number, number, number][];
}

export const AISLE_STOPS: Record<AisleId, Aisle> = {
  client: { faceX: 3.06, z: -3.7, base: 1.14, stand: [2.12, 1.6, -3.7], via: [[-0.75, 1.5, -5.45], [1.2, 1.6, -5.55], [2.3, 1.6, -4.6]] },
  platforms: { faceX: 0.1, z: -3.7, base: 1.47, stand: [-0.95, 1.6, -3.7], via: [[-0.75, 1.5, -5.45], [-0.95, 1.6, -4.5]] },
  experiments: { faceX: 1.75, z: -3.7, base: 1.47, stand: [0.75, 1.6, -3.7], via: [[-0.75, 1.5, -5.45], [0.8, 1.6, -5.5], [0.75, 1.6, -4.5]] },
};
export const VISIT_SECONDS = 2.8;
/** Taking a tape off the shelf to read its back. */
export const INSPECT_SECONDS = 0.8;
