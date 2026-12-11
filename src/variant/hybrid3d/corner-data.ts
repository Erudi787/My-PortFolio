import * as THREE from 'three';
import type { TapeLayout, TapeRow } from '../store3d/Aisles';
import { CASE } from '../store3d/store-data';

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
