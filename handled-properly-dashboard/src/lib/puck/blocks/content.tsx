import type { CSSProperties } from "react";
import PinIcon from "@/components/icons/PinIcon";
import { imageSrc } from "@/lib/puck/sections/shared";
import { ButtonLink } from "./actions";
import { cx, frame, theme, type Common, type WithPuck } from "./shared";
import styles from "./content.module.css";

// Content blocks (steps, FAQ, numbers, event details), each
// a pattern the site already uses somewhere: HowItWorks' numbered steps,
// UpcomingEvents' date tile. The defaults are visibly placeholders
// (ADR-0031: no invented stats or events).

// ================================================================ Steps

export type StepsFields = {
  items: { title: string; text: string }[];
  layout: "row" | "timeline";
  label: "step" | "number" | "none";
  progress: "on" | "off";
} & Common;

// HowItWorks' "STEP 01" labels and progress segments, as a static list:
// across the page on desktop, or a vertical timeline.
export function Steps(props: WithPuck<StepsFields>) {
  const { items, layout, label, progress } = props;
  const list = items ?? [];
  return (
    <div {...frame(props)}>
      <ol className={cx(styles.steps, styles[`steps_${layout}`])} style={{ "--count": list.length } as CSSProperties}>
        {list.map((s, i) => (
          <li key={i} className={styles.step}>
            {progress === "on" && layout === "row" && (
              <span className={styles.segments} aria-hidden="true">
                {list.map((_, j) => (
                  <span key={j} className={cx(styles.segment, j === i && styles.segmentActive)} />
                ))}
              </span>
            )}
            {layout === "timeline" && <span className={styles.dot} aria-hidden="true" />}
            {label !== "none" && (
              <span className={styles.stepLabel}>
                {label === "step" ? "STEP " : ""}
                {String(i + 1).padStart(2, "0")}
              </span>
            )}
            <h3 className={styles.stepTitle}>{s.title}</h3>
            {s.text && <p className={styles.stepText}>{s.text}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}

// ================================================================== FAQ

export type FaqFields = {
  items: { question: string; answer: string }[];
  look: "divided" | "cards";
  icon: "plus" | "chevron";
  openFirst: "on" | "off";
  columns: 1 | 2;
} & Common;

// Native <details>: opens and closes with no JavaScript, and the answers
// are in the HTML, so search engines and screen readers read them.
export function Faq(props: WithPuck<FaqFields>) {
  const { items, look, icon, openFirst, columns } = props;
  return (
    <div {...frame(props)}>
      <div className={cx(styles.faq, styles[`faq_${look}`])} style={{ "--cols": columns } as CSSProperties}>
        {(items ?? []).map((q, i) => (
          <details key={i} className={styles.faqItem} open={openFirst === "on" && i === 0}>
            <summary className={styles.faqQ}>
              <span>{q.question}</span>
              <span className={cx(styles.faqIcon, styles[`faqIcon_${icon}`])} aria-hidden="true" />
            </summary>
            <div className={styles.faqA}>
              {(q.answer ?? "").split(/\n{2,}/).map((p, j) => (
                <p key={j}>{p}</p>
              ))}
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}

// ================================================================ Stats

export type StatsFields = {
  items: { value: string; label: string; detail: string }[];
  columns: 2 | 3 | 4;
  look: "plain" | "divided" | "cards";
  size: "m" | "l";
  align: "left" | "center";
} & Common;

export function Stats(props: WithPuck<StatsFields>) {
  const { items, columns, look, size, align } = props;
  return (
    <div {...frame(props)}>
      <dl
        className={cx(styles.stats, styles[`stats_${look}`], align === "center" && styles.statsCenter)}
        style={{ "--cols": columns } as CSSProperties}
      >
        {(items ?? []).map((s, i) => (
          <div key={i} className={cx(styles.stat, i % columns === 0 && styles.rowStart)}>
            <dt className={styles.statLabel}>{s.label}</dt>
            <dd className={cx(styles.statValue, styles[`statSize_${size}`])}>{s.value}</dd>
            {s.detail && <dd className={styles.statDetail}>{s.detail}</dd>}
          </div>
        ))}
      </dl>
    </div>
  );
}

// ======================================================== Event details

export type EventDetailsFields = {
  title: string;
  date: string;
  time: string;
  location: string;
  description: string;
  image: string | null;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  theme: "dark" | "light";
  layout: "side" | "top" | "none";
} & Common;

// UpcomingEvents' card: the month/day date tile on the photo, a pin for
// the location, a solid and an outlined button. The date is typed as
// YYYY-MM-DD and read as a calendar date (UTC), so the editor and the
// server show the same day.
function dateParts(date: string) {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(date ?? "") ? new Date(`${date}T00:00:00Z`) : null;
  if (!d || Number.isNaN(d.getTime())) return null;
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...o }).format(d);
  return { month: f({ month: "short" }), day: f({ day: "numeric" }), long: f({ weekday: "long", month: "long", day: "numeric", year: "numeric" }) };
}

export function EventDetails(props: WithPuck<EventDetailsFields>) {
  const { title, date, time, location, description, image, primaryLabel, primaryHref, secondaryLabel, secondaryHref, layout, puck } =
    props;
  const parts = dateParts(date);
  const src = imageSrc(image);
  const tile = parts && (
    <span className={styles.dateTile}>
      <span className={styles.dateMonth}>{parts.month}</span>
      <span className={styles.dateDay}>{parts.day}</span>
    </span>
  );
  return (
    <div {...frame(props)}>
      <article
        className={cx(styles.event, styles[`event_${layout}`], props.theme === "dark" ? theme.dark : theme.light, styles[`eventTheme_${props.theme}`])}
      >
        {layout !== "none" && (
          <div className={styles.eventPhoto}>
            {src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt="" className={styles.eventImg} />
            ) : (
              <span className={styles.eventPhotoEmpty} />
            )}
            {tile && <span className={styles.tileOnPhoto}>{tile}</span>}
          </div>
        )}
        <div className={styles.eventBody}>
          {layout === "none" && tile}
          <h3 className={styles.eventTitle}>{title}</h3>
          <div className={styles.eventMeta}>
            {parts && (
              <span>
                {parts.long}
                {time ? ` · ${time}` : ""}
              </span>
            )}
            {location && (
              <span className={styles.eventPlace}>
                <PinIcon size={12} /> {location}
              </span>
            )}
          </div>
          {description && <p className={styles.eventText}>{description}</p>}
          {(primaryLabel || secondaryLabel) && (
            <div className={styles.eventActions}>
              {primaryLabel && <ButtonLink label={primaryLabel} href={primaryHref} style="solid" sheen="on" icon="none" editing={puck.isEditing} />}
              {secondaryLabel && (
                <ButtonLink label={secondaryLabel} href={secondaryHref} style="outline" icon="none" editing={puck.isEditing} />
              )}
            </div>
          )}
        </div>
      </article>
    </div>
  );
}

