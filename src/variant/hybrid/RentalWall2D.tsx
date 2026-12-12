'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { ambience } from '@/scene-core/audio/AmbienceEngine';
import { catalog, CATEGORY_ORDER, shortTitle } from '@/scene-core/content/catalog';
import { vocab } from '@/variant/vocab';
import AisleUi from '../store3d/AisleUi';
import Crt from '../store3d/Crt';
import { aisleProjects, GENRE_COLOR, initialsOf } from '../store3d/store-content';
import type { AisleId, StopId } from '../store3d/store-data';
import './rentals.css';

const genreOf = (slug: string | null): AisleId | null => (slug ? (catalog.projects.find((p) => p.id === slug)?.category ?? null) : null);
const isGenre = (id: StopId): id is AisleId => (CATEGORY_ORDER as readonly string[]).includes(id);

// The hybrid's rental corner, drawn flat: through the arch off the cafe, a
// wall of face-out project tapes (a shelf per genre) and, at /projects/<slug>,
// the tape playing on the corner's TV. The tapes take clicks like the 3D
// shelf's; the panel is the same one the 3D corner uses.
export default function RentalWall2D({
  project,
  onProject,
  onTable,
}: {
  /** The tape on the TV, or none (standing at the wall). */
  project: string | null;
  /** Play a tape (its address), or back to the wall (null). */
  onProject: (slug: string | null) => void;
  /** Back through the arch to the table. */
  onTable: () => void;
}) {
  const [genre, setGenre] = useState<AisleId>(() => genreOf(project) ?? 'client');
  const [inspect, setInspect] = useState<string | null>(null);
  // The TV's picture: off as the tape comes out.
  const [on, setOn] = useState(true);
  const watched = useRef<string | null>(project);
  // Play: the tape flies from the shelf into the set before the TV comes on.
  const tvRef = useRef<HTMLDivElement>(null);
  const [flight, setFlight] = useState<{ slug: string; image: string | null; from: DOMRect; to: DOMRect } | null>(null);

  useEffect(() => {
    if (project) {
      // A tape is in: the CRT powers on.
      watched.current = project;
      setOn(true);
      setInspect(null);
      setGenre((g) => genreOf(project) ?? g);
      ambience.crt(true);
    } else if (watched.current) {
      // Back from the TV: the tape you watched is still in your hands.
      setInspect(watched.current);
      watched.current = null;
    }
  }, [project]);

  const pick = (slug: string) => {
    const g = genreOf(slug);
    if (g) setGenre(g);
    setInspect((s) => (s === slug ? null : slug));
  };
  const insert = (slug: string) => {
    setFlight(null);
    ambience.clunk();
    onProject(slug);
  };
  const play = (slug: string) => {
    const from = document.querySelector('.rent2d-tape[data-out="yes"]')?.getBoundingClientRect();
    const to = tvRef.current?.getBoundingClientRect();
    if (!from || !to || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      insert(slug);
      return;
    }
    setInspect(null);
    setFlight({ slug, image: catalog.projects.find((x) => x.id === slug)?.image ?? null, from, to });
  };
  const eject = useCallback(() => {
    ambience.crt(false);
    setOn(false);
  }, []);
  const gone = useCallback(() => onProject(null), [onProject]);

  return (
    <motion.div
      className="rent2d"
      data-rentals={project ? 'tv' : 'wall'}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
    >
      {/* The corner: plaster over sage boards, one warm tube, the tape wall */}
      <div className="rent2d-room" aria-hidden="true" data-soft={project || inspect ? 'yes' : undefined}>
        <div className="rent2d-tube" />
        <div className="rent2d-wall">
          {CATEGORY_ORDER.map((c) => (
            <div key={c} className="rent2d-shelf" style={{ '--genre': GENRE_COLOR[c] } as React.CSSProperties}>
              <div className="rent2d-row">
                {aisleProjects(c).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    tabIndex={-1}
                    className="rent2d-tape"
                    data-out={inspect === p.id || project === p.id ? 'yes' : undefined}
                    data-here={c === genre ? 'yes' : undefined}
                    onClick={() => !project && pick(p.id)}
                  >
                    {p.image ? (
                      <span className="rent2d-cover" style={{ backgroundImage: `url(${p.image})` }} />
                    ) : (
                      // No screenshot: the genre's halftone and the title's initials, as on the 3D tape.
                      <span className="rent2d-cover" data-blank="">
                        <b>{initialsOf(shortTitle(p.title))}</b>
                      </span>
                    )}
                    <span className="rent2d-title">{shortTitle(p.title)}</span>
                  </button>
                ))}
              </div>
              <span className="rent2d-sign">{vocab.categories[c]}</span>
            </div>
          ))}
        </div>
        {/* The sofa and the set at the corner's end */}
        <div className="rent2d-tv" ref={tvRef}>
          <span className="rent2d-screen" data-on={project ? 'yes' : 'no'} />
        </div>
      </div>

      {/* For search engines and screen readers: every tape, as a link */}
      <nav aria-label="All projects" className="sr-only">
        <ul>
          {catalog.projects.map((p) => (
            <li key={p.id}>
              <a href={`/projects/${encodeURIComponent(p.id)}`} tabIndex={-1}>
                {p.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {/* On the page itself: inside the room a fixed box would follow its transform and scroll it */}
      {flight &&
        createPortal(
          <motion.div
            aria-hidden="true"
            className="rent2d-flight"
            style={{ backgroundImage: flight.image ? `url(${flight.image})` : undefined, left: 0, top: 0, width: flight.from.width, height: flight.from.height }}
            initial={{ x: flight.from.left, y: flight.from.top, scale: 1, rotate: 0, opacity: 1 }}
            animate={{
              x: flight.to.left + flight.to.width / 2 - flight.from.width / 2,
              y: flight.to.top + flight.to.height * 0.75 - flight.from.height / 2,
              scale: 0.35,
              rotate: -90,
              opacity: [1, 1, 0],
            }}
            transition={{ duration: 0.7, ease: [0.4, 0, 0.2, 1], opacity: { duration: 0.7, times: [0, 0.8, 1] } }}
            onAnimationComplete={() => insert(flight.slug)}
          />,
          document.body,
        )}

      {project ? (
        <div className="rent2d-reader">
          <h1 className="sr-only">
            {catalog.projects.find((p) => p.id === project)?.title ?? vocab.sections.projects} · {catalog.about.name}
          </h1>
          <Crt
            section="projects"
            project={project}
            only="projects"
            on={on}
            onProject={(slug) => (slug ? onProject(slug) : eject())}
            onChange={() => {}}
            onEject={eject}
            onGone={gone}
            onGo={(to) => {
              if (isGenre(to)) setGenre(to);
              eject();
            }}
          />
        </div>
      ) : (
        <div className="rent2d-panel">
          <h1 className="sr-only">
            {vocab.sections.projects} · {catalog.about.name}
          </h1>
          <AisleUi aisle={genre} onAisle={setGenre} inspect={inspect} onInspect={setInspect} onPlay={play} onCouch={onTable} backLabel="Back to the table" />
        </div>
      )}
    </motion.div>
  );
}
