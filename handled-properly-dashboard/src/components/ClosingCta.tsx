import ScrollReveal from "@/components/ScrollReveal";
import ArrowIcon from "@/components/icons/ArrowIcon";
import styles from "./ClosingCta.module.css";

// The site's final call-to-action, on every breakpoint -- previously this
// was a mobile-only button tucked inside Footer (desktop relied on the
// Navbar/Hero actions above the fold instead), but that left the page
// without a closing CTA of its own. This is its own section now, sitting
// right above the footer.
//
// The background is a full-bleed photo under a dark shade, so the white
// text stays readable. For now it's a placeholder showing the size needed:
// replace /closing-cta-placeholder.svg with a photo at least 2400 x 1350 px
// (16:9), with its subject in the middle. Phones show only the centre of
// it, and wide desktop screens crop its top and bottom.
export default function ClosingCta() {
  return (
    <section className={styles.section}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.background}
        src="/closing-cta-placeholder.svg"
        alt=""
        loading="lazy"
      />
      <div className={styles.shade} aria-hidden="true" />

      {/* Only the text and button fade in on scroll; the background
          stays put. */}
      <ScrollReveal className={styles.content}>
        <p className={styles.eyebrow}>
          <span className={styles.eyebrowLine} />
          READY WHEN YOU ARE
        </p>
        <h2 className={styles.heading}>
          Let&apos;s start planning
          <br />
          your next event.
        </h2>
        <a href="/get-started" className={styles.cta}>
          <span className={styles.ctaSheen} aria-hidden="true" />
          <span>Start Planning Today</span>
          <ArrowIcon direction="up-right" />
        </a>
      </ScrollReveal>
    </section>
  );
}
