'use client';

import { useEffect, useRef, useState } from 'react';
import { EyeOff, Music2, Pause, Play, Shuffle } from 'lucide-react';
import playlist from './playlist.json';

// The jukebox's music, shared by the 3D room and the 2D cafe. It plays the
// YouTube playlist in a random order (see scripts/sync-playlist.mjs for the
// list), starting as soon as the cafe is up (in 3D, on the doorstep).
//
// YouTube's rules for embedded players shape the rest: the player stays on
// screen while it plays (at least 200 x 200 px, nothing drawn over it), and it
// only starts by itself once it is in view. So walking away from the jukebox
// docks the player in a corner instead of hiding it, and "Hide" pauses it.
// https://developers.google.com/youtube/terms/required-minimum-functionality

type Track = { id: string; title: string; artist: string };
// The saved list plays first; the live one (/api/playlist, refreshed daily
// from YouTube) replaces it for every later pick once it arrives.
let TRACKS: Track[] = playlist.tracks;
let liveRequested = false;
function loadLiveTracks() {
  if (liveRequested) return;
  liveRequested = true;
  fetch('/api/playlist')
    .then((r) => (r.ok ? r.json() : null))
    .then((data: { tracks?: Track[] } | null) => {
      if (data?.tracks?.length) TRACKS = data.tracks;
    })
    .catch(() => {
      // keep the saved list
    });
}

// The few parts of the YouTube IFrame Player API used here.
interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  loadVideoById: (id: string) => void;
  setVolume: (volume: number) => void;
  destroy: () => void;
}
interface YTEvent {
  data: number;
}
interface YTApi {
  Player: new (
    el: HTMLElement,
    opts: {
      host?: string;
      width: string;
      height: string;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events: { onReady: () => void; onStateChange: (e: YTEvent) => void; onError: (e: YTEvent) => void };
    },
  ) => YTPlayer;
}
const PLAYING = 1;
const ENDED = 0;

// YouTube's player script, loaded once when you come in.
let apiPromise: Promise<YTApi> | null = null;
function loadApi(): Promise<YTApi> {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve) => {
    const w = window as unknown as { YT?: YTApi & { loaded?: number }; onYouTubeIframeAPIReady?: () => void };
    if (w.YT?.loaded) return resolve(w.YT);
    w.onYouTubeIframeAPIReady = () => resolve(w.YT!);
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    document.body.appendChild(s);
  });
  return apiPromise;
}

/** A random track: not one of the last few played, nor one that would not play. */
function pick(recent: string[], bad: Set<string>): Track | null {
  const ok = TRACKS.filter((t) => !bad.has(t.id));
  if (!ok.length) return null;
  const fresh = ok.filter((t) => !recent.includes(t.id));
  const from = fresh.length ? fresh : ok;
  return from[Math.floor(Math.random() * from.length)];
}

