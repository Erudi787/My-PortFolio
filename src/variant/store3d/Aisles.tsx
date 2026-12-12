'use client';

import { type MutableRefObject, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { catalog, shortTitle } from '@/scene-core/content/catalog';
import { AISLE_STOPS, type AisleId, CASE, INSPECT_SECONDS } from './store-data';
import { TBox, paint } from './paint';
import { age } from './store-textures';
import { aisleProjects, GENRE_COLOR, initialsOf } from './store-content';

// The project tapes, face out at eye level in their genre's aisle. Click one
// (or pick it from the list on screen) and it comes off the shelf and turns
// over in your hands so you can read the back; the page shows the back cover.

export interface Browse {
  /** The project tape in your hands, if any. */
  inspect: string | null;
  /** Seconds since it was picked up (or put back, counting down). */
  t: number;
  /**
   * A VCR to put it in (the hybrid's TV corner): the slot's mouth in world
   * space, and the way the deck faces. With `insert` at 1 the tape in your
   * hands goes in; back at 0 it comes out to your hands again.
   */
  vcr?: { slot: THREE.Vector3; out: THREE.Vector3 };
  insert?: number;
}

/** How long the tape takes from your hands to inside the deck. */
export const INSERT_SECONDS = 0.7;

const SPACING = 0.31;

/** Facing the aisle (-x), leaning back a touch against what is behind. */
const SHELF_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0, 'YXZ')).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, 0)));

/**
 * Where one genre's face-out tapes stand, in world space: the centre of the
 * row, the way the row runs, a tape's pose on the shelf, and the way out of
 * the shelf toward whoever is browsing. The store lays them along its aisles;
 * other rooms (the hybrid's rental corner) pass their own.
 */
export interface TapeRow {
  at: THREE.Vector3;
  along: THREE.Vector3;
  q: THREE.Quaternion;
  out: THREE.Vector3;
}
export type TapeLayout = Record<AisleId, TapeRow>;

/** The store's aisles. */
export const STORE_TAPES: TapeLayout = (() => {
  const row = (a: (typeof AISLE_STOPS)[AisleId]): TapeRow => ({
    at: new THREE.Vector3(a.faceX + CASE[2] / 2 + 0.01, a.base + CASE[1] / 2, a.z),
    along: new THREE.Vector3(0, 0, 1),
    q: SHELF_Q,
    out: new THREE.Vector3(-1, 0, 0),
  });
  return { client: row(AISLE_STOPS.client), platforms: row(AISLE_STOPS.platforms), experiments: row(AISLE_STOPS.experiments) };
})();

/** The shelf position of a project tape: its row, index and count. */
function slot(row: TapeRow, i: number, n: number) {
  return row.at.clone().addScaledVector(row.along, (i - (n - 1) / 2) * SPACING);
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, g: c.getContext('2d')! };
}
function fit(g: CanvasRenderingContext2D, text: string, max: number, start: number) {
  let size = start;
  g.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
  while (g.measureText(text).width > max && size > 16) {
    size -= 2;
    g.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
  }
}
function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, line: number, rows: number) {
  const words = text.split(' ');
  let row = '';
  let n = 0;
  for (const w of words) {
    const next = row ? `${row} ${w}` : w;
    if (g.measureText(next).width > max && row) {
      g.fillText(row, x, y + n * line);
      row = w;
      if (++n >= rows) return;
    } else row = next;
  }
  if (row) g.fillText(row, x, y + n * line);
}

const seed = (text: string) => [...text].reduce((a, ch) => (Math.imul(a, 31) + ch.charCodeAt(0)) | 0, 3) >>> 0;

