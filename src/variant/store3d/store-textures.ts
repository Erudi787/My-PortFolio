import * as THREE from 'three';
import { vocab } from '@/variant/vocab';

// Canvas-drawn textures for the store and its street: the shop sign, the
// rug, posters, lit windows, shutters and the road. Print, paper and paint
// get the `age` pass so nothing looks fresh off the press; no real titles,
// brands or faces.

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, g: c.getContext('2d')! };
}
function tex(c: HTMLCanvasElement, repeat?: [number, number]) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Aging {
  /** How washed-out the print is (0 = fresh, 0.3 = left in a sunny window for years). */
  fade?: number;
  /** Fold lines across the sheet. */
  creases?: number;
  /** Edge wear and grime, 0..1.5. */
  edges?: number;
  /** Strips of old sticky tape on the corners (posters on a wall). */
  tape?: boolean;
}

/**
 * Wear a freshly drawn canvas in place: a warm yellowing, sun fade from the top,
 * paper grain, grime and rubbed-off nicks at the edges, fold creases and scuffs.
 */
export function age(g: CanvasRenderingContext2D, w: number, h: number, seed: number, { fade = 0.14, creases = 1, edges = 1, tape = false }: Aging = {}) {
  const r = rng(seed * 7919 + 13);
  const k = Math.min(w, h) / 256; // detail scale: the same wear on big and small sheets
  g.save();
  g.textAlign = 'start';
  // Years of light: yellow the whites, lift the darks, the top a little more.
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = '#f2e1c0';
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = `rgba(236,222,196,${fade})`;
  g.fillRect(0, 0, w, h);
  const sun = g.createLinearGradient(0, 0, 0, h);
  sun.addColorStop(0, `rgba(240,228,205,${fade})`);
  sun.addColorStop(0.55, 'rgba(240,228,205,0)');
  g.fillStyle = sun;
  g.fillRect(0, 0, w, h);
  // Paper grain.
  const n = Math.round((w * h) / 28);
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,248,230,0.07)' : 'rgba(60,40,25,0.07)';
    g.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 1.5);
  }
  // Grime gathering toward the edges.
  if (edges > 0) {
    const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.max(w, h) * 0.72);
    v.addColorStop(0, 'rgba(60,40,20,0)');
    v.addColorStop(1, `rgba(60,40,20,${0.3 * edges})`);
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    // Nicks where the print has rubbed off the edges.
    const nicks = Math.round(((w + h) / 32) * edges);
    for (let i = 0; i < nicks; i++) {
      g.fillStyle = `rgba(240,229,206,${0.25 + r() * 0.4})`;
      const side = Math.floor(r() * 4);
      const t = r();
      const a = (1 + r() * r() * 7) * k;
      const b = (0.5 + r() * 1.2) * k;
      if (side === 0) g.fillRect(t * w, 0, a * 2, b * 2);
      else if (side === 1) g.fillRect(w - b * 2, t * h, b * 2, a * 2);
      else if (side === 2) g.fillRect(t * w, h - b * 2, a * 2, b * 2);
      else g.fillRect(0, t * h, b * 2, a * 2);
    }
  }
  // Fold creases: a bright ridge with a shadow beside it, a little wobbly.
  for (let i = 0; i < creases; i++) {
    const across = r() < 0.5;
    const at = (0.3 + r() * 0.4) * (across ? h : w);
    for (const [col, off] of [['rgba(255,250,235,0.32)', 0], ['rgba(40,25,15,0.22)', 1.5 * k]] as const) {
      g.strokeStyle = col;
      g.lineWidth = 1.4 * k;
      g.beginPath();
      const steps = 6;
      for (let s2 = 0; s2 <= steps; s2++) {
        const u = (s2 / steps) * (across ? w : h);
        const j = at + off + (r() - 0.5) * 2 * k;
        if (across) g.lineTo(u, j);
        else g.lineTo(j, u);
      }
      g.stroke();
    }
  }
  // Scuffs.
  g.strokeStyle = 'rgba(250,240,220,0.2)';
  for (let i = 0; i < 4; i++) {
    g.lineWidth = (0.8 + r() * 1.2) * k;
    const x = r() * w;
    const y = r() * h;
    const l = (10 + r() * 30) * k;
    const a = r() * Math.PI;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  // Old tape holding it to the wall.
  if (tape) {
    g.fillStyle = 'rgba(236,222,180,0.6)';
    for (const [x, y, a] of [[0, 0, -0.7], [w, 0, 0.7], [w, h, -0.7], [0, h, 0.7]] as const) {
      if (r() < 0.2) continue; // one has come away
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillRect(-w * 0.1, -h * 0.022, w * 0.2, h * 0.044);
      g.restore();
    }
  }
  g.restore();
}

