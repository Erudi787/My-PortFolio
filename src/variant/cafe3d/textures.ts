import * as THREE from 'three';
import { mulberry32 } from './room-data';

// Surfaces painted onto 2D canvases at load time, so the room has grain, plaster,
// cloth and chalk without downloading any images. Each is generated once.
const cache = new Map<string, THREE.CanvasTexture>();

function make(key: string, w: number, h: number, paint: (g: CanvasRenderingContext2D, r: () => number) => void, repeat?: [number, number], srgb = true) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  paint(g, mulberry32(key.length * 7919 + w));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(...repeat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  cache.set(key, t);
  return t;
}

function speckle(g: CanvasRenderingContext2D, r: () => number, w: number, h: number, n: number, a: number) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
}

export const plaster = () =>
  make('plaster', 512, 512, (g, r) => {
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#eee1ca');
    grad.addColorStop(1, '#dfcba9');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(${r() > 0.5 ? '255,250,235' : '150,115,75'},${0.03 + r() * 0.04})`;
      g.beginPath();
      g.arc(r() * 512, r() * 512, 20 + r() * 80, 0, 7);
      g.fill();
    }
    speckle(g, r, 512, 512, 2500, 0.05);
  }, [3, 1.4]);

export const woodPlanks = () =>
  make('planks', 1024, 1024, (g, r) => {
    const n = 9;
    for (let i = 0; i < n; i++) {
      const h = 1024 / n;
      g.fillStyle = `hsl(${26 + r() * 6} ${42 + r() * 12}% ${34 + r() * 12}%)`;
      g.fillRect(0, i * h, 1024, h);
      for (let k = 0; k < 40; k++) {
        g.strokeStyle = `rgba(40,20,5,${0.05 + r() * 0.1})`;
        g.lineWidth = 0.6 + r() * 1.4;
        g.beginPath();
        const y = i * h + r() * h;
        g.moveTo(0, y);
        g.bezierCurveTo(300, y + (r() - 0.5) * 8, 700, y + (r() - 0.5) * 8, 1024, y + (r() - 0.5) * 6);
        g.stroke();
      }
      g.fillStyle = 'rgba(0,0,0,0.5)';
      g.fillRect(0, i * h, 1024, 2.5);
      const seam = r() * 1024;
      g.fillRect(seam, i * h, 2.5, h);
    }
  }, [1.4, 3]);

export const woodDark = () =>
  make('wooddark', 512, 512, (g, r) => {
    g.fillStyle = '#4b2f1c';
    g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 90; k++) {
      g.strokeStyle = `rgba(${r() > 0.5 ? '20,10,2' : '110,70,40'},${0.06 + r() * 0.1})`;
      g.lineWidth = 0.6 + r() * 1.6;
      g.beginPath();
      const y = r() * 512;
      g.moveTo(0, y);
      g.bezierCurveTo(150, y + (r() - 0.5) * 14, 350, y + (r() - 0.5) * 14, 512, y + (r() - 0.5) * 8);
      g.stroke();
    }
  });

export const woodWarm = () =>
  make('woodwarm', 512, 512, (g, r) => {
    g.fillStyle = '#9a6a3e';
    g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 80; k++) {
      g.strokeStyle = `rgba(${r() > 0.5 ? '60,30,8' : '200,150,90'},${0.06 + r() * 0.1})`;
      g.lineWidth = 0.6 + r() * 1.6;
      g.beginPath();
      const y = r() * 512;
      g.moveTo(0, y);
      g.bezierCurveTo(150, y + (r() - 0.5) * 12, 350, y + (r() - 0.5) * 12, 512, y + (r() - 0.5) * 8);
      g.stroke();
    }
  });

export const cloth = (hex: string) =>
  make(`cloth${hex}`, 256, 256, (g, r) => {
    g.fillStyle = hex;
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 3) {
      g.fillStyle = `rgba(0,0,0,${0.06 + r() * 0.05})`;
      g.fillRect(0, y, 256, 1);
    }
    for (let x = 0; x < 256; x += 3) {
      g.fillStyle = `rgba(255,255,255,${0.03 + r() * 0.04})`;
      g.fillRect(x, 0, 1, 256);
    }
  }, [2, 2]);

// Book spine / jar label strip, tinted per instance by colour.
export const spine = () =>
  make('spine', 64, 256, (g, r) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 64, 256);
    const grad = g.createLinearGradient(0, 0, 64, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0.28)');
    grad.addColorStop(0.2, 'rgba(255,255,255,0.12)');
    grad.addColorStop(0.8, 'rgba(0,0,0,0.05)');
    grad.addColorStop(1, 'rgba(0,0,0,0.3)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 256);
    g.fillStyle = 'rgba(214,170,80,0.9)';
    for (const y of [22, 30, 226, 234]) g.fillRect(6, y, 52, 2.5);
    g.fillStyle = 'rgba(245,235,205,0.85)';
    g.fillRect(12, 70 + r() * 30, 40, 50 + r() * 30);
    g.strokeStyle = 'rgba(80,50,20,0.5)';
    g.strokeRect(12, 80, 40, 60);
    speckle(g, r, 64, 256, 200, 0.08);
  });

export const chalkboard = (lines: string[], title: string) =>
  make(`chalk-${title}`, 512, 320, (g, r) => {
    g.fillStyle = '#22292a';
    g.fillRect(0, 0, 512, 320);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(255,255,255,${0.012 + r() * 0.02})`;
      g.fillRect(r() * 512, r() * 320, 60 + r() * 150, 20 + r() * 40);
    }
    g.fillStyle = 'rgba(245,240,225,0.92)';
    g.font = 'italic 44px Georgia, serif';
    g.textAlign = 'center';
    g.fillText(title, 256, 62);
    g.fillRect(150, 76, 212, 2);
    g.font = '24px Georgia, serif';
    g.textAlign = 'left';
    lines.forEach((l, i) => {
      g.fillText(l, 52, 124 + i * 40);
      g.fillRect(52, 132 + i * 40, 300 + r() * 60, 1);
    });
  }, undefined);

