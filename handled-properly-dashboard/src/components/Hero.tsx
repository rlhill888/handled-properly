import type { CSSProperties } from "react";
import ArrowIcon from "@/components/icons/ArrowIcon";
import styles from "./Hero.module.css";

// The name, then the roles, which are set a little smaller (.headlineRole).
// Each line takes its own slice of one top-to-bottom color fade (see
// .headlineText in Hero.module.css), so the first line is the lightest on
// mobile (darkest on desktop) and the last is the muted grey.
const HEADLINE_LINES = ["ANTHONY SERRANO", "EVENT PRODUCER", "CREATIVE DIRECTOR", "EVENT PLANNER"];

// Entrance timing, in seconds after load, matched to SiteIntro's columns
// lifting off the screen: each line starts rising out of its slot as the
// columns clear the title.
const LINE_DELAY = 0.34;
const LINE_STAGGER = 0.07;

export default function Hero() {
  return (
    <section className={styles.hero}>
      <div className={styles.rail}>
        <span className={styles.railIndex}>
          01<span className={styles.railTotal}>/03</span>
        </span>
        <span className={styles.railLine} />
        <span className={styles.railDots}>
          <span className={styles.railDotActive} />
          <span className={styles.railDot} />
          <span className={styles.railDot} />
        </span>
      </div>

      <div className={styles.content}>
        {/* Video zone is just the headline -- it ends
            here, before .actions, not behind the whole hero. Mobile only
            (see .bgVideo's media query); on desktop this is a plain,
            unstyled wrapper. */}
        <div className={styles.videoZone}>
          {/* Placeholder footage -- real background video for the header
              once one exists. Muted + playsInline + loop are all required
              for autoplay to actually start on mobile Safari/Chrome. */}
          <video
            className={styles.bgVideo}
            src="/hero-mobile-placeholder.mov"
            poster="/hero-mobile-poster.jpg"
            autoPlay
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
          />
          <div className={styles.bgOverlay} aria-hidden="true" />

          <div className={styles.videoZoneText}>
            <h1
              className={styles.headline}
              style={{ "--headline-lines": HEADLINE_LINES.length } as CSSProperties}
            >
              {HEADLINE_LINES.map((line, i) => (
                <span
                  key={line}
                  className={`${styles.headlineLine} ${i > 0 ? styles.headlineRole : ""}`}
                  style={{ "--headline-line": i } as CSSProperties}
                >
                  <span
                    className={styles.headlineText}
                    style={{ animationDelay: `${(LINE_DELAY + i * LINE_STAGGER).toFixed(2)}s` }}
                  >
                    {line}
                  </span>
                </span>
              ))}
            </h1>
          </div>
        </div>

        <div className={`${styles.actions} ${styles.reveal}`} style={{ animationDelay: "0.7s" }}>
          <a href="/get-started" className={styles.primaryAction}>
            <span className={styles.primaryActionSheen} aria-hidden="true" />
            Start Planning
            <ArrowIcon direction="up-right" />
          </a>
          <a href="/events" className={styles.secondaryAction}>
            <span className={styles.playDot} aria-hidden="true">
              ▶
            </span>
            <span>View Our Events</span>
            <span className={styles.secondaryArrow}>
              <ArrowIcon direction="up-right" />
            </span>
          </a>
        </div>
      </div>

      <div className={`${styles.visual} ${styles.revealWipe}`} style={{ animationDelay: "0.5s" }}>
        <svg
          className={styles.visualArt}
          viewBox="0 0 800 600"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <rect width="800" height="600" fill="#0a0a0a" />
          <path
            className={`${styles.wave} ${styles.wave1}`}
            d="M -50 420 C 150 320, 300 520, 500 380 C 650 280, 750 360, 850 300"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="2"
            fill="none"
          />
          <path
            className={`${styles.wave} ${styles.wave2}`}
            d="M -50 470 C 150 380, 300 560, 500 430 C 650 340, 750 410, 850 350"
            stroke="rgba(255,255,255,0.3)"
            strokeWidth="2"
            fill="none"
          />
          <path
            className={`${styles.wave} ${styles.wave3}`}
            d="M -50 380 C 150 270, 300 470, 500 330 C 650 230, 750 310, 850 250"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="2"
            fill="none"
          />
          <g stroke="rgba(255,255,255,0.08)" strokeWidth="1">
            {Array.from({ length: 9 }).map((_, i) => (
              <line key={`v-${i}`} x1={i * 100} y1="0" x2={i * 100} y2="600" />
            ))}
            {Array.from({ length: 7 }).map((_, i) => (
              <line key={`h-${i}`} x1="0" y1={i * 100} x2="800" y2={i * 100} />
            ))}
          </g>
        </svg>

        <div className={styles.callout}>
          <span className={styles.calloutMark} aria-hidden="true" />
          <p>
            WE TURN VISION
            <br />
            INTO UNFORGETTABLE
            <br />
            EVENTS.
          </p>
        </div>
      </div>
    </section>
  );
}