/** Old timber: boards with seams and a wavy grain, for painted signs. */
function wood(g: CanvasRenderingContext2D, w: number, h: number, seed: number, base = '#6e4a30') {
  const r = rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  const board = h / Math.max(1, Math.round(h / 90));
  for (let y = 0; y < h; y += 2) {
    g.strokeStyle = r() < 0.5 ? 'rgba(30,18,10,0.16)' : 'rgba(255,220,170,0.07)';
    g.lineWidth = 1 + r();
    g.beginPath();
    const ph = r() * 6;
    for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / 60 + ph) * 2);
    g.stroke();
  }
  g.fillStyle = 'rgba(25,14,8,0.55)';
  for (let y = board; y < h - 1; y += board) g.fillRect(0, y - 1, w, 2);
}

/**
 * The shop sign: a long painted board, the name sign-written in gilt with a
 * drop shadow, a line of small print under it, the paint weathered.
 */
export function shopSign() {
  const w = 1024;
  const h = 128;
  const { c, g } = canvas(w, h);
  wood(g, w, h, 91, '#5a3b26');
  const m = 8;
  g.fillStyle = '#2f4a44';
  g.fillRect(m, m, w - m * 2, h - m * 2);
  g.strokeStyle = '#c9a45c';
  g.lineWidth = 2;
  g.strokeRect(m + 7, m + 7, w - (m + 7) * 2, h - (m + 7) * 2);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const name = vocab.place.toUpperCase();
  let size = 60;
  const font = (px: number) => `700 ${px}px Georgia, "Times New Roman", serif`;
  g.font = font(size);
  while (g.measureText(name).width > w * 0.62 && size > 24) {
    size -= 2;
    g.font = font(size);
  }
  // Drop shade, then the gilt.
  g.fillStyle = 'rgba(15,10,6,0.7)';
  g.fillText(name, w / 2 + 3, 54 + 3);
  const gilt = g.createLinearGradient(0, 54 - size / 2, 0, 54 + size / 2);
  gilt.addColorStop(0, '#f3dc9a');
  gilt.addColorStop(0.5, '#c9a045');
  gilt.addColorStop(1, '#e8c879');
  g.fillStyle = gilt;
  g.fillText(name, w / 2, 54);
  g.fillStyle = '#e8dcc0';
  g.font = '700 17px Georgia, "Times New Roman", serif';
  g.fillText('V I D E O   R E N T A L   ·   O P E N   L A T E', w / 2, 100);
  age(g, w, h, 92, { fade: 0.12, creases: 0, edges: 0.9 });
  return tex(c);
}

/** Awning canvas: faded cream and brick-red stripes, weathered. Tiles across. */
export function awning() {
  const { c, g } = canvas(256, 256);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = i % 2 ? '#e9dcc0' : '#9e4a3c';
    g.fillRect(i * 64, 0, 64, 256);
  }
  age(g, 256, 256, 33, { fade: 0.16, creases: 0, edges: 0.4 });
  const r = rng(34);
  // Rain streaks down the canvas.
  for (let i = 0; i < 30; i++) {
    g.fillStyle = 'rgba(40,28,20,0.08)';
    g.fillRect(r() * 256, r() * 200, 1 + r() * 2, 30 + r() * 60);
  }
  return tex(c, [1, 1]);
}

