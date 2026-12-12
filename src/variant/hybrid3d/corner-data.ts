import * as THREE from 'three';
import type { Station } from '../cafe3d/room-data';
import type { TapeLayout, TapeRow } from '../store3d/Aisles';
import { CASE, SEAT_LOOK as STORE_SEAT_LOOK, SEAT_POS as STORE_SEAT_POS, VCR_SLOT } from '../store3d/store-data';

// The hybrid: the cafe with a video-rental corner. An archway in the cafe's
// right wall, between the window and the counter, opens onto a small annex in
// the video store's materials: one wall of face-out project tapes, and the
// store's TV corner (sofa, low table, CRT on its stand with the VCR).
// Units and axes as in cafe3d/room-data.ts: metres, x right, y up, z toward
// the door; the cafe's right wall is at x = 3.5.

/** The opening in the cafe's right wall. */
export const ARCH = { x: 3.5, z0: -4.4, z1: -2.6, h: 2.4, depth: 0.24 } as const;
export const ARCH_MID = (ARCH.z0 + ARCH.z1) / 2;

/** The annex beyond it. */
export const ANNEX = { x0: 3.5, x1: 7.6, z0: -6.2, z1: -0.6, h: 3.0 } as const;

/**
 * The store's TV corner is built in the store's own space (its TV at
 * (-2, -7.55) facing +z). Turned a quarter (+z becomes -x) and moved, it stands
 * with the TV against the annex's far wall and the sofa facing it.
 */
export const TV_CORNER = { rotY: -Math.PI / 2, offset: new THREE.Vector3(-0.25, 0, 0) } as const;
const CORNER_M = new THREE.Matrix4().makeRotationY(TV_CORNER.rotY).setPosition(TV_CORNER.offset);
/** A point in the store's TV-corner space, in the cafe's world. */
export function toCorner(p: readonly [number, number, number]): [number, number, number] {
  const v = new THREE.Vector3(...p).applyMatrix4(CORNER_M);
  return [v.x, v.y, v.z];
}

/** The VCR's slot in the corner, and the way the deck faces (the store's +z, turned). */
export const CORNER_VCR = {
  slot: new THREE.Vector3(...toCorner(VCR_SLOT)),
  out: new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), TV_CORNER.rotY),
};

/**
 * The rental wall: the annex's back wall (z = ANNEX.z0), one shelf per genre,
 * tapes face out toward the room (+z), leaning back a touch.
 */
export const RENTAL_WALL = { x: (ANNEX.x0 + ANNEX.x1) / 2 + 0.15, z: ANNEX.z0, width: 3.3 } as const;
/** Height of the bottom of each genre's tapes. */
export const SHELF_BASE = { client: 1.62, platforms: 1.17, experiments: 0.72 } as const;
const FACING = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, 0));
const row = (base: number): TapeRow => ({
  at: new THREE.Vector3(RENTAL_WALL.x, base + CASE[1] / 2, RENTAL_WALL.z + 0.2 + CASE[2] / 2),
  along: new THREE.Vector3(1, 0, 0),
  q: FACING,
  out: new THREE.Vector3(0, 0, 1),
});
export const CORNER_TAPES: TapeLayout = {
  client: row(SHELF_BASE.client),
  platforms: row(SHELF_BASE.platforms),
  experiments: row(SHELF_BASE.experiments),
};

/**
 * The corner's two stations, in the cafe rig's terms. The rental wall is a walk
 * from the seat, through the arch; the sofa is a few steps on from the wall,
 * round the low table's end (so the couch is reached through the wall, and the
 * way back to the seat passes it again).
 */
export const CORNER_STATIONS: Record<'rentals' | 'couch', Station> = {
  // Before the rental wall, all three shelves in view.
  rentals: {
    pos: [RENTAL_WALL.x - 0.1, 1.6, -3.75],
    look: [RENTAL_WALL.x - 0.1, 1.08, ANNEX.z0],
    fov: 58,
    seconds: 4.4,
    via: [
      [-0.7, 1.5, -2.35],
      [2.1, 1.6, -3.25],
      [ARCH.x, 1.6, ARCH_MID],
      [4.6, 1.6, -3.7],
    ],
  },
  // On the sofa, facing the set (the store's own seat, carried into the corner).
  couch: {
    from: 'rentals',
    pos: toCorner(STORE_SEAT_POS),
    look: toCorner(STORE_SEAT_LOOK),
    fov: 56,
    seconds: 2.6,
    via: [
      [6.2, 1.58, -3.35],
      [5.65, 1.42, -2.35],
    ],
  },
};
