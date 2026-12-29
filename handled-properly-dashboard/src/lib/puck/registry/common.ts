import type { ObjectField } from "@puckeditor/core";
import "../field-types";
import { ADVANCED_DEFAULTS, PLACEMENT_DEFAULTS, type Advanced, type Common, type Placement } from "../blocks/shared";

// Field-building helpers for the Puck config. Plain data
// only: the config is imported by public Server Components, so nothing
// here may import client code (see field-types.ts).

type Pairs<T> = readonly (readonly [T, string])[];
const options = <T extends string | number>(pairs: Pairs<T>) => pairs.map(([value, label]) => ({ value, label }));

export const radio = <T extends string | number>(label: string, pairs: Pairs<T>) => ({
  type: "radio" as const,
  label,
  options: options(pairs),
});

export const select = <T extends string | number>(label: string, pairs: Pairs<T>) => ({
  type: "select" as const,
  label,
  options: options(pairs),
});

export const onOff = (label: string) =>
  radio(label, [
    ["on", "On"],
    ["off", "Off"],
  ]);

export const text = (label: string, inline = false) => ({ type: "text" as const, label, contentEditable: inline });
export const textarea = (label: string, inline = false) => ({ type: "textarea" as const, label, contentEditable: inline });
export const number = (label: string, min: number, max: number, step?: number) => ({
  type: "number" as const,
  label,
  min,
  max,
  step,
});
export const imageField = (label: string, emptyLabel?: string) => ({ type: "image" as const, label, emptyLabel });

export const ALIGN3 = [
  ["left", "Left"],
  ["center", "Center"],
  ["right", "Right"],
] as const;
export const ALIGN2 = [
  ["left", "Left"],
  ["center", "Center"],
] as const;
export const SHADE = [
  ["light", "Light"],
  ["medium", "Medium"],
  ["heavy", "Heavy"],
] as const;
export const GRAYSCALE = [
  ["off", "Colour"],
  ["on", "Black & white"],
  ["hover", "B&W, colour on hover"],
] as const;
export const ASPECTS = [
  ["auto", "Original"],
  ["16-9", "16:9 wide"],
  ["4-3", "4:3"],
  ["1-1", "Square"],
  ["3-4", "3:4 portrait"],
  ["21-9", "21:9 cinema"],
] as const;
export const BUTTON_STYLES = [
  ["solid", "Solid"],
  ["outline", "Outline"],
  ["link", "Text link"],
] as const;

const SPACE = [
  ["auto", "Default"],
  ["0", "None"],
  ["s", "S · 16px"],
  ["m", "M · 40px"],
  ["l", "L · 80px"],
  ["xl", "XL · 128px"],
] as const;

// ---------------------------------------------------------- common fields

/** On every general block, collapsed by default to keep the panel short. */
const advancedField: ObjectField<Advanced> = {
  type: "object",
  label: "Spacing & visibility",
  collapsible: true,
  defaultExpanded: false,
  objectFields: {
    paddingTop: select("Space above", SPACE),
    paddingBottom: select("Space below", SPACE),
    hideOn: radio("Hide on", [
      ["none", "Never"],
      ["mobile", "Phones"],
      ["desktop", "Tablet & desktop"],
    ]),
    reveal: onOff("Fade in on scroll"),
    anchor: { type: "text", label: "Anchor ID (link to it with #id)", placeholder: "e.g. pricing" },
  },
};

/** Shown only while the block sits inside a Grid or Flex (resolveCommon). */
const placementField: ObjectField<Placement> = {
  type: "object",
  label: "Placement in parent",
  collapsible: true,
  defaultExpanded: true,
  objectFields: {
    colSpan: number("Columns to span (desktop)", 1, 6),
    rowSpan: number("Rows to span (desktop)", 1, 4),
    basis: select("Width in the row", [
      ["auto", "Fit its content"],
      ["25", "1/4"],
      ["33", "1/3"],
      ["50", "1/2"],
      ["66", "2/3"],
      ["75", "3/4"],
      ["fill", "Fill the space left"],
    ]),
    alignSelf: select("Align itself", [
      ["auto", "Parent's setting"],
      ["start", "Start"],
      ["center", "Center"],
      ["end", "End"],
      ["stretch", "Stretch"],
    ]),
  },
};

export const commonFields = { placement: placementField, advanced: advancedField };

type CommonFieldSet = { placement?: ObjectField<Placement>; advanced?: ObjectField<Advanced> };

/** Shows or hides "Fade in on scroll" inside "Spacing & visibility". */
export function withReveal<F>(fields: F, visible: boolean): F {
  const f = fields as F & CommonFieldSet;
  if (!f.advanced) return fields;
  const sub = f.advanced.objectFields;
  return { ...f, advanced: { ...f.advanced, objectFields: { ...sub, reveal: { ...sub.reveal, visible } } } } as F;
}
export const commonDefaults = { placement: PLACEMENT_DEFAULTS, advanced: ADVANCED_DEFAULTS };

/** Data shape of a block: its own fields plus the common ones, required. */
export type D<T> = T & Required<Common>;

/**
 * `resolveFields` for every general block: Puck passes the parent
 * component, so "Placement in parent" appears only inside a Grid (column
 * and row span) or a Flex (width in the row), and nowhere else.
 *
 * "Fade in on scroll" shows only for a block placed directly on the page:
 * a block inside a Section, Grid, Row, Two columns or Card moves with its
 * container instead.
 */
export function resolveCommon<F>(_data: unknown, { fields, parent }: { fields: F; parent: { type: string } | null }): F {
  const inGrid = parent?.type === "Grid";
  const inFlex = parent?.type === "Flex";
  // A block placed directly on the page has the page itself ("root") as its
  // parent; null is kept for safety.
  const onPage = !parent || parent.type === "root";
  const f = withReveal(fields, onPage) as F & CommonFieldSet;
  if (!f.placement) return f;
  const sub = f.placement.objectFields;
  return {
    ...f,
    placement: {
      ...f.placement,
      label: inGrid ? "Placement in grid" : "Placement in row",
      visible: inGrid || inFlex,
      objectFields: {
        colSpan: { ...sub.colSpan, visible: inGrid },
        rowSpan: { ...sub.rowSpan, visible: inGrid },
        basis: { ...sub.basis, visible: inFlex },
        alignSelf: sub.alignSelf,
      },
    },
  };
}
