/* eslint-disable react-hooks/refs --
   These sections are `inline: true` Puck components, so each one attaches
   puck.dragRef (Puck's callback ref) to its own outer element. The rule
   reads that as "a ref accessed during render"; nothing reads .current. */
import type { PuckContext } from "@puckeditor/core";
import ArrowIcon from "@/components/icons/ArrowIcon";
import { Reveal, WaveTexture, imageSrc, paragraphs } from "./shared";
import styles from "./about.module.css";

// The eight sections of today's hand-coded /about page
// (src/app/about/page.tsx), split into one component each so Puck can
// place them. The markup and class names are the same as the real page.
// What changes:
//   * each section takes its text and image as props, not from the
//     site_about_page row;
//   * each one renders its own `.frame` (see about.module.css) and
//     attaches puck.dragRef, because they're `inline: true` in the config;
//   * kickers ("OUR STORY", ...) become editable props, so the same
//     section can be reused on other pages;
//   * Our Story, Who We Are and Our Vision share one markup, so they
//     collapse into one `SplitSection` with theme/imageSide/effect options.

type WithPuck<P> = P & { puck: PuckContext };

// ---------------------------------------------------------------- Hero
export type HeroProps = {
  eyebrow: string;
  headline: string; // one line per line break; last line muted (unchanged convention)
  intro: string;
  tagline: string;
  image: string | null;
};

export function HeroSection({ eyebrow, headline, intro, tagline, image, puck }: WithPuck<HeroProps>) {
  const lines = (headline ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  return (
    <div className={styles.frame} ref={puck.dragRef}>
      <section className={styles.hero}>
        <div className={styles.heroText}>
          <p className={`${styles.eyebrow} ${styles.reveal}`} style={{ animationDelay: "0.02s" }}>
            <span className={styles.eyebrowLine} />
            {eyebrow}
          </p>
          <h1 className={styles.headline}>
            {lines.map((line, i) => (
              <span
                key={i}
                className={`${styles.headlineLine} ${i === lines.length - 1 ? styles.headlineMuted : ""} ${styles.reveal}`}
                style={{ animationDelay: `${0.14 + i * 0.1}s` }}
              >
                {line}
              </span>
            ))}
          </h1>
          {intro && (
            <p className={`${styles.heroIntro} ${styles.reveal}`} style={{ animationDelay: "0.5s" }}>
              {intro}
            </p>
          )}
          {tagline && (
            <p className={`${styles.heroTagline} ${styles.reveal}`} style={{ animationDelay: "0.62s" }}>
              <span className={styles.heroTaglineBar} aria-hidden="true" />
              {tagline}
            </p>
          )}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc(image) ?? "/about/hero.png"}
          alt=""
          className={`${styles.heroImage} ${styles.reveal}`}
          style={{ animationDelay: "0.74s" }}
        />
      </section>
    </div>
  );
}

// ------------------------------------- Split (Our Story / Who We Are / Our Vision)
export type SplitProps = {
  kicker: string;
  body: string;
  image: string | null;
  theme: "dark" | "light";
  imageSide: "left" | "right";
  effect: "none" | "shine";
  fallback: "none" | "story" | "placeholder";
};

export function SplitSection({ kicker, body, image, theme, imageSide, effect, fallback, puck }: WithPuck<SplitProps>) {
  const src = imageSrc(image) ?? (fallback === "story" ? "/about/story.png" : null);
  const dark = theme === "dark";

  const media =
    effect === "shine" ? (
      <div className={styles.visionImageWrap}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className={styles.visionImage} />
        ) : (
          <div className={styles.missionPlaceholder} aria-hidden="true" />
        )}
        <span className={styles.visionShine} aria-hidden="true" />
      </div>
    ) : src ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" className={styles.storyImage} />
    ) : fallback === "placeholder" ? (
      <div className={styles.visionImageWrap}>
        <div className={styles.missionPlaceholder} aria-hidden="true" />
      </div>
    ) : null;

  const text = (
    <div className={styles.storyText}>
      <p className={styles.kicker}>{kicker}</p>
      {paragraphs(body).map((p, i) => (
        <p key={i} className={styles.storyParagraph}>
          {p}
        </p>
      ))}
    </div>
  );

  return (
    <div className={styles.frame} ref={puck.dragRef}>
      {/* .story and .vision have identical dark styles today, so "dark" uses .story. */}
      <Reveal editing={puck.isEditing} className={dark ? styles.story : styles.who}>
        {dark && <WaveTexture />}
        <div className={styles.sectionRow}>
          {imageSide === "left" ? (
            <>
              {media}
              {text}
            </>
          ) : (
            <>
              {text}
              {media}
            </>
          )}
        </div>
      </Reveal>
    </div>
  );
}