/** The awning's scalloped valance: the same stripes, cut into a wave along the bottom (alpha). */
export function valance() {
  const { c, g } = canvas(256, 64);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = i % 2 ? '#e9dcc0' : '#9e4a3c';
    g.fillRect(i * 64, 0, 64, 64);
  }
  age(g, 256, 64, 35, { fade: 0.16, creases: 0, edges: 0 });
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.ellipse(i * 64 + 64, 64, 32, 22, 0, Math.PI, 0);
    g.lineTo(i * 64 + 96, 64);
    g.lineTo(i * 64 + 32, 64);
    g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  return tex(c, [1, 1]);
}

/** A card hung in the door: OPEN in hand-painted red on yellowed board. */
export function doorCard() {
  const { c, g } = canvas(256, 128);
  g.fillStyle = '#efe4c8';
  g.fillRect(0, 0, 256, 128);
  g.strokeStyle = '#9e4a3c';
  g.lineWidth = 4;
  g.strokeRect(10, 10, 236, 108);
  g.fillStyle = '#9e4a3c';
  g.font = '700 62px Georgia, "Times New Roman", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('OPEN', 128, 62);
  g.font = '700 14px Georgia, "Times New Roman", serif';
  g.fillStyle = '#4a3326';
  g.fillText('PLEASE COME IN', 128, 104);
  age(g, 256, 128, 71, { fade: 0.14, creases: 1, edges: 0.8 });
  return tex(c);
}

/** A poster: bold shapes on a colour field, a title band with no words. */
export function poster(seed: number, wear: Aging = {}) {
  const { c, g } = canvas(256, 384);
  const r = rng(seed);
  const fields = ['#b5615a', '#5f8f88', '#d1a447', '#6f5a73', '#c0703f', '#4f6b3a'];
  const bg = fields[Math.floor(r() * fields.length)];
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 384);
  for (let i = 0; i < 5; i++) {
    g.fillStyle = fields[Math.floor(r() * fields.length)];
    g.globalAlpha = 0.9;
    const shape = Math.floor(r() * 3);
    const x = 30 + r() * 196;
    const y = 40 + r() * 220;
    const s = 30 + r() * 90;
    g.beginPath();
    if (shape === 0) g.arc(x, y, s / 2, 0, Math.PI * 2);
    else if (shape === 1) g.rect(x - s / 2, y - s / 2, s, s);
    else {
      g.moveTo(x, y - s / 2);
      g.lineTo(x + s / 2, y + s / 2);
      g.lineTo(x - s / 2, y + s / 2);
      g.closePath();
    }
    g.fill();
  }
  g.globalAlpha = 1;
  g.fillStyle = '#2a1d16';
  g.fillRect(0, 300, 256, 84);
  g.fillStyle = '#fff6e0';
  for (let i = 0; i < 3; i++) g.fillRect(24, 318 + i * 18, 120 + r() * 90, 8);
  g.strokeStyle = '#2a1d16';
  g.lineWidth = 10;
  g.strokeRect(5, 5, 246, 374);
  age(g, 256, 384, seed, { fade: 0.18, ...wear });
  return tex(c);
}

/**
 * Rows of windows on an upper storey: some lit, some dark, some with blinds.
 * With no `wall` the gaps stay transparent, so the brick behind shows through.
 */
