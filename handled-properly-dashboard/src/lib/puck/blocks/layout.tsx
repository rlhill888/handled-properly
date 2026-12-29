import type { CSSProperties } from "react";
import type { SlotComponent } from "@puckeditor/core";
import ScrollReveal from "@/components/ScrollReveal";
import Sparkles from "@/components/Sparkles";
import { imageSrc, WaveTexture } from "@/lib/puck/sections/shared";
import { cx, frame, theme, SPACE_PX, type Common, type WithPuck } from "./shared";
import styles from "./layout.module.css";

// Layout containers. Each takes a Puck `slot`, so any block
// (including the About sections) can be dropped inside, and containers
// nest: a Section holding a Grid of Cards, each Card holding a Heading,
// some text and a Button.
//
// The slot element itself is the grid/flex container, and every block is
// registered `inline: true`, so the blocks are its direct children. That
// is what Puck's docs require for CSS grid and flex layouts, and what lets
// column span and flex width work.

const SHADE = { none: 0, light: 0.35, medium: 0.55, heavy: 0.75 } as const;

// Containers arrive empty. While editing, an empty one says what it is
// and what to do (shared.module.css .slotHint); the live page shows nothing.
//
// On the live page the container gets `emptyHides` instead: if no block
// sits anywhere inside it, it isn't shown at all, like an empty Image.
function hint(editing: boolean, text: string): { className?: string; frame?: string; vars: Record<string, string> } {
  return editing
    ? { className: theme.slotHint, vars: { "--pk-hint": JSON.stringify(text) } }
    : { frame: theme.emptyHides, vars: {} };
}

// ============================================================== Section

export type SectionFields = {
  background: "white" | "wash" | "surface" | "black" | "sparkles" | "wave" | "image";
  image: string | null;
  shade: "light" | "medium" | "heavy";
  paddingY: "s" | "m" | "l" | "xl";
  width: "narrow" | "default" | "wide" | "full";
  align: "left" | "center";
  minHeight: "auto" | "50" | "75" | "100";
  valign: "top" | "center" | "bottom";
  gap: number;
  reveal: "on" | "off";
} & Common;

const DARK_BACKGROUNDS = new Set(["black", "sparkles", "wave", "image"]);

export function Section(props: WithPuck<SectionFields & { content: SlotComponent }>) {
  const { content: Content, background, image, shade, paddingY, width, align, minHeight, valign, gap, reveal, puck } = props;
  const dark = DARK_BACKGROUNDS.has(background);
  const src = background === "image" ? imageSrc(image) : null;
  const h = hint(puck.isEditing, "Section · drag blocks here");
  const slot = (
    <Content
      className={cx(theme.slot, h.className, styles.sectionInner, styles[`width_${width}`])}
      style={{ gap, textAlign: align, alignItems: align === "center" ? "center" : undefined, ...h.vars } as CSSProperties}
      disallow={["Section"]}
      minEmptyHeight={140}
    />
  );
  return (
    <section
      {...frame(props, cx(h.frame, styles.section, dark ? theme.dark : theme.light, styles[`bg_${background}`]), {
        maxWidth: "none",
        paddingInline: 0,
        paddingTop: SPACE_PX[paddingY],
        paddingBottom: SPACE_PX[paddingY],
        minHeight: minHeight === "auto" ? undefined : `${minHeight}vh`,
        justifyContent: valign === "top" ? "flex-start" : valign === "bottom" ? "flex-end" : "center",
      }, { reveal: false })}
    >
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className={styles.bgImage} />
      )}
      {background === "image" && <div className={styles.shade} style={{ opacity: SHADE[shade] / 0.55 }} />}
      {background === "sparkles" && <Sparkles />}
      {background === "wave" && (
        <div className={styles.wave}>
          <WaveTexture />
        </div>
      )}
      {reveal === "on" && !puck.isEditing ? <ScrollReveal className={styles.revealWrap}>{slot}</ScrollReveal> : slot}
    </section>
  );
}

// ================================================================= Grid

export type GridFields = {
  mode: "fixed" | "auto";
  columns: number;
  columnsTablet: number;
  columnsMobile: number;
  minItemWidth: number;
  gap: number;
  rowGap: number;
  alignItems: "stretch" | "start" | "center" | "end";
  lines: "off" | "on";
} & Common;