// ---------------------------------------------------- What We Do (feature band)
export type BandProps = { kicker: string; body: string; image: string | null };

export function FeatureBandSection({ kicker, body, image, puck }: WithPuck<BandProps>) {
  const src = imageSrc(image);
  return (
    <div className={styles.frame} ref={puck.dragRef}>
      <Reveal editing={puck.isEditing} className={styles.what}>
        <WaveTexture />
        <div className={styles.whatContent}>
          {src && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="" className={styles.whatImage} />
          )}
          <div className={styles.whatText}>
            <p className={styles.kickerLight}>{kicker}</p>
            {paragraphs(body).map((p, i) => (
              <p key={i} className={styles.whatParagraph}>
                {p}
              </p>
            ))}
          </div>
        </div>
      </Reveal>
    </div>
  );
}

// ---------------------------------------------------- Our Mission (statement card)
export type StatementProps = { kicker: string; body: string; image: string | null };

export function StatementCardSection({ kicker, body, image, puck }: WithPuck<StatementProps>) {
  const src = imageSrc(image);
  return (
    <div className={styles.frame} ref={puck.dragRef}>
      <Reveal editing={puck.isEditing} className={styles.mission}>
        <div className={styles.missionCard}>
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="" className={styles.missionImage} />
          ) : (
            <div className={styles.missionPlaceholder} aria-hidden="true" />
          )}
          <div className={styles.missionScrim} aria-hidden="true" />
          <div className={styles.missionContent}>
            <p className={styles.kickerLight}>{kicker}</p>
            {paragraphs(body).map((p, i) => (
              <p key={i} className={styles.missionParagraph}>
                {p}
              </p>
            ))}
          </div>
        </div>
      </Reveal>
    </div>
  );
}

// ---------------------------------------------------- Our Values (numbered cards)
export type NumberedCardsProps = {
  kicker: string;
  image: string | null;
  // Was its own table (site_about_values) with a sort_order column. Now it's
  // an array field: add, remove and drag-reorder happen in Puck's sidebar,
  // and the 01/02/03 numbers are still computed from position.
  items: { title: string; description: string }[];
};

export function NumberedCardsSection({ kicker, image, items, puck }: WithPuck<NumberedCardsProps>) {
  const src = imageSrc(image);
  const list = items ?? [];
  // Public page: hide the section when it has no cards (same as today).
  // Editor: keep it visible so the admin can see where it is and fill it in.
  if (list.length === 0 && !puck.isEditing) return null;
  return (
    <div className={styles.frame} ref={puck.dragRef}>
      <Reveal editing={puck.isEditing} className={styles.values}>
        <p className={styles.kicker}>{kicker}</p>
        {src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className={styles.valuesImage} />
        )}
        {list.length === 0 ? (
          <p className={styles.valueDescription}>Add cards in the sidebar →</p>
        ) : (
          <div className={styles.valuesGrid}>
            {list.map((value, index) => (
              <div key={index} className={styles.valueItem}>
                <span className={styles.valueNumber}>{String(index + 1).padStart(2, "0")}</span>
                <p className={styles.valueTitle}>{value.title}</p>
                <p className={styles.valueDescription}>{value.description}</p>
              </div>
            ))}
          </div>
        )}
      </Reveal>
    </div>
  );
}

// ---------------------------------------------------- Closing CTA
export type CtaProps = { heading: string; buttonText: string; buttonHref: string };

export function ClosingCtaSection({ heading, buttonText, buttonHref, puck }: WithPuck<CtaProps>) {
  return (
    <div className={styles.frame} ref={puck.dragRef}>
      <Reveal editing={puck.isEditing} className={styles.cta}>
        <WaveTexture />
        <h2 className={styles.ctaHeading}>{heading}</h2>
        <a
          href={buttonHref || "/get-started"}
          className={styles.ctaButton}
          // Following a link inside the editor canvas would navigate the iframe away.
          onClick={puck.isEditing ? (e) => e.preventDefault() : undefined}
        >
          <span>{buttonText}</span>
          <ArrowIcon direction="up-right" />
        </a>
      </Reveal>
    </div>
  );
}