export function windows(seed: number, cols: number, rows: number, wall?: string) {
  const { c, g } = canvas(64 * cols, 96 * rows);
  const r = rng(seed);
  if (wall) {
    g.fillStyle = wall;
    g.fillRect(0, 0, c.width, c.height);
  }
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const lit = r() > 0.45;
      // Painted frame and a stone lintel, then the pane.
      g.fillStyle = '#d8cbb0';
      g.fillRect(x * 64 + 8, y * 96 + 8, 48, 7);
      g.fillStyle = '#e6dcc6';
      g.fillRect(x * 64 + 10, y * 96 + 14, 44, 60);
      g.fillStyle = lit ? (r() > 0.5 ? '#ffcf7a' : '#ffe9b8') : '#2b2a2c';
      g.fillRect(x * 64 + 12, y * 96 + 16, 40, 56);
      g.fillStyle = '#e6dcc6';
      g.fillRect(x * 64 + 31, y * 96 + 16, 2, 56);
      g.fillRect(x * 64 + 12, y * 96 + 42, 40, 2);
      if (lit && r() > 0.5) {
        g.fillStyle = 'rgba(0,0,0,0.25)';
        for (let b = 0; b < 4; b++) g.fillRect(x * 64 + 12, y * 96 + 18 + b * 14, 40, 5);
      }
      g.fillStyle = '#2a1d16';
      g.fillRect(x * 64 + 8, y * 96 + 72, 48, 6);
    }
  }
  return tex(c);
}

/** A rolled-down shop shutter, with a sticker or two. */
export function shutter(seed: number) {
  const { c, g } = canvas(256, 256);
  const r = rng(seed);
  g.fillStyle = '#8a93a6';
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 10) {
    g.fillStyle = y % 20 === 0 ? '#7a8396' : '#98a1b4';
    g.fillRect(0, y, 256, 6);
  }
  for (let i = 0; i < 2; i++) {
    g.fillStyle = ['#b5615a', '#d1a447', '#5f8f88'][Math.floor(r() * 3)];
    g.beginPath();
    g.arc(40 + r() * 180, 60 + r() * 150, 14 + r() * 12, 0, Math.PI * 2);
    g.fill();
  }
  return tex(c);
}

/** Paving slabs. */
export function paving() {
  const { c, g } = canvas(256, 256);
  g.fillStyle = '#a39d93';
  g.fillRect(0, 0, 256, 256);
  // Slabs a shade apart from each other, as old paving is.
  const r = rng(57);
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      g.fillStyle = `rgba(${r() < 0.5 ? '255,245,225' : '40,30,20'},${0.04 + r() * 0.08})`;
      g.fillRect(x, y, 64, 64);
    }
  }
  g.strokeStyle = '#6f6a62';
  g.lineWidth = 4;
  for (let i = 0; i <= 256; i += 64) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 256);
    g.moveTo(0, i);
    g.lineTo(256, i);
    g.stroke();
  }
  return tex(c, [12, 2]);
}

/** A small shop's sign icon (bowl, cup, star), for the neighbours. */
export function iconSign(kind: 'bowl' | 'cup' | 'star', bg: string) {
  const { c, g } = canvas(256, 128);
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#fff6e0';
  g.strokeStyle = '#fff6e0';
  g.lineWidth = 8;
  if (kind === 'bowl') {
    g.beginPath();
    g.arc(128, 60, 40, 0, Math.PI);
    g.fill();
    g.fillRect(80, 56, 96, 8);
    g.beginPath();
    g.moveTo(150, 20);
    g.lineTo(120, 56);
    g.stroke();
  } else if (kind === 'cup') {
    g.fillRect(100, 40, 50, 56);
    g.beginPath();
    g.arc(158, 66, 14, -Math.PI / 2, Math.PI / 2);
    g.stroke();
  } else {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 ? 20 : 46;
      g.lineTo(128 + Math.cos(a) * rr, 64 + Math.sin(a) * rr);
    }
    g.closePath();
    g.fill();
  }
  return tex(c);
}

/**
 * A tape spine, drawn in greys so each tape's own colour tints it: a mid-tone
 * body, a white label band with title strokes, and a dark foot band.
 */
