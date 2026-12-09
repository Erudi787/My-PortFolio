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
