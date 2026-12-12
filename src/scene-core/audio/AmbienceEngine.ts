// Procedural ambience on one lazily created AudioContext. Nothing is loaded:
// room tone is filtered brown noise, rain is band-passed white noise, wind is
// slowly swelling noise, the door chime is two decaying sine partials, thunder
// is a low-passed noise burst. Layers crossfade when the weather changes.
//
// The context is only created after unlock() (called from a user gesture) and
// is suspended while the tab is hidden or under prefers-reduced-motion.
//
// Weather (rain, wind, thunder) runs through an "outside" bus. Indoors it is
// heard through the glass: low-passed and quieter, so it sits under music.
// duck() lowers the whole ambience while something else is playing.
// setHum() adds a fluorescent-tube buzz (the video store); off unless asked for.
import type { Weather } from '../scene/scene-types';

type LayerName = 'room' | 'rain' | 'wind';

// Target gain per layer for each weather. Rain is kept low: at the door it is
// heard unfiltered while the room loads, and full-band noise tires the ear fast.
const MIX: Record<Weather, Record<LayerName, number>> = {
  clear: { room: 0.5, rain: 0, wind: 0 },
  cloudy: { room: 0.45, rain: 0, wind: 0.12 },
  rain: { room: 0.35, rain: 0.2, wind: 0.05 },
  storm: { room: 0.25, rain: 0.32, wind: 0.14 },
  fog: { room: 0.5, rain: 0, wind: 0.08 },
  snow: { room: 0.4, rain: 0, wind: 0.14 },
  meteors: { room: 0.3, rain: 0, wind: 0.05 },
};

const FADE_S = 1.2;

// Weather heard from inside: a low-pass at roughly what a window lets through,
// and a lower level (relative to the already quiet layers above).
const OUTSIDE = { open: { cutoff: 12000, level: 1 }, indoors: { cutoff: 1100, level: 0.6 } };

class AmbienceEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private outside: { gain: GainNode; lp: BiquadFilterNode } | null = null;
  private duckGain: GainNode | null = null;
  private indoors = false;
  private duckLevel = 1;
  private humLevel = 0;
  private hum: GainNode | null = null;
  private layers: Partial<Record<LayerName, GainNode>> = {};
  private unlocked = false;
  private enabled = true;
  private weather: Weather = 'clear';
  private thunderTimer: number | null = null;
  private hiddenListener = false;

  /** Call from a user gesture. Safe to call repeatedly. */
  unlock() {
    this.unlocked = true;
    this.apply();
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    this.apply();
  }

  setWeather(weather: Weather) {
    this.weather = weather;
    this.apply();
  }

  /** Inside (weather muffled through the glass) or out on the doorstep. */
  setIndoors(on: boolean) {
    this.indoors = on;
    this.applyOutside(1.5);
  }

  /** Lower the ambience under music (1 = full, e.g. 0.55 while a song plays). */
  duck(level: number) {
    this.duckLevel = level;
    if (!this.ctx || !this.duckGain) return;
    this.duckGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.6);
  }

  /** Fluorescent tubes overhead: a quiet mains buzz (0 = off). */
  setHum(level: number) {
    this.humLevel = level;
    if (!this.ctx || !this.hum) return;
    this.hum.gain.setTargetAtTime(level, this.ctx.currentTime, 0.5);
  }

  /** A tape going into the VCR: the clunk of the door, then the drum spinning up. */
  clunk() {
    if (!this.audible() || !this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    // Clunk: a short low knock with a click on top.
    const knock = ctx.createOscillator();
    const kg = ctx.createGain();
    knock.type = 'sine';
    knock.frequency.setValueAtTime(140, t);
    knock.frequency.exponentialRampToValueAtTime(55, t + 0.12);
    kg.gain.setValueAtTime(0.0001, t);
    kg.gain.exponentialRampToValueAtTime(0.35, t + 0.008);
    kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    knock.connect(kg).connect(this.master);
    knock.start(t);
    knock.stop(t + 0.25);
    const click = ctx.createBufferSource();
    click.buffer = this.noiseBuffer(ctx, false);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2500;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.12, t);
    cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    click.connect(hp).connect(cg).connect(this.master);
    click.start(t);
    click.stop(t + 0.06);
    // Whir: the head drum, a motor tone gliding up, under a little tape hiss.
    const motor = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const mg = ctx.createGain();
    motor.type = 'sawtooth';
    motor.frequency.setValueAtTime(60, t + 0.15);
    motor.frequency.exponentialRampToValueAtTime(180, t + 0.9);
    lp.type = 'lowpass';
    lp.frequency.value = 700;
    mg.gain.setValueAtTime(0.0001, t + 0.15);
    mg.gain.exponentialRampToValueAtTime(0.05, t + 0.4);
    mg.gain.setValueAtTime(0.05, t + 1.0);
    mg.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    motor.connect(lp).connect(mg).connect(this.master);
    motor.start(t + 0.15);
    motor.stop(t + 1.55);
  }

  /** CRT power: on is a thump and a rising whine with a crackle; off is a falling blip. */
  crt(on: boolean) {
    if (!this.audible() || !this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(on ? 75 : 110, t);
    thump.frequency.exponentialRampToValueAtTime(on ? 40 : 45, t + 0.3);
    tg.gain.setValueAtTime(0.0001, t);
    tg.gain.exponentialRampToValueAtTime(on ? 0.3 : 0.15, t + 0.01);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + (on ? 0.45 : 0.3));
    thump.connect(tg).connect(this.master);
    thump.start(t);
    thump.stop(t + 0.5);
    const whine = ctx.createOscillator();
    const wg = ctx.createGain();
    whine.type = 'sine';
    whine.frequency.setValueAtTime(on ? 6000 : 9000, t);
    whine.frequency.exponentialRampToValueAtTime(on ? 9000 : 2000, t + (on ? 0.6 : 0.35));
    wg.gain.setValueAtTime(0.0001, t);
    wg.gain.exponentialRampToValueAtTime(0.012, t + 0.05);
    wg.gain.exponentialRampToValueAtTime(0.0001, t + (on ? 0.9 : 0.4));
    whine.connect(wg).connect(this.master);
    whine.start(t);
    whine.stop(t + 1);
    if (!on) return;
    const crackle = ctx.createBufferSource();
    crackle.buffer = this.noiseBuffer(ctx, false);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 5000;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.06, t + 0.02);
    cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    crackle.connect(bp).connect(cg).connect(this.master);
    crackle.start(t + 0.02);
    crackle.stop(t + 0.4);
  }

  private applyOutside(seconds: number) {
    if (!this.ctx || !this.outside) return;
    const o = this.indoors ? OUTSIDE.indoors : OUTSIDE.open;
    const t = this.ctx.currentTime;
    this.outside.lp.frequency.setTargetAtTime(o.cutoff, t, seconds / 3);
    this.outside.gain.gain.setTargetAtTime(o.level, t, seconds / 3);
  }

  /** Door chime. Plays only while sound is audible. */
  chime() {
    if (!this.audible() || !this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(i === 0 ? 0.18 : 0.08, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      osc.connect(g).connect(this.master!);
      osc.start(t);
      osc.stop(t + 1.5);
    });
  }

  /** Steam wand: a soft band-passed noise swell. */
  hiss() {
    if (!this.audible() || !this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(ctx, false);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3800;
    bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.035, t + 0.25);
    g.gain.setValueAtTime(0.035, t + 1.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 2.5);
  }

  /** Cup set down on a saucer: two short, bright partials. */
  clink() {
    if (!this.audible() || !this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    [2350, 3720].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t + i * 0.012);
      g.gain.exponentialRampToValueAtTime(i === 0 ? 0.07 : 0.035, t + i * 0.012 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      osc.connect(g).connect(this.master!);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  private audible(): boolean {
    return (
      this.unlocked &&
      this.enabled &&
      typeof document !== 'undefined' &&
      !document.hidden &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  private apply() {
    if (typeof window === 'undefined') return;
    this.watchVisibility();
    if (this.audible()) {
      const ctx = this.ensureContext();
      if (!ctx || !this.master) return;
      void ctx.resume();
      const t = ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(1, t, FADE_S / 3);
      const mix = MIX[this.weather];
      (Object.keys(mix) as LayerName[]).forEach((name) => {
        this.layers[name]?.gain.setTargetAtTime(mix[name], t, FADE_S / 3);
      });
      this.scheduleThunder();
    } else if (this.ctx && this.master) {
      this.clearThunder();
      const ctx = this.ctx;
      const t = ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(0, t, 0.1);
      window.setTimeout(() => {
        if (!this.audible()) void ctx.suspend();
      }, 600);
    }
  }

  private watchVisibility() {
    if (this.hiddenListener) return;
    this.hiddenListener = true;
    document.addEventListener('visibilitychange', () => this.apply());
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    const ctx = new Ctor();
    const master = ctx.createGain();
    master.gain.value = 0;
    const duck = ctx.createGain();
    duck.gain.value = this.duckLevel;
    master.connect(duck).connect(ctx.destination);
    // Weather goes through the window first.
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.5;
    const og = ctx.createGain();
    const o = this.indoors ? OUTSIDE.indoors : OUTSIDE.open;
    lp.frequency.value = o.cutoff;
    og.gain.value = o.level;
    lp.connect(og).connect(master);
    this.ctx = ctx;
    this.master = master;
    this.duckGain = duck;
    this.outside = { gain: og, lp };
    this.buildLayers(ctx, master, lp);
    return ctx;
  }

  private noiseBuffer(ctx: AudioContext, brown: boolean): AudioBuffer {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (brown) {
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.5;
      } else {
        data[i] = white;
      }
    }
    return buf;
  }

  private loop(ctx: AudioContext, brown: boolean): AudioBufferSourceNode {
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(ctx, brown);
    src.loop = true;
    src.start();
    return src;
  }

  private buildLayers(ctx: AudioContext, master: GainNode, outside: AudioNode) {
    // Room tone: low, warm hum.
    const room = ctx.createGain();
    room.gain.value = 0;
    const roomLp = ctx.createBiquadFilter();
    roomLp.type = 'lowpass';
    roomLp.frequency.value = 320;
    this.loop(ctx, true).connect(roomLp).connect(room).connect(master);

    // Rain: hiss band.
    const rain = ctx.createGain();
    rain.gain.value = 0;
    const rainHp = ctx.createBiquadFilter();
    rainHp.type = 'highpass';
    rainHp.frequency.value = 900;
    const rainLp = ctx.createBiquadFilter();
    rainLp.type = 'lowpass';
    rainLp.frequency.value = 7000;
    this.loop(ctx, false).connect(rainHp).connect(rainLp).connect(rain).connect(outside);

    // Wind: band-passed brown noise, level swells slowly via an LFO.
    const wind = ctx.createGain();
    wind.gain.value = 0;
    const windBp = ctx.createBiquadFilter();
    windBp.type = 'bandpass';
    windBp.frequency.value = 450;
    windBp.Q.value = 0.6;
    const swell = ctx.createGain();
    swell.gain.value = 0.5;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.4;
    lfo.connect(lfoDepth).connect(swell.gain);
    lfo.start();
    this.loop(ctx, true).connect(windBp).connect(swell).connect(wind).connect(outside);

    this.layers = { room, rain, wind };

    // Fluorescent hum: 100 Hz mains buzz and a couple of harmonics, very quiet.
    const hum = ctx.createGain();
    hum.gain.value = this.humLevel;
    const humLp = ctx.createBiquadFilter();
    humLp.type = 'lowpass';
    humLp.frequency.value = 900;
    [100, 200, 300].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'sawtooth' : 'sine';
      osc.frequency.value = f;
      g.gain.value = [0.012, 0.006, 0.003][i];
      osc.connect(g).connect(humLp);
      osc.start();
    });
    humLp.connect(hum).connect(master);
    this.hum = hum;
  }

  private scheduleThunder() {
    this.clearThunder();
    if (this.weather !== 'storm') return;
    const next = () => {
      this.thunderTimer = window.setTimeout(() => {
        this.thunder();
        next();
      }, 8000 + Math.random() * 14000);
    };
    next();
  }

  private clearThunder() {
    if (this.thunderTimer !== null) {
      window.clearTimeout(this.thunderTimer);
      this.thunderTimer = null;
    }
  }

  private thunder() {
    if (!this.audible() || !this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(ctx, true);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 140;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.55, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
    src.connect(lp).connect(g).connect(this.outside?.lp ?? this.master);
    src.start(t);
    src.stop(t + 2.7);
  }
}

export const ambience = new AmbienceEngine();