export function spine() {
  const { c, g } = canvas(64, 256);
  g.fillStyle = '#9a9a9a';
  g.fillRect(0, 0, 64, 256);
  g.fillStyle = '#ffffff';
  g.fillRect(6, 34, 52, 104);
  g.fillStyle = '#3a3a3a';
  for (let i = 0; i < 4; i++) g.fillRect(14 + (i % 2) * 6, 48 + i * 22, 30 - (i % 3) * 6, 8);
  g.fillStyle = '#4a4a4a';
  g.fillRect(0, 214, 64, 42);
  g.fillStyle = '#d8d8d8';
  g.fillRect(20, 226, 24, 16);
  // The rental sticker, and a price dot half peeled off.
  g.fillStyle = '#f4f4f4';
  g.beginPath();
  g.arc(32, 168, 15, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#5a5a5a';
  g.lineWidth = 2;
  g.stroke();
  g.fillStyle = '#5a5a5a';
  g.fillRect(24, 165, 16, 5);
  g.fillStyle = '#e2e2e2';
  g.beginPath();
  g.arc(48, 20, 7, 0.4, Math.PI * 1.6);
  g.fill();
  // Scuffs from years in and out of the shelf: grey, so the tint still works.
  const r = rng(9);
  g.fillStyle = 'rgba(255,255,255,0.22)';
  for (let i = 0; i < 40; i++) g.fillRect(r() < 0.5 ? r() * 4 : 60 + r() * 4, r() * 256, 1 + r() * 2, 2 + r() * 8);
  g.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 300; i++) g.fillRect(r() * 64, r() * 256, 1, 1);
  return tex(c);
}

