import ScrollReveal from "@/components/ScrollReveal";
import styles from "./BuiltForMoments.module.css";

// The kinds of events Anthony is known for, one box each.
const PILLS = ["New York Fashion Week", "Swim Week", "Weddings", "Pop-ups", "Private dinners"];

// Mobile-only card with its own headline and a row of feature pills, on
// the faint grey wash all the landing page's white sections share --
// hidden at desktop widths via .section's media query, where this
// content isn't shown.
export default function BuiltForMoments() {
  return (
    <section className={styles.section}>
      <div className={styles.content}>
        {/* Pills now live inside this same ScrollReveal as the headline/
            subtext above them (each used to be its own separately
            scroll-tracked reveal) so they share one progress value and
            appear together with the rest of the card's text instead of
            needing extra scroll of their own to catch up, position-lagged
            below it. */}
        <ScrollReveal className={styles.introGroup}>
          <p className={styles.eyebrow}>
            PLANNED BY ANTHONY SERRANO
          </p>
          <h2 className={styles.headline}>
            Some of the biggest events you may recognize.
          </h2>
          <p className={styles.subtext}>
            Shows, launches, and celebrations people still talk about,
            planned from the first idea to the last guest out the door.
          </p>
          <div className={styles.pills}>
            {PILLS.map((pill) => (
              <span key={pill} className={styles.pill}>
                {pill.toUpperCase()}
              </span>
            ))}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