export function Grid(props: WithPuck<GridFields & { items: SlotComponent }>) {
  const { items: Items, mode, columns, columnsTablet, columnsMobile, minItemWidth, gap, rowGap, alignItems, lines, puck } = props;
  const h = hint(puck.isEditing, "Grid · drag blocks here, one per column");
  const vars = {
    ...h.vars,
    "--cols": columns,
    "--cols-t": columnsTablet,
    "--cols-m": columnsMobile,
    "--min": `${minItemWidth}px`,
    "--pk-gap": lines === "on" ? "1px" : `${gap}px`,
    columnGap: lines === "on" ? 1 : gap,
    rowGap: lines === "on" ? 1 : rowGap,
    alignItems,
    // With cell lines on, the 1px gaps *are* the lines, and the cells get
    // the padding instead.
    ...(lines === "on" ? { "--pk-pad-y": `${Math.max(gap, 20)}px`, "--pk-gutter": `${Math.max(gap, 20)}px` } : null),
  } as CSSProperties;
  return (
    <div {...frame(props, h.frame)}>
      <Items
        className={cx(theme.slot, h.className, styles.grid, mode === "auto" && styles.gridAuto, lines === "on" && styles.gridLines)}
        style={vars}
        collisionAxis="dynamic"
        minEmptyHeight={160}
      />
    </div>
  );
}

// ================================================================= Flex

export type FlexFields = {
  direction: "row" | "column";
  wrap: "wrap" | "nowrap";
  justify: "start" | "center" | "end" | "between" | "around" | "evenly";
  align: "stretch" | "start" | "center" | "end" | "baseline";
  gap: number;
  stackOnMobile: "on" | "off";
} & Common;

const JUSTIFY = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  between: "space-between",
  around: "space-around",
  evenly: "space-evenly",
} as const;
const ALIGN = { stretch: "stretch", start: "flex-start", center: "center", end: "flex-end", baseline: "baseline" } as const;

export function Flex(props: WithPuck<FlexFields & { items: SlotComponent }>) {
  const { items: Items, direction, wrap, justify, align, gap, stackOnMobile, puck } = props;
  const h = hint(puck.isEditing, direction === "row" ? "Row · drag blocks here to sit side by side" : "Row · drag blocks here to stack them");
  return (
    <div {...frame(props, h.frame)}>
      <Items
        className={cx(theme.slot, h.className, styles.flex, stackOnMobile === "on" && direction === "row" && styles.flexStack)}
        style={
          {
            ...h.vars,
            flexDirection: direction,
            flexWrap: wrap,
            justifyContent: JUSTIFY[justify],
            alignItems: ALIGN[align],
            gap,
            "--pk-gap": `${gap}px`,
            "--pk-item-width": direction === "row" ? "auto" : "100%",
          } as CSSProperties
        }
        collisionAxis={direction === "row" ? "x" : "y"}
        minEmptyHeight={100}
      />
    </div>
  );
}

// ================================================================= Card

export type CardFields = {
  variant: "outline" | "surface" | "dark" | "plain" | "image";
  image: string | null;
  shade: "light" | "medium" | "heavy";
  padding: "s" | "m" | "l";
  radius: "square" | "soft" | "round";
  shadow: "none" | "soft";
  hover: "none" | "lift" | "shine" | "zoom";
  align: "left" | "center";
  justify: "start" | "center" | "end" | "between";
  gap: number;
  minHeight: number;
  href: string;
} & Common;

const CARD_PAD = { s: 20, m: 32, l: 48 } as const;

export function Card(props: WithPuck<CardFields & { content: SlotComponent }>) {
  const { content: Content, variant, image, shade, padding, radius, shadow, hover, align, justify, gap, minHeight, href, puck } =
    props;
  const dark = variant === "dark" || variant === "image";
  const src = variant === "image" ? imageSrc(image) : null;
  const h = hint(puck.isEditing, "Card · drag blocks here");
  return (
    <div {...frame(props, cx(h.frame, styles.cardFrame))}>
      <div
        className={cx(
          styles.card,
          styles[`card_${variant}`],
          styles[`radius_${radius}`],
          shadow === "soft" && styles.cardShadow,
          hover !== "none" && styles[`hover_${hover}`],
          dark ? theme.dark : theme.light,
        )}
        style={{ minHeight: minHeight || undefined }}
      >
        {src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className={styles.cardImage} />
        )}
        {variant === "image" && <div className={styles.shade} style={{ opacity: SHADE[shade] / 0.55 }} />}
        {hover === "shine" && <span className={styles.cardShine} aria-hidden="true" />}
        <Content
          className={cx(theme.slot, h.className, styles.cardBody)}
          style={{
            ...h.vars,
            padding: CARD_PAD[padding],
            gap,
            textAlign: align,
            alignItems: align === "center" ? "center" : undefined,
            justifyContent: justify === "between" ? "space-between" : JUSTIFY[justify],
          }}
          disallow={["Section"]}
          minEmptyHeight={80}
        />
        {/* A "stretched link" makes the whole card clickable without
            wrapping its blocks in an <a> (which would be invalid HTML as
            soon as one of them is a button). Left out while editing, or
            it would swallow every click meant for the blocks inside. */}
        {href && !puck.isEditing && <a href={href} className={styles.cardLink} aria-label="Open" />}
      </div>
    </div>
  );
}

