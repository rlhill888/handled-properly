import type { CSSProperties } from "react";
import styles from "./Sparkles.module.css";

// x and y place each sparkle's centre, in % of the section; size is in px
// on phones (half as big again on desktop, see the CSS); peak is how
// bright it gets at the top of its twinkle; delay and duration (seconds)
// keep them out of step, so they never flash together.
//
// Kept to the edges, where a black section's black actually shows: a band
// along the top, the side margins and a band along the bottom, clear of
// the middle, where the photos and text usually are. (They were first
// placed for Upcoming Events on a phone, where the event photo fills the
// middle.) Any that land behind a photo or card are simply hidden by it.
const SPARKLES = [
  { x: 78, y: 4, size: 9, peak: 0.55, delay: 0, duration: 5.2 },
  { x: 91, y: 9, size: 5, peak: 0.45, delay: 1.7, duration: 4.4 },
  { x: 64, y: 2.5, size: 4, peak: 0.4, delay: 3.1, duration: 6.1 },
  { x: 4, y: 3, size: 6, peak: 0.4, delay: 2.4, duration: 5.6 },
  { x: 97, y: 2, size: 3, peak: 0.5, delay: 0.9, duration: 3.9 },
  { x: 4, y: 74, size: 7, peak: 0.45, delay: 1.2, duration: 5.8 },
  { x: 96, y: 79, size: 5, peak: 0.45, delay: 3.6, duration: 4.8 },
  { x: 94, y: 71, size: 3, peak: 0.5, delay: 0.4, duration: 4.1 },
  { x: 12, y: 97, size: 5, peak: 0.4, delay: 2.9, duration: 5.4 },
  { x: 58, y: 98, size: 8, peak: 0.5, delay: 0.6, duration: 6.4 },
  { x: 86, y: 96, size: 4, peak: 0.45, delay: 4.2, duration: 4.6 },
  { x: 36, y: 97.5, size: 3, peak: 0.4, delay: 1.9, duration: 3.7 },
];

// The backdrop every black section of the site shares (Upcoming Events,
// Featured Events and Trusted By on phones, the Footer): a soft glow of
// light from two corners, a fine grain over the whole of it and a scatter
// of small four-point sparkles that slowly twinkle, each in its own time.
// Where motion is reduced they stay still and faint.
//
// Put it first in a black section that is its own stacking context
// (position plus a z-index), so it sits over the section's background and
// under everything else. mobileOnly hides it from 900px, for a section
// that is black on phones only.
export default function Sparkles({ mobileOnly = false }: { mobileOnly?: boolean }) {
  return (
    <div className={`${styles.layer} ${mobileOnly ? styles.mobileOnly : ""}`} aria-hidden="true">
      {SPARKLES.map((s) => (
        <span
          key={`${s.x}-${s.y}`}
          className={styles.sparkle}
          style={
            {
              left: `${s.x}%`,
              top: `${s.y}%`,
              "--size": `${s.size}px`,
              "--peak": s.peak,
              animationDelay: `${s.delay}s`,
              animationDuration: `${s.duration}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
