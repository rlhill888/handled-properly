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
// a bold statement (grey around a black "turning bold ideas"), then two
// short lines that step down in size and darkness, and a Start Planning
// button. Photo on top on mobile, on the left on desktop. White,
// starting the light/dark alternation down the mobile page (black Featured
// Events, white "Every detail" card, black Trusted By).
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
            <h2 id="about-intro-heading" className={styles.headline}>
              <span className={styles.headlineMuted}>7+ years</span> turning bold ideas{" "}
              <span className={styles.headlineMuted}>into unforgettable events.</span>
            </h2>
            <div className={styles.lines}>
              <p className={styles.lineMedium}>From concept to completion.</p>
              <p className={styles.lineSmall}>
                New York Fashion Week · Swim Week · Weddings · Pop-ups · Private dinners
              </p>
            </div>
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
