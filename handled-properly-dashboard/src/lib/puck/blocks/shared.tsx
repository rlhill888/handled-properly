import type { CSSProperties, Ref } from "react";
import type { PuckContext } from "@puckeditor/core";
import styles from "./shared.module.css";

// Types and helpers every general-purpose block shares.
// Server-safe: no hooks, no "use client", type-only Puck imports. The
// config imports this file, and so does every public page.

export type WithPuck<P> = P & { puck: PuckContext };

export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

export const theme = styles;

// ------------------------------------------------------------ options

export type Space = "auto" | "0" | "s" | "m" | "l" | "xl";
export const SPACE_PX: Record<Exclude<Space, "auto">, number> = { "0": 0, s: 16, m: 40, l: 80, xl: 128 };

export type Align = "left" | "center" | "right";
export const ALIGN_FLEX: Record<Align, CSSProperties["alignItems"]> = {
  left: "flex-start",
  center: "center",
  right: "flex-end",
};

/** "Spacing & visibility", a collapsed group on every block. */
export type Advanced = {
  paddingTop: Space;
  paddingBottom: Space;
  hideOn: "none" | "mobile" | "desktop";
  anchor: string;
  /** Fade in as it scrolls into view. Only for blocks placed directly on
   *  the page (RevealBlocks.tsx); missing on blocks saved before it existed,
   *  which counts as "on". */
  reveal?: "on" | "off";
};

/** How a block sits inside a Grid or Flex parent. The editor only shows
 *  these fields when the block is in one (see resolveFields in
 *  registry/common.ts). */
export type Placement = {
  colSpan: number;
  rowSpan: number;
  basis: "auto" | "25" | "33" | "50" | "66" | "75" | "fill";
  alignSelf: "auto" | "start" | "center" | "end" | "stretch";
};

export type Common = { advanced?: Advanced; placement?: Placement };

export const ADVANCED_DEFAULTS: Advanced = { paddingTop: "auto", paddingBottom: "auto", hideOn: "none", anchor: "", reveal: "on" };
export const PLACEMENT_DEFAULTS: Placement = { colSpan: 1, rowSpan: 1, basis: "auto", alignSelf: "auto" };

// flex-basis for "N% of the row", minus that item's share of the gap so
// e.g. two 50% items fit on one row: f*100% - (1-f)*gap.
function basis(b: Placement["basis"]): CSSProperties | undefined {
  if (b === "auto") return undefined;
  if (b === "fill") return { flex: "1 1 0", minWidth: 0 };
  const f = { "25": 0.25, "33": 1 / 3, "50": 0.5, "66": 2 / 3, "75": 0.75 }[b];
  return { flex: `0 0 calc(${(f * 100).toFixed(3)}% - ${(1 - f).toFixed(3)} * var(--pk-gap, 0px))`, minWidth: 0 };
}

const anchorId = (s: string | undefined) =>
  (s ?? "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "") || undefined;

/**
 * The outer element's props for any block: Puck's drag ref, the shared
 * `.block` frame, the Spacing & visibility options, and Grid/Flex
 * placement. Spread it onto the block's root element.
 *
 * It also marks the block with data-pk-reveal when "Fade in on scroll" is
 * on (live page only). The marker only does something on a block placed
 * directly on the page, where root.module.css and RevealBlocks.tsx pick it
 * up. Section passes { reveal: false }: it fades its content in itself.
 */
export function frame(
  { puck, advanced, placement }: { puck: PuckContext } & Common,
  className?: string,
  style?: CSSProperties,
  opts: { reveal?: boolean } = {},
): { ref: Ref<HTMLDivElement> | undefined; id?: string; className: string; style: CSSProperties; "data-pk-reveal"?: "" } {
  const a = advanced ?? ADVANCED_DEFAULTS;
  const p = placement ?? PLACEMENT_DEFAULTS;
  const out: CSSProperties = { ...style };
  if (a.paddingTop !== "auto") out.paddingTop = SPACE_PX[a.paddingTop];
  if (a.paddingBottom !== "auto") out.paddingBottom = SPACE_PX[a.paddingBottom];
  if (p.colSpan > 1) out.gridColumn = `span ${p.colSpan}`;
  if (p.rowSpan > 1) out.gridRow = `span ${p.rowSpan}`;
  if (p.alignSelf !== "auto") out.alignSelf = p.alignSelf;
  Object.assign(out, basis(p.basis));
  const hide =
    a.hideOn === "mobile"
      ? puck.isEditing
        ? styles.hideMobileEditing
        : styles.hideMobile
      : a.hideOn === "desktop"
        ? puck.isEditing
          ? styles.hideDesktopEditing
          : styles.hideDesktop
        : null;
  const fades = opts.reveal !== false && a.reveal !== "off" && !puck.isEditing;
  return {
    ...(fades ? { "data-pk-reveal": "" as const } : {}),
    ref: puck.dragRef as Ref<HTMLDivElement> | undefined,
    id: anchorId(a.anchor),
    className: cx(styles.block, (p.colSpan > 1 || p.rowSpan > 1) && styles.placed, hide, className),
    style: out,
  };
}

/** Eyebrow, as the site draws it: "— LABEL". */
export function Eyebrow({ text, line = true, className }: { text: string; line?: boolean; className?: string }) {
  if (!text) return null;
  return (
    <span className={cx(styles.eyebrow, className)}>
      {line && <span className={styles.eyebrowLine} aria-hidden="true" />}
      {text}
    </span>
  );
}

/** Stops links navigating away from the editor when clicked. */
export const editorSafe = (editing: boolean) => (editing ? (e: React.MouseEvent) => e.preventDefault() : undefined);

/** Text with blank-line paragraph breaks. */
export function lines(text: string | undefined): string[] {
  return (text ?? "")
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}