/** The big drinks board over the back-bar: two columns of items with prices. */
export const menuBoard = (title: string, items: [string, string][]) =>
  make(`menu-${title}`, 1024, 420, (g, r) => {
    g.fillStyle = '#1f2625';
    g.fillRect(0, 0, 1024, 420);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = `rgba(255,255,255,${0.01 + r() * 0.02})`;
      g.fillRect(r() * 1024, r() * 420, 80 + r() * 200, 20 + r() * 50);
    }
    g.fillStyle = 'rgba(245,240,225,0.95)';
    g.font = 'italic 58px Georgia, serif';
    g.textAlign = 'center';
    g.fillText(title, 512, 74);
    g.fillRect(380, 92, 264, 2);
    g.font = '30px Georgia, serif';
    const half = Math.ceil(items.length / 2);
    items.forEach(([name, price], i) => {
      const col = i < half ? 0 : 1;
      const row = i % half;
      const x0 = 70 + col * 490;
      const y = 152 + row * 52;
      g.textAlign = 'left';
      g.fillText(name, x0, y);
      g.textAlign = 'right';
      g.fillText(price, x0 + 400, y);
      g.fillStyle = 'rgba(245,240,225,0.35)';
      for (let d = x0 + g.measureText(name).width + 14; d < x0 + 340; d += 12) g.fillRect(d, y - 6, 3, 3);
      g.fillStyle = 'rgba(245,240,225,0.95)';
    });
  }, undefined);

/** Kraft-paper coffee bag with a stamped label. */
export const beanBag = (label: string) =>
  make(`bag-${label}`, 128, 160, (g, r) => {
    g.fillStyle = '#b58a5a';
    g.fillRect(0, 0, 128, 160);
    speckle(g, r, 128, 160, 500, 0.08);
    g.fillStyle = '#f1e6cf';
    g.fillRect(22, 56, 84, 58);
    g.strokeStyle = '#3b2415';
    g.lineWidth = 2;
    g.strokeRect(26, 60, 76, 50);
    g.fillStyle = '#3b2415';
    g.font = 'bold 15px Georgia, serif';
    g.textAlign = 'center';
    g.fillText(label, 64, 82);
    g.font = '11px Georgia, serif';
    g.fillText('COFFEE', 64, 100);
  }, undefined);

