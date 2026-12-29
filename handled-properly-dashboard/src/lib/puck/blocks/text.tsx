import type { CSSProperties } from "react";
import type { RichText } from "@puckeditor/core";
import { imageSrc } from "@/lib/puck/sections/shared";
import { cx, Eyebrow, frame, type Align, type Common, type WithPuck } from "./shared";
import styles from "./text.module.css";

// Text blocks. Type follows the site: 800-weight headlines
// with -0.02em tracking and a muted last line, small widely-spaced
// uppercase labels, 1.7-1.8 line-height body copy.

// ============================================================== Heading

export type HeadingFields = {
  eyebrow: string;
  eyebrowLine: "on" | "off";
  text: string;
  mutedText: string;
  level: "h1" | "h2" | "h3" | "h4";
  size: "xxl" | "xl" | "l" | "m" | "s";
  align: Align;
  maxWidth: "none" | "narrow";
} & Common;

export function Heading(props: WithPuck<HeadingFields>) {
  const { eyebrow, eyebrowLine, text, mutedText, level, size, align, maxWidth } = props;
  const Tag = level ?? "h2";
  return (
    <div {...frame(props, cx(styles.headingWrap, styles[`align_${align}`]))}>
      {eyebrow && <Eyebrow text={eyebrow} line={eyebrowLine !== "off"} />}
      <Tag className={cx(styles.heading, styles[`size_${size}`], maxWidth === "narrow" && styles.narrow)}>
        <span className={styles.line}>{text}</span>
        {mutedText && <span className={cx(styles.line, styles.muted)}>{mutedText}</span>}
      </Tag>
    </div>
  );
}

// ============================================================== Eyebrow

export type EyebrowFields = { text: string; line: "on" | "off"; align: Align } & Common;

export function EyebrowBlock(props: WithPuck<EyebrowFields>) {
  return (
    <div {...frame(props, styles[`align_${props.align}`])}>
      <Eyebrow text={props.text} line={props.line === "on"} />
    </div>
  );
}

// ============================================================ Rich text

// `richtext` is Puck's Tiptap field (0.21+). Puck stores HTML and hands
// render() React nodes. Needs >= 0.24.3, which fixes a stored-XSS bug in
// this field (GHSA-39mc-c4jc-8q4q); the real app would sanitize on save
// too (ADR-0019).
export type RichTextFields = {
  body: RichText;
  size: "s" | "m" | "l";
  tone: "default" | "muted";
  maxWidth: "narrow" | "medium" | "full";
  align: Align;
  columns: 1 | 2;
} & Common;

export function RichTextBlock(props: WithPuck<RichTextFields>) {
  const { body, size, tone, maxWidth, align, columns } = props;
  return (
    <div {...frame(props, styles[`align_${align ?? "left"}`])}>
      <div
        className={cx(
          styles.prose,
          styles[`prose_${size ?? "m"}`],
          tone === "muted" && styles.proseMuted,
          styles[`max_${maxWidth ?? "narrow"}`],
          columns === 2 && styles.proseColumns,
        )}
        style={{ textAlign: align }}
      >
        {body}
      </div>
    </div>
  );
}

// ================================================================ Quote

export type QuoteFields = {
  quote: string;
  name: string;
  role: string;
  image: string | null;
  style: "statement" | "card" | "rule";
  size: "m" | "l";
  align: Align;
} & Common;

// Testimonials are real people's words, so the defaults read as
// placeholders and an empty quote shows nothing on the live page
// (ADR-0031: no invented content).
export function Quote(props: WithPuck<QuoteFields>) {
  const { quote, name, role, image, style, size, align, puck } = props;
  if (!quote && !puck.isEditing) return <div {...frame(props)} hidden />;
  const src = imageSrc(image);
  return (
    <div {...frame(props, styles[`align_${align}`])}>
      <figure className={cx(styles.quote, styles[`quote_${style}`], styles[`quoteSize_${size}`])}>
        {style === "statement" && (
          <span className={styles.quoteMark} aria-hidden="true">
            &ldquo;
          </span>
        )}
        <blockquote className={styles.quoteText}>{quote || "Add a client's own words here."}</blockquote>
        {(name || role || src) && (
          <figcaption className={styles.quoteBy}>
            {src && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt="" className={styles.avatar} />
            )}
            <span>
              {name && <span className={styles.quoteName}>{name}</span>}
              {role && <span className={styles.quoteRole}>{role}</span>}
            </span>
          </figcaption>
        )}
      </figure>
    </div>
  );
}

