import * as THREE from 'three';
import { vocab } from '@/variant/vocab';

// Canvas-drawn textures for the store and its street: the shop sign, the
// carpet, posters, lit windows, shutters and the road. Flat colour and bold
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
  g.fillStyle = '#1b1220';
  g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = '#ffd23f';
  g.lineWidth = 10;
  g.strokeRect(14, 14, 996, 228);
  // Tape icon
  g.fillStyle = '#ffd23f';
  g.fillRect(56, 70, 170, 116);
  g.fillStyle = '#1b1220';
  g.beginPath();
  g.arc(104, 128, 24, 0, Math.PI * 2);
  g.arc(178, 128, 24, 0, Math.PI * 2);
  g.fill();
  g.fillRect(96, 160, 90, 14);
  // Name
  g.fillStyle = '#ffd23f';
  g.font = '900 112px "Arial Black", Impact, sans-serif';
  g.textBaseline = 'middle';
  g.fillText(vocab.place.toUpperCase(), 262, 112);
  g.fillStyle = '#ff5ca8';
  g.font = '800 40px "Arial Black", Impact, sans-serif';
  g.fillText('VIDEO  ·  RENTAL  ·  OPEN LATE', 266, 196);
  return tex(c);
}

/** Loud geometric carpet. */
export function carpet() {
  const { c, g } = canvas(512, 512);
  g.fillStyle = '#2b1f4a';
  g.fillRect(0, 0, 512, 512);
  const r = rng(7);
  const colors = ['#ff5ca8', '#2ec4d6', '#ffd23f', '#6c4bd6'];
  for (let i = 0; i < 70; i++) {
    g.save();
    g.translate(r() * 512, r() * 512);
    g.rotate(r() * Math.PI);
    g.fillStyle = colors[i % colors.length];
    g.globalAlpha = 0.85;
    const k = i % 3;
    if (k === 0) g.fillRect(-10, -3, 20, 6);
    else if (k === 1) {
      g.beginPath();
      g.moveTo(0, -9);
      g.lineTo(8, 6);
      g.lineTo(-8, 6);
      g.closePath();
      g.fill();
    } else {
      g.beginPath();
      g.arc(0, 0, 5, 0, Math.PI * 2);
      g.lineWidth = 3;
      g.strokeStyle = colors[(i + 1) % colors.length];
      g.stroke();
    }
    g.restore();
  }
  return tex(c, [4, 5]);
}

/** A poster: bold shapes on a colour field, a title band with no words. */
export function poster(seed: number) {
  const { c, g } = canvas(256, 384);
  const r = rng(seed);
  const fields = ['#ff5ca8', '#2ec4d6', '#ffd23f', '#6c4bd6', '#ff7a3d', '#1e9e6a'];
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
  g.fillStyle = '#1b1220';
  g.fillRect(0, 300, 256, 84);
  g.fillStyle = '#fff6e0';
  for (let i = 0; i < 3; i++) g.fillRect(24, 318 + i * 18, 120 + r() * 90, 8);
  g.strokeStyle = '#1b1220';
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
      g.fillStyle = '#1b1220';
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
    g.fillStyle = ['#ff5ca8', '#ffd23f', '#2ec4d6'][Math.floor(r() * 3)];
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
