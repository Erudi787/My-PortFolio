'use client';

import { useEffect, useRef } from 'react';
import { useScene } from '../scene/useScene';
import { PARTICLE_CAP, particleMode, type ParticleMode } from './particle-mode';
import { BLOSSOM_COLORS, drawShape, LEAF_COLORS, LEAF_SHAPES } from './shapes';

interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  /** Blossom and leaves: which colour and leaf, a spin rate and a flip rate. */
  pick: number;
  spin: number;
  flip: number;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

function spawn(mode: ParticleMode, w: number, h: number, anywhere: boolean): P {
  const base = {
    x: rand(0, w),
    y: anywhere ? rand(0, h) : -20,
    phase: rand(0, Math.PI * 2),
    pick: Math.floor(rand(0, 60)),
    spin: rand(-0.04, 0.04),
    flip: rand(0.02, 0.06),
  };
  switch (mode) {
    case 'rain': return { ...base, vx: -1.5, vy: rand(12, 18), r: rand(8, 16) };
    case 'snow': return { ...base, vx: rand(-0.3, 0.3), vy: rand(0.6, 1.6), r: rand(1, 3) };
    case 'petals': return { ...base, vx: rand(0.3, 1), vy: rand(0.6, 1.3), r: rand(12, 18) };
    case 'leaves': return { ...base, vx: rand(-0.8, 0.8), vy: rand(0.8, 1.8), r: rand(16, 26) };
    case 'fireflies': return { ...base, y: rand(0, h), vx: rand(-0.3, 0.3), vy: rand(-0.3, 0.3), r: rand(1.5, 3) };
    default: return { ...base, vx: 0, vy: 0, r: 0 };
  }
}

// One canvas for every particle effect. Colours come from the active palette's
// CSS variables, the count is capped per mode, and the loop pauses when the tab
// is hidden or the canvas is off-screen. Reduced motion draws nothing.
export default function WeatherCanvas({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { state } = useScene();
  const mode = particleMode(state);
  const storm = state.weather === 'storm';

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // Wipe whatever the previous mode left behind (also covers 'none').
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (mode === 'none') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let onScreen = true;
    let flash = 0;
    let nextFlash = performance.now() + rand(6000, 16000);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Area-scaled count, never above the cap.
    const count = Math.min(PARTICLE_CAP[mode], Math.max(10, Math.round((w * h) / 9000)));
    const parts = Array.from({ length: count }, () => spawn(mode, w, h, true));
    const css = getComputedStyle(document.documentElement);
    const hsl = (name: string, a: number) => `hsl(${css.getPropertyValue(name).trim() || '0 0% 100%'} / ${a})`;
    // Rain and snow are light in every palette: against a dark-foreground day
    // palette they would otherwise draw as dark specks.
    const rainColor = 'rgba(225, 238, 255, 0.6)';
    const snowColor = 'rgba(255, 255, 255, 0.9)';
    const night = state.time === 'night';

    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      if (!onScreen || document.hidden) return;
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.phase += 0.03;
        p.x += p.vx + (mode === 'snow' || mode === 'petals' || mode === 'leaves' ? Math.sin(p.phase) * 0.4 : 0);
        p.y += p.vy;
        if (mode === 'fireflies') {
          p.vx += rand(-0.03, 0.03);
          p.vy += rand(-0.03, 0.03);
          p.vx = Math.max(-0.5, Math.min(0.5, p.vx));
          p.vy = Math.max(-0.5, Math.min(0.5, p.vy));
          if (p.x < 0) p.x = w; else if (p.x > w) p.x = 0;
          if (p.y < 0) p.y = h; else if (p.y > h) p.y = 0;
        } else if (p.y > h + 20 || p.x > w + 20 || p.x < -20) {
          Object.assign(p, spawn(mode, w, h, false));
        }
        if (mode === 'rain') {
          ctx.strokeStyle = rainColor;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 0.7, p.y - p.r);
          ctx.stroke();
        } else if (mode === 'fireflies') {
          ctx.fillStyle = hsl('--primary', 0.4 + 0.5 * Math.abs(Math.sin(p.phase)));
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (mode === 'snow') {
          ctx.fillStyle = snowColor;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // A blossom or a leaf, turning as it falls and flipping face to face.
          const blossom = mode === 'petals';
          const pal = blossom ? BLOSSOM_COLORS : LEAF_COLORS;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.phase * 0.6 + now * p.spin * 0.06);
          ctx.scale(Math.max(0.15, Math.abs(Math.cos(now * p.flip * 0.05 + p.pick))), 1);
          ctx.globalAlpha = night ? 0.7 : 0.92;
          drawShape(ctx, blossom ? 'blossom' : LEAF_SHAPES[p.pick % LEAF_SHAPES.length], p.r, pal[p.pick % pal.length], blossom ? '#c45a7c' : 'rgba(80,45,20,0.5)');
          ctx.restore();
        }
      }
      if (storm) {
        if (now > nextFlash) {
          flash = 1;
          nextFlash = now + rand(6000, 16000);
        }
        if (flash > 0.02) {
          ctx.fillStyle = `rgba(255,255,255,${flash * 0.35})`;
          ctx.fillRect(0, 0, w, h);
          flash *= 0.88;
        }
      }
    };
    raf = requestAnimationFrame(step);

    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
    });
    io.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [mode, storm, state.season, state.time]);

  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} data-particle-mode={mode} />;
}