// ============================================================== Columns

export type ColumnsFields = {
  ratio: "1-1" | "2-1" | "1-2" | "3-1" | "1-3";
  gap: number;
  valign: "start" | "center" | "end" | "stretch";
  reverseOnMobile: "on" | "off";
} & Common;

const RATIO = { "1-1": "1fr 1fr", "2-1": "2fr 1fr", "1-2": "1fr 2fr", "3-1": "3fr 1fr", "1-3": "1fr 3fr" } as const;

export function Columns(props: WithPuck<ColumnsFields & { left: SlotComponent; right: SlotComponent }>) {
  const { left: Left, right: Right, ratio, gap, valign, reverseOnMobile, puck } = props;
  const l = hint(puck.isEditing, "Left column · drag blocks here");
  const r = hint(puck.isEditing, "Right column · drag blocks here");
  return (
    <div {...frame(props, l.frame)}>
      <div
        className={cx(styles.columns, reverseOnMobile === "on" && styles.columnsReverse)}
        style={{ gridTemplateColumns: RATIO[ratio] ?? RATIO["1-1"], gap, alignItems: valign ?? "start" }}
      >
        <Left className={cx(theme.slot, l.className, styles.column)} style={{ gap: 20, ...l.vars } as CSSProperties} minEmptyHeight={140} />
        <Right className={cx(theme.slot, r.className, styles.column)} style={{ gap: 20, ...r.vars } as CSSProperties} minEmptyHeight={140} />
      </div>
    </div>
  );
}

// =============================================================== Spacer

export type SpacerFields = { size: number; mobileSize: number } & Common;

// Vertical space as a % of width, the unit Content Blocks already use
// (ADR-0027), with a separate value for phones.
export function Spacer(props: WithPuck<SpacerFields>) {
  const { size, mobileSize } = props;
  return (
    <div
      {...frame(props, styles.spacer, {
        paddingTop: 0,
        paddingBottom: 0,
        "--size": `${size}%`,
        "--size-m": `${mobileSize ?? size}%`,
      } as CSSProperties)}
      aria-hidden="true"
    />
  );
}

// ============================================================== Divider

export type DividerFields = {
  style: "line" | "dashed" | "dots" | "wave";
  label: string;
  width: "content" | "short" | "full";
  spacing: "s" | "m" | "l";
} & Common;

export function Divider(props: WithPuck<DividerFields>) {
  const { style, label, width, spacing } = props;
  const pad = { s: 12, m: 32, l: 64 }[spacing];
  return (
    <div
      {...frame(props, cx(styles.divider, styles[`dividerWidth_${width}`]), {
        paddingTop: pad,
        paddingBottom: pad,
        ...(width === "full" ? { maxWidth: "none", paddingInline: 0 } : null),
      })}
      role="separator"
    >
      {style === "wave" ? (
        <svg className={styles.dividerWave} viewBox="0 0 600 24" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 12 C 50 0, 100 24, 150 12 S 250 0, 300 12 S 400 24, 450 12 S 550 0, 600 12" />
        </svg>
      ) : (
        <span className={cx(styles.dividerRule, styles[`rule_${style}`])} />
      )}
      {label && (
        <>
          <span className={styles.dividerLabel}>{label}</span>
          {style === "wave" ? (
            <svg className={styles.dividerWave} viewBox="0 0 600 24" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 12 C 50 0, 100 24, 150 12 S 250 0, 300 12 S 400 24, 450 12 S 550 0, 600 12" />
            </svg>
          ) : (
            <span className={cx(styles.dividerRule, styles[`rule_${style}`])} />
          )}
        </>
      )}
    </div>
  );
}