/** Framed prints for the walls: a cup illustration, or a simple map of the islands. */
export const print = (kind: 'cup' | 'map' | 'beans') =>
  make(`print-${kind}`, 256, 320, (g, r) => {
    g.fillStyle = kind === 'map' ? '#e9dfc6' : '#efe4cc';
    g.fillRect(0, 0, 256, 320);
    speckle(g, r, 256, 320, 700, 0.04);
    g.strokeStyle = '#5a3a22';
    g.fillStyle = '#5a3a22';
    g.lineWidth = 4;
    if (kind === 'cup') {
      g.beginPath();
      g.moveTo(70, 150);
      g.lineTo(186, 150);
      g.lineTo(172, 240);
      g.quadraticCurveTo(128, 262, 84, 240);
      g.closePath();
      g.stroke();
      g.beginPath();
      g.arc(196, 182, 20, -1.2, 1.2);
      g.stroke();
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(100 + i * 28, 130);
        g.bezierCurveTo(90 + i * 28, 110, 115 + i * 28, 95, 104 + i * 28, 70);
        g.stroke();
      }
      g.font = 'italic 22px Georgia, serif';
      g.textAlign = 'center';
      g.fillText('slow mornings', 128, 296);
    } else if (kind === 'map') {
      g.fillStyle = '#9db8a0';
      [[70, 90, 40, 70], [130, 140, 22, 95], [170, 120, 18, 40], [96, 220, 30, 28]].forEach(([x, y, rx, ry]) => {
        g.beginPath();
        g.ellipse(x, y, rx, ry, 0.5, 0, Math.PI * 2);
        g.fill();
      });
      g.fillStyle = '#7a2f24';
      g.beginPath();
      g.arc(134, 150, 6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#5a3a22';
      g.font = 'italic 22px Georgia, serif';
      g.textAlign = 'center';
      g.fillText('Cebu', 134, 296);
    } else {
      for (let i = 0; i < 14; i++) {
        const x = 50 + r() * 156;
        const y = 50 + r() * 190;
        g.fillStyle = `hsl(25 ${40 + r() * 20}% ${20 + r() * 12}%)`;
        g.beginPath();
        g.ellipse(x, y, 16, 11, r() * 3, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.35)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x - 10, y);
        g.lineTo(x + 10, y);
        g.stroke();
      }
      g.fillStyle = '#5a3a22';
      g.font = 'italic 22px Georgia, serif';
      g.textAlign = 'center';
      g.fillText('single origin', 128, 296);
    }
  }, undefined);

/** The cabinet's attract screen: a little maze, dots and a chomping hero. */
export function arcadeScreen() {
  // Portrait, like a maze-game cabinet's monitor: a little maze and INSERT COIN.
  const W = 230;
  const H = 260;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#05061a';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#2f4bff';
  g.lineWidth = 4;
  g.lineJoin = 'round';
  g.strokeRect(8, 8, W - 16, H - 16);
  for (const [x, y, w, h] of [
    [34, 36, 52, 22],
    [144, 36, 52, 22],
    [34, 196, 52, 22],
    [144, 196, 52, 22],
    [95, 104, 40, 40],
  ]) g.strokeRect(x, y, w, h);
  g.fillStyle = '#ffd8a8';
  for (let x = 24; x < W - 16; x += 16) {
    g.fillRect(x, 22, 3, 3);
    g.fillRect(x, H - 26, 3, 3);
  }
  for (let y = 40; y < H - 30; y += 16) g.fillRect(22, y, 3, 3);
  g.fillStyle = '#ffd84d';
  g.beginPath();
  g.moveTo(170, 124);
  g.arc(170, 124, 13, 0.25 * Math.PI, 1.75 * Math.PI);
  g.closePath();
  g.fill();
  g.fillStyle = '#ff5a5a';
  g.beginPath();
  g.arc(60, 124, 10, Math.PI, 0);
  g.lineTo(70, 136);
  g.lineTo(50, 136);
  g.closePath();
  g.fill();
  g.fillStyle = '#ffffff';
  g.font = 'bold 15px monospace';
  g.textAlign = 'center';
  g.fillText('INSERT COIN', W / 2, 178);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Small printed paper for things that arrive at the table (a card, a receipt, a napkin note). */
export function paperSlip(kind: 'card' | 'receipt' | 'napkin', title: string) {
  const tall = kind === 'receipt';
  const c = document.createElement('canvas');
  c.width = tall ? 128 : 192;
  c.height = tall ? 384 : 160;
  const g = c.getContext('2d')!;
  g.fillStyle = kind === 'napkin' ? '#fbf7ef' : kind === 'receipt' ? '#fdfbf5' : '#f3e6c8';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#2a1a0e';
  g.textAlign = 'center';
  if (tall) {
    g.font = '600 13px monospace';
    g.fillText('WINDOW SEAT', 64, 26);
    g.fillText(title.toUpperCase(), 64, 44);
    g.fillStyle = 'rgba(42,26,14,0.55)';
    for (let y = 70; y < 340; y += 16) {
      const w = 40 + ((y * 37) % 50);
      g.fillRect(12, y, w, 4);
      g.fillRect(100, y, 16, 4);
    }
  } else {
    if (kind === 'card') {
      g.strokeStyle = '#7a5638';
      g.lineWidth = 3;
      g.strokeRect(8, 8, c.width - 16, c.height - 16);
    }
    g.font = kind === 'napkin' ? 'italic 26px Georgia, serif' : '600 28px Georgia, serif';
    g.fillText(title, c.width / 2, c.height / 2 + 10);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
