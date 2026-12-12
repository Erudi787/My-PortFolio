'use client';

import './rentals.css';

/** The hybrid's arch in the cafe wall: a glimpse of the tape wall, a board and bulbs over it. Click to go through. */
export default function RentalArch2D({ onEnter }: { onEnter: () => void }) {
  return (
    <>
      <span className="rent-arch-sign">Rentals</span>
      <span className="rent-arch-bulbs" />
      <button type="button" tabIndex={-1} className="rent-arch" onClick={onEnter} />
    </>
  );
}