// ================================================================= List

export type ListFields = {
  items: { text: string; detail: string }[];
  marker: "check" | "dash" | "number" | "arrow" | "dot" | "none";
  columns: 1 | 2 | 3;
  dividers: "on" | "off";
  size: "s" | "m" | "l";
} & Common;

function Marker({ kind, i }: { kind: ListFields["marker"]; i: number }) {
  if (kind === "none") return null;
  if (kind === "number") return <span className={styles.markerNumber}>{String(i + 1).padStart(2, "0")}</span>;
  if (kind === "dash") return <span className={styles.markerDash} />;
  if (kind === "dot") return <span className={styles.markerDot} />;
  return (
    <svg className={styles.markerIcon} viewBox="0 0 24 24" aria-hidden="true">
      {kind === "check" ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M4 12h16M13 6l6 6-6 6" />}
    </svg>
  );
}

export function List(props: WithPuck<ListFields>) {
  const { items, marker, columns, dividers, size } = props;
  const Tag = marker === "number" ? "ol" : "ul";
  return (
    <div {...frame(props)}>
      <Tag
        className={cx(styles.list, dividers === "on" && styles.listDividers, styles[`listSize_${size}`])}
        style={{ "--list-cols": columns } as CSSProperties}
      >
        {(items ?? []).map((item, i) => (
          <li key={i} className={styles.listItem}>
            <Marker kind={marker} i={i} />
            <span>
              <span className={styles.listText}>{item.text}</span>
              {item.detail && <span className={styles.listDetail}>{item.detail}</span>}
            </span>
          </li>
        ))}
      </Tag>
    </div>
  );
}

// ================================================================ Pills

export type PillsFields = {
  items: { label: string }[];
  variant: "outline" | "solid" | "subtle";
  size: "s" | "m";
  fill: "on" | "off";
  align: Align;
} & Common;

// BuiltForMoments' bordered uppercase pills. "Fill the row" is that
// section's own flex: 1 1 auto, so a row of pills spans the width.
export function Pills(props: WithPuck<PillsFields>) {
  const { items, variant, size, fill, align } = props;
  return (
    <div {...frame(props)}>
      <ul
        className={cx(styles.pills, styles[`align_${align}`])}
        style={{ justifyContent: align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start" }}
      >
        {(items ?? []).map((p, i) => (
          <li
            key={i}
            className={cx(styles.pill, styles[`pill_${variant}`], styles[`pillSize_${size}`], fill === "on" && styles.pillFill)}
          >
            {p.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ======================================================== Text marquee

export type MarqueeFields = {
  items: { text: string }[];
  separator: "dot" | "slash" | "star" | "line";
  size: "s" | "m" | "l" | "xl";
  outline: "on" | "off";
  speed: "slow" | "normal" | "fast";
  direction: "left" | "right";
  rules: "on" | "off";
} & Common;

const SEPARATOR = { dot: "•", slash: "/", star: "✦", line: "—" } as const;

// TrustedBy's technique: the list is rendered twice inside one track that
// slides by -50%, so the loop is seamless. The copy is aria-hidden so
// screen readers hear the words once. Reduced motion: no animation.
export function TextMarquee(props: WithPuck<MarqueeFields>) {
  const { items, separator, size, outline, speed, direction, rules } = props;
  const words = (items ?? []).filter((w) => w.text);
  const duration = { slow: 60, normal: 36, fast: 20 }[speed] * Math.max(1, words.length / 4);
  const run = (hidden: boolean) =>
    words.map((w, i) => (
      <li key={`${hidden}-${i}`} className={styles.marqueeItem} aria-hidden={hidden || undefined}>
        <span>{w.text}</span>
        <span className={styles.marqueeSep} aria-hidden="true">
          {SEPARATOR[separator]}
        </span>
      </li>
    ));
  return (
    <div
      {...frame(props, cx(styles.marquee, rules === "on" && styles.marqueeRules), {
        maxWidth: "none",
        paddingInline: 0,
      })}
    >
      <ul
        className={cx(styles.marqueeTrack, styles[`marqueeSize_${size}`], outline === "on" && styles.marqueeOutline)}
        style={
          {
            "--marquee-duration": `${duration}s`,
            animationDirection: direction === "right" ? "normal" : "reverse",
          } as CSSProperties
        }
      >
        {run(false)}
        {run(true)}
      </ul>
    </div>
  );
}
