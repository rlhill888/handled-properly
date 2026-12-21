import styles from "./LineArt.module.css";

// Faint white line art for a black section on mobile (Upcoming Events,
// Featured Events): the same drifting wave/grid language as Hero and the
// "Every detail" card. Drawn to the shape of those sections on a phone
// (about 400x580): one pair of waves through the heading at the top, one
// through the caption and button at the bottom, where the background
// shows; the event photo covers the middle. Hidden on desktop.
//
// Put it first in a section that is its own stacking context (position
// plus a z-index), so it sits over the section's background and under
// everything else.
export default function LineArt() {
  return (
    <svg
      className={styles.art}
      viewBox="0 0 400 580"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {/* Upright lines only: across this layout, horizontal ones landed on
          the photo's and the button's edges and read as borders. */}
      <g stroke="rgba(255,255,255,0.06)" strokeWidth="1">
        {Array.from({ length: 5 }).map((_, i) => (
          <line key={i} x1={i * 100} y1="0" x2={i * 100} y2="580" />
        ))}
      </g>
      <path
        className={`${styles.wave} ${styles.wave1}`}
        d="M -30 96 C 60 70, 140 112, 230 70 C 300 38, 360 58, 430 28"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="1.5"
        fill="none"
      />
      <path
        className={`${styles.wave} ${styles.wave2}`}
        d="M -30 112 C 60 86, 140 128, 230 86 C 300 54, 360 74, 430 44"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth="1.5"
        fill="none"
      />
      <path
        className={`${styles.wave} ${styles.wave1}`}
        d="M -30 470 C 70 440, 150 500, 250 462 C 320 436, 370 452, 430 430"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="1.5"
        fill="none"
      />
      <path
        className={`${styles.wave} ${styles.wave2}`}
        d="M -30 488 C 70 458, 150 518, 250 480 C 320 454, 370 470, 430 448"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth="1.5"
        fill="none"
      />
    </svg>
  );
}