export function JukeboxPlayer({
  open,
  autoStart,
  indoors,
  soundOn,
  onLeave,
  onPlaying,
  onDock,
  hideBar = false,
  dock = 'bottom',
  name = 'Jukebox',
  ducked = false,
}: {
  /** You are standing at the jukebox: the full player is shown. */
  open: boolean;
  /** From the doorstep on: the player sits in its corner and a song starts (on the first tap or key, if the browser needs one). */
  autoStart: boolean;
  /** Inside the cafe. Out on the doorstep the music is quieter, as if through the door. */
  indoors: boolean;
  soundOn: boolean;
  onLeave: () => void;
  /**
   * Where the now-playing bar sits: along the bottom (the cafe, whose menus
   * and pages keep clear of it via --juke-bar), or under the header (the video
   * store, whose menus run along the bottom). The button that brings a
   * put-away player back follows it.
   */
  dock?: 'bottom' | 'top';
  /** What the music comes from, for headings and button labels ("Turntable" in the video store). */
  name?: string;
  onPlaying: (playing: boolean) => void;
  /** The slim now-playing bar is up (true) or gone: the scene keeps its panels clear of it. */
  onDock?: (docked: boolean) => void;
  /** Keep playing but take the now-playing bar off the screen (the arcade needs the bottom for its controls). */
  hideBar?: boolean;
  /** Something else is playing (a tape on the TV): the music drops under it. */
  ducked?: boolean;
}) {
  useEffect(loadLiveTracks, []);
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const recent = useRef<string[]>([]);
  const bad = useRef(new Set<string>());
  const [track, setTrack] = useState<Track | null>(() => pick([], bad.current));
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  // The docked bar is put away. Small screens start with it put away (music
  // on a phone should be asked for); a tap on "Jukebox" brings it back.
  const [tucked, setTucked] = useState(() => window.matchMedia('(max-width: 639px)').matches);
  const shown = open || (autoStart && !tucked);
  const docked = !open && shown;
  const barUp = docked && !hideBar;
  const onDockRef = useRef(onDock);
  onDockRef.current = onDock;
  useEffect(() => {
    onDockRef.current?.(barUp);
  }, [barUp]);
  useEffect(() => () => onDockRef.current?.(false), []);

  const onPlayingRef = useRef(onPlaying);
  onPlayingRef.current = onPlaying;
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;
  const shownRef = useRef(shown);
  shownRef.current = shown;
  const playingRef = useRef(false);

  // A change of track is in flight: further clicks wait until the new one
  // plays (or a few seconds pass).
  const [switching, setSwitching] = useState(false);
  const switchingRef = useRef(false);
  const switchTimer = useRef(0);
  const settle = () => {
    switchingRef.current = false;
    setSwitching(false);
    window.clearTimeout(switchTimer.current);
  };
  const started = useRef(false);
  const startTimer = useRef(0);

  const play = (t: Track | null, force = false) => {
    if (!t || !player.current || (switchingRef.current && !force)) return;
    switchingRef.current = true;
    setSwitching(true);
    window.clearTimeout(switchTimer.current);
    switchTimer.current = window.setTimeout(settle, 8000);
    recent.current = [t.id, ...recent.current].slice(0, Math.min(6, TRACKS.length - 1));
    setTrack(t);
    player.current.loadVideoById(t.id);
  };
  const playRef = useRef(play);
  playRef.current = play;

  /** First song of the visit. If the browser refuses to play without a tap, try again on the next one. */
  const start = () => {
    const p = player.current;
    if (started.current || !p || !soundRef.current || !shownRef.current) return;
    started.current = true;
    p.playVideo();
    window.clearTimeout(startTimer.current);
    startTimer.current = window.setTimeout(() => {
      if (!playingRef.current) started.current = false;
    }, 3000);
  };
  const startRef = useRef(start);
  startRef.current = start;

  const setIsPlaying = (on: boolean) => {
    if (playingRef.current === on) return;
    playingRef.current = on;
    setPlaying(on);
    onPlayingRef.current(on);
  };

  // Build the player once; it stays alive (and playing) while you walk around.
  useEffect(() => {
    const el = document.createElement('div');
    host.current?.appendChild(el);
    let dead = false;
    const first = track;
    if (!first) return;
    recent.current = [first.id];
    void loadApi().then((YT) => {
      if (dead) return;
      player.current = new YT.Player(el, {
        // The privacy-enhanced host: no YouTube cookies until a video plays.
        host: 'https://www.youtube-nocookie.com',
        width: '100%',
        height: '100%',
        videoId: first.id,
        playerVars: { playsinline: 1, rel: 0, iv_load_policy: 3, origin: window.location.origin },
        events: {
          onReady: () => {
            if (!dead) setReady(true);
          },
          onStateChange: ({ data }) => {
            if (data === PLAYING) {
              started.current = true;
              if (switchingRef.current) settle();
              setIsPlaying(true);
            } else if (data === ENDED) {
              setIsPlaying(false);
              playRef.current(pick(recent.current, bad.current));
            } else if (data !== 3) {
              // Paused, cued or unstarted (3 is buffering: no change).
              setIsPlaying(false);
            }
          },
          // Removed, private, or not allowed in other sites: skip it for this visit.
          onError: () => {
            const id = recent.current[0];
            if (id) bad.current.add(id);
            setIsPlaying(false);
            playRef.current(pick(recent.current, bad.current), true);
          },
        },
      });
    });
    return () => {
      dead = true;
      window.clearTimeout(switchTimer.current);
      window.clearTimeout(startTimer.current);
      player.current?.destroy();
      player.current = null;
      onPlayingRef.current(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- build the player once
  }, []);

  // Sound off for the site, or the player put away: the music stops too.
  useEffect(() => {
    if (!soundOn || !shown) player.current?.pauseVideo();
  }, [soundOn, shown]);

  // On the doorstep: a song goes on. Browsers only allow sound after the visitor has
  // tapped or pressed a key on the page; if they have (the way in from the
  // home page is a click), it starts now, otherwise on the first one.
  useEffect(() => {
    if (!autoStart || !ready || !soundOn || !shown) return;
    const active = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive;
    if (active) startRef.current();
    const onGesture = () => startRef.current();
    window.addEventListener('pointerdown', onGesture);
    window.addEventListener('keydown', onGesture);
    return () => {
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
    };
  }, [autoStart, ready, soundOn, shown]);

  // Esc steps away.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onLeave();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onLeave]);

  // Muffled on the doorstep, up to full as you step in (eased over a second
  // or so, like the door swinging open).
  const volume = useRef(-1);
  useEffect(() => {
    const p = player.current;
    if (!ready || !p) return;
    const target = (indoors ? 100 : 35) * (ducked ? 0.25 : 1);
    if (volume.current < 0) {
      volume.current = target;
      p.setVolume(target);
      return;
    }
    const id = window.setInterval(() => {
      const v = volume.current;
      const next = Math.abs(target - v) <= 5 ? target : v + Math.sign(target - v) * 5;
      volume.current = next;
      player.current?.setVolume(next);
      if (next === target) window.clearInterval(id);
    }, 70);
    return () => window.clearInterval(id);
  }, [indoors, ready, ducked]);

  // At the jukebox you are choosing to play, so it shows even if it was put away.
  useEffect(() => {
    if (open) setTucked(false);
  }, [open]);

  const toggle = () => (playing ? player.current?.pauseVideo() : player.current?.playVideo());
  const another = () => play(pick(recent.current, bad.current));

  const btn =
    'inline-flex items-center gap-1.5 rounded-full border border-amber-100/40 px-3 py-1.5 text-sm text-amber-50 transition-colors hover:bg-amber-50/10 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-50';
  const iconBtn =
    'shrink-0 rounded-full p-1.5 text-amber-50 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-50';
  const watch = track ? `https://www.youtube.com/watch?v=${track.id}&list=${playlist.playlist}` : undefined;

  return (
    <>
      {/* One player, always in the same element so it keeps playing: the full
          jukebox (with the video) when you stand at it, a slim now-playing bar
          along the bottom when you walk away. */}
      <section
        aria-label={name}
        aria-hidden={!shown || (docked && hideBar)}
        inert={!shown || (docked && hideBar)}
        className={
          open
            ? 'absolute bottom-3 left-1/2 w-[min(26rem,calc(100vw-1.5rem))] -translate-x-1/2 rounded-2xl border border-amber-100/25 bg-[rgba(30,14,8,0.88)] p-4 text-amber-50 shadow-2xl backdrop-blur-lg sm:bottom-6 md:left-auto md:right-6 md:translate-x-0'
            : `absolute overflow-hidden rounded-full border border-amber-100/25 bg-[rgba(30,14,8,0.9)] text-amber-50 shadow-2xl backdrop-blur-lg ${
                dock === 'top'
                  ? // Under the header, clear of the menus along the bottom.
                    'inset-x-3 top-16 sm:inset-x-auto sm:left-5 sm:top-20 sm:w-80'
                  : // The menu, the pages and the menu button sit above it (see --juke-bar).
                    'inset-x-3 bottom-3 sm:inset-x-auto sm:bottom-5 sm:left-5 sm:w-80'
              }`
        }
        style={{ visibility: shown && !(docked && hideBar) ? 'visible' : 'hidden' }}
      >
        {open && (
          <>
            <p className="font-serif text-xs uppercase tracking-[0.3em] text-amber-100/70">{name}</p>
            <p className="mt-1 truncate font-serif text-xl" aria-live="polite">{track?.title}</p>
            <p className="truncate text-sm text-amber-50/70">{track?.artist}</p>
            <div className="mb-3 mt-3 flex flex-wrap items-center gap-2">
              <button type="button" className={btn} disabled={!ready} onClick={toggle}>
                {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
                {playing ? 'Pause' : 'Play'}
              </button>
              <button type="button" className={btn} disabled={!ready || switching} onClick={another}>
                <Shuffle size={14} aria-hidden="true" />
                Another song
              </button>
              <button type="button" onClick={onLeave} className="ml-auto rounded-full px-2 font-serif text-sm italic text-amber-50 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-white">
                Step away
              </button>
            </div>
          </>
        )}
        {/* YouTube's player: shown full at the jukebox. Away from it the same
            element stays mounted (so the song plays on) but shrinks out of sight. */}
        <div
          ref={host}
          aria-hidden={!open}
          className={open ? 'aspect-video min-h-[200px] w-full overflow-hidden rounded-xl bg-black' : 'pointer-events-none absolute left-0 top-0 h-px w-px overflow-hidden opacity-0'}
        />
        {open ? (
          <p className="mt-2 text-[11px] text-amber-50/50">
            Plays from YouTube. Songs belong to their artists;{' '}
            <a href={watch} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-amber-50/80">
              open this one on YouTube
            </a>
            .
          </p>
        ) : (
          <div className="flex h-11 items-center gap-1 pl-3.5 pr-1.5">
            <Music2 size={14} aria-hidden="true" className={`mr-1.5 shrink-0 text-amber-200 ${playing ? 'animate-pulse' : ''}`} />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-xs">{track?.title}</p>
              <p className="truncate text-[11px] text-amber-50/60">{track?.artist}</p>
            </div>
            <button type="button" aria-label={playing ? `Pause the ${name.toLowerCase()}` : `Play the ${name.toLowerCase()}`} disabled={!ready} onClick={toggle} className={iconBtn}>
              {playing ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
            </button>
            <button type="button" aria-label="Another song" disabled={!ready || switching} onClick={another} className={iconBtn}>
              <Shuffle size={13} aria-hidden="true" />
            </button>
            <button type="button" aria-label={`Hide the ${name.toLowerCase()} (stops the music)`} onClick={() => setTucked(true)} className={iconBtn}>
              <EyeOff size={13} aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {/* Put away: a small button to bring it back (and the music with it) */}
      {autoStart && !open && tucked && (
        <button
          type="button"
          onClick={() => {
            setTucked(false);
            if (soundOn) {
              started.current = true;
              player.current?.playVideo();
            }
          }}
          className={`absolute inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-1.5 text-xs text-white/85 backdrop-blur hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-white ${dock === 'top' ? 'left-3 top-16 sm:left-5' : 'bottom-3 left-3 sm:bottom-5 sm:left-5'}`}
        >
          <Music2 size={13} aria-hidden="true" className="text-amber-200" />
          {name}
        </button>
      )}
      {docked && <span className="sr-only" aria-live="polite">{playing && track ? `Now playing ${track.title} by ${track.artist}` : ''}</span>}
    </>
  );
}
