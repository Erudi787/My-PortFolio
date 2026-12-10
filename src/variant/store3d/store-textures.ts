import * as THREE from 'three';
import { vocab } from '@/variant/vocab';

// Canvas-drawn textures for the store and its street: the shop sign, the
// rug, posters, lit windows, shutters and the road. Flat colour and bold
// shapes to suit the toon shading; no real titles, brands or faces.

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

/** The shop sign: the site's label in chunky type over a tape icon, yellow on ink. */
export function shopSign() {
  const { c, g } = canvas(1024, 256);
  g.fillStyle = '#2a1d16';
  g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = '#d1a447';
  g.lineWidth = 10;
  g.strokeRect(14, 14, 996, 228);
  // Tape icon
  g.fillStyle = '#d1a447';
  g.fillRect(56, 70, 170, 116);
  g.fillStyle = '#2a1d16';
  g.beginPath();
  g.arc(104, 128, 24, 0, Math.PI * 2);
  g.arc(178, 128, 24, 0, Math.PI * 2);
  g.fill();
  g.fillRect(96, 160, 90, 14);
  // Name
  g.fillStyle = '#d1a447';
  g.font = '900 112px "Arial Black", Impact, sans-serif';
  g.textBaseline = 'middle';
  g.fillText(vocab.place.toUpperCase(), 262, 112);
  g.fillStyle = '#b5615a';
  g.font = '800 40px "Arial Black", Impact, sans-serif';
  g.fillText('VIDEO  ·  RENTAL  ·  OPEN LATE', 266, 196);
  return tex(c);
}

/** A poster: bold shapes on a colour field, a title band with no words. */
export function poster(seed: number) {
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
  return tex(c);
}

/** Rows of windows on an upper storey: some lit, some dark, some with blinds. */
export function windows(seed: number, cols: number, rows: number, wall: string) {
  const { c, g } = canvas(64 * cols, 96 * rows);
  const r = rng(seed);
  g.fillStyle = wall;
  g.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const lit = r() > 0.45;
      g.fillStyle = lit ? (r() > 0.5 ? '#ffcf7a' : '#ffe9b8') : '#22263a';
      g.fillRect(x * 64 + 12, y * 96 + 16, 40, 56);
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

/** Wet asphalt with lane marks. */
export function asphalt() {
  const { c, g } = canvas(512, 512);
  g.fillStyle = '#2c2d38';
  g.fillRect(0, 0, 512, 512);
  const r = rng(3);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() > 0.5 ? '#34354a' : '#26273a';
    g.fillRect(r() * 512, r() * 512, 2, 2);
  }
  g.fillStyle = '#e9e2c9';
  for (let x = 0; x < 512; x += 128) g.fillRect(x + 20, 250, 70, 10);
  return tex(c, [6, 1]);
}

/** Paving slabs. */
export function paving() {
  const { c, g } = canvas(256, 256);
  g.fillStyle = '#7d7f8c';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#5f6170';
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
  return tex(c);
}

/** A hanging aisle sign: chunky label on a sticker colour with an ink border. */
export function aisleSign(text: string, bg: string, fg = '#2a1d16') {
  const { c, g } = canvas(512, 160);
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 160);
  g.strokeStyle = '#2a1d16';
  g.lineWidth = 12;
  g.strokeRect(6, 6, 500, 148);
  g.fillStyle = fg;
  let size = 76;
  g.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
  while (g.measureText(text.toUpperCase()).width > 450 && size > 30) {
    size -= 2;
    g.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text.toUpperCase(), 256, 84);
  return tex(c);
}

/** Neon lettering on black (drawn with additive blending, so black drops out). */
export function neonText(text: string, color: string) {
  const { c, g } = canvas(1024, 256);
  g.fillStyle = '#000';
  g.fillRect(0, 0, 1024, 256);
  let size = 120;
  g.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
  while (g.measureText(text).width > 900 && size > 40) {
    size -= 4;
    g.font = `900 ${size}px "Arial Black", Impact, sans-serif`;
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = color;
  g.shadowBlur = 30;
  g.strokeStyle = color;
  g.lineWidth = 10;
  g.strokeText(text, 512, 132);
  g.shadowBlur = 0;
  g.fillStyle = '#ffffff';
  g.fillText(text, 512, 132);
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