/** Front cover: the genre colour, the project's screenshot, its title on a sticker. */
function frontCover(title: string, year: string | undefined, bg: string, image: string | undefined) {
  const { c, g } = canvas(256, 448);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const draw = (img?: HTMLImageElement) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 448);
    g.fillStyle = '#2a1d16';
    g.fillRect(18, 40, 220, 220);
    if (!image) {
      // No screenshot: a halftone in the genre colour with the title's initials.
      g.fillStyle = bg;
      for (let y = 0; y < 212; y += 12) {
        for (let x = 0; x < 212; x += 12) {
          const r = 5 * (1 - (x + y) / 424);
          g.beginPath();
          g.arc(28 + x, 50 + y, Math.max(r, 0.6), 0, Math.PI * 2);
          g.fill();
        }
      }
      const initials = initialsOf(title);
      g.fillStyle = '#efe6d2';
      g.font = '900 96px "Arial Black", Impact, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(initials, 128, 158);
      g.textAlign = 'start';
      g.textBaseline = 'alphabetic';
    }
    if (img) {
      // Cover-fit the screenshot into the window.
      const s = Math.max(212 / img.width, 212 / img.height);
      const w = img.width * s;
      const h = img.height * s;
      g.save();
      g.beginPath();
      g.rect(22, 44, 212, 212);
      g.clip();
      g.drawImage(img, 22 + (212 - w) / 2, 44 + (212 - h) / 2, w, h);
      g.restore();
    }
    g.save();
    g.translate(128, 318);
    g.rotate(-0.05);
    g.fillStyle = '#2a1d16';
    g.fillRect(-120, -40, 240, 80);
    g.fillStyle = bg;
    fit(g, title.toUpperCase(), 220, 40);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(title.toUpperCase(), 0, 2);
    g.restore();
    g.fillStyle = '#2a1d16';
    g.font = '800 18px "Arial Black", Impact, sans-serif';
    g.fillText(year ?? '', 20, 420);
    g.fillText('VHS', 196, 26);
    g.strokeStyle = '#2a1d16';
    g.lineWidth = 10;
    g.strokeRect(5, 5, 246, 438);
    age(g, 256, 448, seed(title), { fade: 0.1 });
    tex.needsUpdate = true;
  };
  draw();
  if (image) {
    const img = new Image();
    img.onload = () => draw(img);
    img.src = image;
  }
  return tex;
}

/** Back cover: the blurb, a "starring" line of the stack and a barcode. */
function backCover(title: string, blurb: string, tags: string[], bg: string) {
  const { c, g } = canvas(256, 448);
  g.fillStyle = '#2a1d16';
  g.fillRect(0, 0, 256, 448);
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 54);
  g.fillStyle = '#2a1d16';
  fit(g, title.toUpperCase(), 230, 26);
  g.fillText(title.toUpperCase(), 14, 38);
  g.fillStyle = '#efe6d2';
  g.font = '600 15px Arial, sans-serif';
  wrap(g, blurb, 14, 86, 228, 19, 11);
  g.fillStyle = bg;
  g.font = '800 13px "Arial Black", Impact, sans-serif';
  g.fillText('STARRING', 14, 318);
  g.fillStyle = '#efe6d2';
  g.font = '600 13px Arial, sans-serif';
  wrap(g, tags.slice(0, 6).join(' · '), 14, 338, 228, 17, 3);
  g.fillStyle = '#efe6d2';
  g.fillRect(14, 384, 120, 48);
  g.fillStyle = '#2a1d16';
  for (let x = 18; x < 130; x += 3 + ((x * 7) % 3)) g.fillRect(x, 388, 1 + ((x * 13) % 3), 40);
  g.strokeStyle = bg;
  g.lineWidth = 3;
  g.strokeRect(164, 390, 76, 38);
  g.fillStyle = bg;
  g.font = '900 20px "Arial Black", Impact, sans-serif';
  g.fillText('PG-13', 170, 417);
  // Lighter wear on the back: the blurb has to stay readable.
  age(g, 256, 448, seed(title) + 1, { fade: 0.05, creases: 0, edges: 0.6 });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const smooth = (x: number) => {
  const c = Math.min(Math.max(x, 0), 1);
  return c * c * (3 - 2 * c);
};