/** Face-out cover for a section tape: a bold title on a colour field. */
export function sectionCover(title: string, bg: string, seed: number) {
  const { c, g } = canvas(256, 448);
  const r = rng(seed);
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 448);
  // Halftone corner
  g.fillStyle = 'rgba(27,18,32,0.22)';
  for (let y = 0; y < 200; y += 14) {
    for (let x = 0; x < 256; x += 14) {
      const k = Math.max(0, 1 - (x + y) / 260);
      if (k > 0) {
        g.beginPath();
        g.arc(x + 7, y + 7, 6 * k, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  // A shape
  g.fillStyle = '#fff6e0';
  g.globalAlpha = 0.9;
  g.beginPath();
  g.arc(70 + r() * 120, 150 + r() * 60, 50 + r() * 30, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;
  // Sticker title
  g.save();
  g.translate(128, 330);
  g.rotate(-0.06);
  g.fillStyle = '#2a1d16';
  g.fillRect(-118, -44, 236, 88);
  g.fillStyle = '#d1a447';
  let size = 58;
  g.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
  while (g.measureText(title.toUpperCase()).width > 216 && size > 24) {
    size -= 2;
    g.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(title.toUpperCase(), 0, 2);
  g.restore();
  g.fillStyle = '#2a1d16';
  g.font = '800 20px "Arial Black", Impact, sans-serif';
  g.fillText('STAFF PICK', 18, 420);
  g.strokeStyle = '#2a1d16';
  g.lineWidth = 10;
  g.strokeRect(5, 5, 246, 438);
  age(g, 256, 448, seed, { fade: 0.12 });
  return tex(c);
}

/**
 * A hand-painted board: a panel of colour on old timber, the lettering brushed
 * on in a sign-writer's serif with a pinstripe round it, the paint chipped.
 */
export function aisleSign(text: string, bg: string, fg = '#2a1d16', w = 512, h = 160) {
  const { c, g } = canvas(w, h);
  const seed = [...text].reduce((a, ch) => (Math.imul(a, 31) + ch.charCodeAt(0)) | 0, 7) >>> 0;
  const r = rng(seed);
  wood(g, w, h, seed);
  const m = Math.round(h * 0.09);
  g.fillStyle = bg;
  g.fillRect(m, m, w - m * 2, h - m * 2);
  // Pinstripe inside the panel.
  g.strokeStyle = fg;
  g.globalAlpha = 0.7;
  g.lineWidth = Math.max(2, h * 0.016);
  const p = m + h * 0.07;
  g.strokeRect(p, p, w - p * 2, h - p * 2);
  g.globalAlpha = 1;
  // Lettering: one pass, then a thinner second pass a hair off, like a brush.
  let size = h * 0.46;
  const font = (px: number) => `700 ${px}px Georgia, "Times New Roman", serif`;
  g.font = font(size);
  while (g.measureText(text.toUpperCase()).width > w - p * 2 - h * 0.25 && size > 16) {
    size -= 2;
    g.font = font(size);
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = fg;
  g.fillText(text.toUpperCase(), w / 2, h / 2 + h * 0.03);
  g.globalAlpha = 0.25;
  g.fillText(text.toUpperCase(), w / 2 + 1.2, h / 2 + h * 0.03 - 0.8);
  g.globalAlpha = 1;
  // Chips where the paint has flaked back to the wood.
  for (let i = 0; i < Math.round(w / 14); i++) {
    const nearEdge = r() < 0.7;
    const x = nearEdge ? (r() < 0.5 ? m + r() * h * 0.15 : w - m - r() * h * 0.15) : m + r() * (w - m * 2);
    const y = nearEdge && r() < 0.5 ? (r() < 0.5 ? m + r() * 6 : h - m - r() * 6) : m + r() * (h - m * 2);
    const s2 = 2 + r() * h * 0.035;
    g.fillStyle = r() < 0.5 ? '#6e4a30' : '#5a3a24';
    g.beginPath();
    g.moveTo(x, y);
    for (let a = 0; a < 5; a++) g.lineTo(x + Math.cos(a * 1.3) * s2 * (0.5 + r()), y + Math.sin(a * 1.3) * s2 * (0.5 + r()));
    g.fill();
  }
  age(g, w, h, seed, { fade: 0.1, creases: 0, edges: 0.7 });
  return tex(c);
}

/**
 * Neon lettering on black (drawn with additive blending, so black drops out).
 * `only` / `skip` pick out one letter, so a tired tube can flicker on its own
 * texture laid exactly over the rest.
 */
export function neonText(text: string, color: string, { only, skip }: { only?: number; skip?: number } = {}) {
  const { c, g } = canvas(512, 192);
  g.fillStyle = '#000';
  g.fillRect(0, 0, 512, 192);
  let size = 130;
  const font = (px: number) => `400 ${px}px Georgia, "Times New Roman", serif`;
  g.font = font(size);
  while (g.measureText(text).width > 440 && size > 40) {
    size -= 4;
    g.font = font(size);
  }
  g.textBaseline = 'middle';
  const x0 = 256 - g.measureText(text).width / 2;
  [...text].forEach((ch, i) => {
    if ((only !== undefined && i !== only) || i === skip) return;
    const x = x0 + g.measureText(text.slice(0, i)).width;
    g.shadowColor = color;
    g.shadowBlur = 22;
    g.strokeStyle = color;
    g.lineWidth = 9;
    g.strokeText(ch, x, 100);
    g.shadowBlur = 0;
    g.strokeStyle = '#ffffff';
    g.lineWidth = 3;
    g.strokeText(ch, x, 100);
  });
  return tex(c);
}

/** A back-lit arcade marquee: a printed sunburst and the word in chunky type. */
export function marquee(text: string) {
  const { c, g } = canvas(512, 128);
  const sky = g.createLinearGradient(0, 0, 0, 128);
  sky.addColorStop(0, '#e9c98a');
  sky.addColorStop(1, '#c0703f');
  g.fillStyle = sky;
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = 'rgba(255,240,205,0.35)';
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    g.beginPath();
    g.moveTo(256, 150);
    g.lineTo(256 + Math.cos(a) * 600, 150 + Math.sin(a) * 600);
    g.lineTo(256 + Math.cos(a + 0.12) * 600, 150 + Math.sin(a + 0.12) * 600);
    g.fill();
  }
  g.font = '900 78px "Arial Black", Impact, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.strokeStyle = '#2a1d16';
  g.lineWidth = 12;
  g.strokeText(text, 256, 68);
  g.fillStyle = '#fbf0d6';
  g.fillText(text, 256, 68);
  age(g, 512, 128, 61, { fade: 0.08, creases: 0, edges: 0.8 });
  return tex(c);
}

/** A little maker's badge for the TV: chrome script on a dark plate. No real make. */
export function tvBadge() {
  const { c, g } = canvas(256, 64);
  g.fillStyle = '#26221f';
  g.fillRect(0, 0, 256, 64);
  const chrome = g.createLinearGradient(0, 10, 0, 54);
  chrome.addColorStop(0, '#f2f2ee');
  chrome.addColorStop(0.5, '#8d8a84');
  chrome.addColorStop(1, '#d8d6d0');
  g.fillStyle = chrome;
  g.font = 'italic 700 40px Georgia, "Times New Roman", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('Solid State', 128, 34);
  return tex(c);
}

/** The VCR's clock window: green digits on black. */
export function vcrClock() {
  const { c, g } = canvas(128, 48);
  g.fillStyle = '#000';
  g.fillRect(0, 0, 128, 48);
  g.fillStyle = '#5dff9a';
  g.font = '700 34px "Courier New", monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('12:00', 64, 26);
  return tex(c);
}

/** The arcade cabinet's screen between games: a dotted maze and a blinking prompt. */
export function attract() {
  const { c, g } = canvas(256, 290);
  g.fillStyle = '#05061a';
  g.fillRect(0, 0, 256, 290);
  g.strokeStyle = '#3b5bff';
  g.lineWidth = 6;
  const r = rng(77);
  for (let i = 0; i < 9; i++) {
    const x = 20 + Math.floor(r() * 6) * 36;
    const y = 30 + Math.floor(r() * 6) * 36;
    g.strokeRect(x, y, 24 + Math.floor(r() * 2) * 36, 12);
  }
  g.strokeRect(8, 8, 240, 220);
  g.fillStyle = '#ffd6a0';
  for (let x = 22; x < 240; x += 18) {
    for (let y = 22; y < 220; y += 18) {
      if (r() > 0.45) {
        g.fillRect(x, y, 3, 3);
      }
    }
  }
  g.fillStyle = '#d1a447';
  g.font = '900 22px "Courier New", monospace';
  g.textAlign = 'center';
  g.fillText('PRESS START', 128, 262);
  return tex(c);
}

/** The membership clipboard on the counter: a printed form with ruled lines. */
export function memberForm() {
  const { c, g } = canvas(192, 256);
  g.fillStyle = '#fbf6ea';
  g.fillRect(0, 0, 192, 256);
  g.fillStyle = '#b5615a';
  g.fillRect(0, 0, 192, 44);
  g.fillStyle = '#2a1d16';
  g.font = '900 20px "Arial Black", Impact, sans-serif';
  g.textAlign = 'center';
  g.fillText('MEMBERSHIP', 96, 30);
  g.strokeStyle = '#2a1d16';
  g.lineWidth = 2;
  for (let y = 80; y < 240; y += 30) {
    g.beginPath();
    g.moveTo(18, y);
    g.lineTo(174, y);
    g.stroke();
  }
  age(g, 192, 256, 23, { fade: 0.08, creases: 1, edges: 0.6 });
  return tex(c);
}

/** A worn flat-weave rug: stepped diamonds and banded borders in faded wool colours. */
export function rug() {
  const { c, g } = canvas(512, 320);
  const r = rng(305);
  g.fillStyle = '#d9c29a';
  g.fillRect(0, 0, 512, 320);
  const bands = ['#8e3b2e', '#3f5f5a', '#c08a3a', '#8e3b2e'];
  bands.forEach((col, i) => {
    g.fillStyle = col;
    g.fillRect(i * 12, i * 12, 512 - i * 24, 8);
    g.fillRect(i * 12, 320 - i * 12 - 8, 512 - i * 24, 8);
    g.fillRect(i * 12, i * 12, 8, 320 - i * 24);
    g.fillRect(512 - i * 12 - 8, i * 12, 8, 320 - i * 24);
  });
  // Stepped diamonds down the field.
  const cols = ['#8e3b2e', '#3f5f5a', '#c08a3a'];
  for (let k = 0; k < 4; k++) {
    const cx = 110 + k * 98;
    const cy = 160;
    for (let s = 5; s > 0; s--) {
      g.fillStyle = cols[(s + k) % 3];
      const w = s * 16;
      const h = s * 22;
      g.beginPath();
      g.moveTo(cx, cy - h);
      g.lineTo(cx + w, cy);
      g.lineTo(cx, cy + h);
      g.lineTo(cx - w, cy);
      g.closePath();
      g.fill();
    }
  }
  // Wear: pale patches, a darker path where feet go, and the weave.
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,240,215,0.08)' : 'rgba(40,25,15,0.07)';
    g.fillRect(r() * 512, r() * 320, 2 + r() * 6, 1 + r() * 2);
  }
  g.fillStyle = 'rgba(255,245,225,0.18)';
  g.beginPath();
  g.ellipse(256, 170, 150, 70, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.05)';
  for (let y = 0; y < 320; y += 3) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(512, y);
    g.stroke();
  }
  return tex(c);
}

/**
 * Rain on a window pane: beads and a few runs, on clear. Tiles vertically so
 * the runs can be scrolled slowly down the glass.
 */
export function rainGlass() {
  const { c, g } = canvas(256, 256);
  const r = rng(71);
  for (let i = 0; i < 260; i++) {
    const x = r() * 256;
    const y = r() * 256;
    const s = 0.8 + r() * 2.6;
    // A bead is mostly clear: a faint body, a darker lower rim, one glint.
    g.fillStyle = `rgba(215,225,235,${0.08 + r() * 0.12})`;
    g.beginPath();
    g.ellipse(x, y, s, s * 1.25, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(60,70,80,0.25)';
    g.lineWidth = 0.7;
    g.beginPath();
    g.ellipse(x, y, s, s * 1.25, 0, 0.2, Math.PI - 0.2);
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.fillRect(x - s * 0.4, y - s * 0.65, 1, 1);
  }
  g.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const x = r() * 256;
    const y = r() * 256;
    g.strokeStyle = `rgba(225,233,242,${0.12 + r() * 0.15})`;
    g.lineWidth = 1 + r() * 1.5;
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + (r() - 0.5) * 8, y + 30, x + (r() - 0.5) * 8, y + 60, x + (r() - 0.5) * 6, y + 70 + r() * 60);
    g.stroke();
  }
  return tex(c, [1, 1]);
}

/** Frost creeping in from a pane's edges, clear in the middle. */
export function frostGlass() {
  const { c, g } = canvas(256, 256);
  const r = rng(73);
  const grad = g.createRadialGradient(128, 128, 40, 128, 128, 182);
  grad.addColorStop(0, 'rgba(240,246,252,0)');
  grad.addColorStop(0.6, 'rgba(240,246,252,0.35)');
  grad.addColorStop(1, 'rgba(248,252,255,0.9)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  // Feathery crystals reaching in from the edges.
  g.strokeStyle = 'rgba(255,255,255,0.5)';
  g.lineWidth = 0.8;
  for (let i = 0; i < 90; i++) {
    const edge = Math.floor(r() * 4);
    let x = edge === 0 ? 0 : edge === 1 ? 256 : r() * 256;
    let y = edge === 2 ? 0 : edge === 3 ? 256 : r() * 256;
    let a = Math.atan2(128 - y, 128 - x) + (r() - 0.5) * 0.9;
    const len = 14 + r() * 40;
    for (let s = 0; s < len; s += 4) {
      const nx = x + Math.cos(a) * 4;
      const ny = y + Math.sin(a) * 4;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(nx, ny);
      g.stroke();
      if (r() < 0.35) {
        const b = a + (r() < 0.5 ? 0.9 : -0.9);
        g.beginPath();
        g.moveTo(nx, ny);
        g.lineTo(nx + Math.cos(b) * 6, ny + Math.sin(b) * 6);
        g.stroke();
      }
      x = nx;
      y = ny;
      a += (r() - 0.5) * 0.3;
    }
  }
  return tex(c);
}
