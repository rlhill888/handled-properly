import type { CSSProperties } from "react";
import Image from "next/image";
import styles from "./AboutIntro.module.css";

// The photo: put the file in public/ (e.g. public/about/anthony.jpg) and set
// PHOTO_SRC to its path ("/about/anthony.jpg"). Until then a placeholder
// box shows the size to export it at. 4:3 landscape works on both layouts
// without cropping (a portrait shape would fill most of a phone screen);
// 1600 x 1200 stays sharp on high-density screens at the largest size it's
// shown (about 560px wide on desktop).
const PHOTO_SRC: string | null = null;
const PHOTO_ALT = "Anthony Serrano at work";
const PHOTO_SIZE = { width: 1600, height: 1200 };

// Short "about" section directly under Hero on the landing page: a photo,
// Anthony's name and roles as the big title, a small one-sentence summary
// of his background, and a Start Planning button. Photo on top on mobile, on the
// left on desktop. White, starting the light/dark alternation down the
// mobile page (black Featured Events, white "Every detail" card, black
// Trusted By).
export default function AboutIntro() {
  return (
    <section className={styles.section} aria-labelledby="about-intro-heading">
      <div className={styles.inner}>
        <div className={styles.layout}>
          <div
            className={styles.photo}
            style={{ aspectRatio: `${PHOTO_SIZE.width} / ${PHOTO_SIZE.height}` } as CSSProperties}
          >
            {PHOTO_SRC ? (
              <Image
                src={PHOTO_SRC}
                alt={PHOTO_ALT}
                fill
                sizes="(min-width: 900px) 45vw, 100vw"
                className={styles.photoImage}
              />
            ) : (
              <div className={styles.photoPlaceholder} aria-hidden="true">
                <svg
                  className={styles.photoPlaceholderIcon}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="5" width="18" height="14" rx="1.5" />
                  <circle cx="9" cy="10" r="1.75" />
                  <path d="M21 16l-5-5-9 8" />
                </svg>
                <span>Photo</span>
                <span className={styles.photoPlaceholderSize}>
                  {PHOTO_SIZE.width} × {PHOTO_SIZE.height} px · 4:3
                </span>
              </div>
            )}
          </div>

          <div className={styles.copy}>
            {/* The section's title: the name, then the three roles a little
                smaller, stepping from black to grey down the stack. The
                spaces between the role spans keep them separate words for
                screen readers; on screen each is its own line. */}
            <div className={styles.byline}>
              <h2 id="about-intro-heading" className={styles.name}>
                Anthony Serrano
              </h2>
              <p className={styles.roles}>
                <span className={styles.role}>Event Producer</span>{" "}
                <span className={styles.role}>Creative Director</span>{" "}
                <span className={styles.role}>Event Planner</span>
              </p>
            </div>
            {/* A one-sentence summary of Anthony's bio. The no-break space
                keeps "New York" together, never split as "New / York". */}
            <p className={styles.experience}>
              <span className={styles.experienceYears}>7+ years</span> producing everything from
              New{"\u00a0"}York Fashion Week to private dinners, for brands like Verizon, Nike and
              Maxim.
            </p>
            <a href="/get-started" className={styles.cta}>
              <span className={styles.ctaSheen} aria-hidden="true" />
              Start planning with me today
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