function ProjectTape({
  id,
  aisle,
  row,
  i,
  n,
  browse,
  interactive,
  onPick,
}: {
  id: string;
  aisle: AisleId;
  row: TapeRow;
  i: number;
  n: number;
  browse: MutableRefObject<Browse>;
  interactive: boolean;
  onPick: (slug: string) => void;
}) {
  const p = catalog.projects.find((x) => x.id === id)!;
  const color = GENRE_COLOR[aisle];
  const materials = useMemo(() => {
    const edge = paint(color);
    // Glossy cardboard sleeve: a little sheen on the printed faces.
    const front = new THREE.MeshStandardMaterial({ map: frontCover(shortTitle(p.title), p.when, color, p.image), roughness: 0.55 });
    const back = new THREE.MeshStandardMaterial({ map: backCover(shortTitle(p.title), p.blurb, p.tags, color), roughness: 0.55 });
    return [edge, edge, edge, edge, front, back];
  }, [p, color]);
  const ref = useRef<THREE.Mesh>(null);
  const [hover, setHover] = useState(false);
  const { camera } = useThree();
  const home = useMemo(() => slot(row, i, n), [row, i, n]);
  const hand = useMemo(() => new THREE.Vector3(), []);
  const handQ = useMemo(() => new THREE.Quaternion(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const out = useMemo(() => new THREE.Vector3(), []);
  const turn = useMemo(() => new THREE.Quaternion(), []);
  const pull = useRef(0);
  const ins = useRef(0);
  const deck = useMemo(() => ({ front: new THREE.Vector3(), inside: new THREE.Vector3(), q: new THREE.Quaternion(), m: new THREE.Matrix4() }), []);

  useEffect(() => {
    if (!hover || !interactive) return;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hover, interactive]);

  useFrame((_, dt) => {
    const m = ref.current;
    if (!m) return;
    const b = browse.current;
    const mine = b.inspect === id;
    // pull: 0 on the shelf, 1 in your hands showing the back.
    pull.current += ((mine ? 1 : 0) - pull.current) * Math.min(1, dt / (INSPECT_SECONDS * 0.35));
    const k = smooth(pull.current);
    // In your hands: a little below and left of your gaze, back cover to you.
    const fwd = out.set(0, 0, -1).applyQuaternion(camera.quaternion);
    const left = new THREE.Vector3(-1, 0, 0).applyQuaternion(camera.quaternion);
    hand.copy(camera.position).addScaledVector(fwd, 0.55).addScaledVector(left, 0.16).add(new THREE.Vector3(0, -0.05, 0));
    turn.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI * smooth((pull.current - 0.35) / 0.65));
    handQ.copy(camera.quaternion).multiply(turn);
    m.position.lerpVectors(home, hand, k);
    if (!mine && hover && interactive) m.position.addScaledVector(row.out, 0.035);
    q.copy(row.q).slerp(handQ, k);
    m.quaternion.copy(q);

    // Into the VCR: out of your hands to the slot's mouth, turned to lie flat
    // with its short side to the slot, then slid in until it is gone.
    const want = mine && b.vcr ? (b.insert ?? 0) : 0;
    ins.current = THREE.MathUtils.clamp(ins.current + Math.sign(want - ins.current) * (dt / INSERT_SECONDS), 0, 1);
    m.visible = ins.current < 0.995;
    if (ins.current > 0 && b.vcr) {
      const { slot, out: face } = b.vcr;
      deck.front.copy(slot).addScaledVector(face, 0.2);
      deck.inside.copy(slot).addScaledVector(face, -0.2);
      // Lying flat: width along the slot, length pointing into the deck, face up.
      const along = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), face).normalize();
      deck.m.makeBasis(along, face.clone().negate(), new THREE.Vector3().crossVectors(along, face.clone().negate()));
      deck.q.setFromRotationMatrix(deck.m);
      const u = ins.current;
      if (u < 0.7) {
        const a = smooth(u / 0.7);
        m.position.lerpVectors(hand, deck.front, a);
        m.position.y += Math.sin(a * Math.PI) * 0.06;
        m.quaternion.copy(handQ).slerp(deck.q, a);
      } else {
        m.position.lerpVectors(deck.front, deck.inside, smooth((u - 0.7) / 0.3));
        m.quaternion.copy(deck.q);
      }
    }
  });

  return (
    <mesh
      ref={ref}
      position={home}
      quaternion={row.q}
      material={materials}
      onPointerOver={(e) => {
        if (!interactive) return;
        e.stopPropagation();
        setHover(true);
      }}
      onPointerOut={() => setHover(false)}
      onClick={(e) => {
        if (!interactive) return;
        e.stopPropagation();
        onPick(id);
      }}
    >
      <boxGeometry args={CASE} />
    </mesh>
  );
}

/**
 * Every genre's face-out project tapes. In the store (the default layout)
 * also the ledge the wall run stands on; other rooms build their own shelves.
 * `here` is the genre you are browsing (its tapes take clicks), or 'all'.
 */
export default function Aisles({
  browse,
  here,
  onPick,
  layout = STORE_TAPES,
}: {
  browse: MutableRefObject<Browse>;
  here: AisleId | 'all' | null;
  onPick: (slug: string) => void;
  layout?: TapeLayout;
}) {
  const wall = AISLE_STOPS.client;
  const wallN = aisleProjects('client').length;
  return (
    <group>
      {layout === STORE_TAPES && <TBox p={[wall.faceX + 0.05, wall.base - 0.015, wall.z]} s={[0.14, 0.03, wallN * SPACING + 0.2]} c="#9a5a3a" />}
      {(['client', 'platforms', 'experiments'] as AisleId[]).map((a) => {
        const list = aisleProjects(a);
        return list.map((p, i) => (
          <ProjectTape key={p.id} id={p.id} aisle={a} row={layout[a]} i={i} n={list.length} browse={browse} interactive={here === a || here === 'all'} onPick={onPick} />
        ));
      })}
    </group>
  );
}

/** Spacing between neighbouring face-out tapes (for rooms laying out their own shelves). */
export const TAPE_SPACING = SPACING;
