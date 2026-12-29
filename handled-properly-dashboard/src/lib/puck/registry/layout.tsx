import type { Config, Slot } from "@puckeditor/core";
import {
  Section,
  Grid,
  Flex,
  Card,
  Columns,
  Spacer,
  Divider,
  type SectionFields,
  type GridFields,
  type FlexFields,
  type CardFields,
  type ColumnsFields,
  type SpacerFields,
  type DividerFields,
} from "../blocks/layout";
import { commonFields, imageField, number, onOff, radio, resolveCommon, withReveal, select, SHADE, text, ALIGN2, type D } from "./common";
import { CARD, COLUMNS, DIVIDER, FLEX, GRID, SECTION, SPACER } from "./defaults";

// Puck config for the layout containers.
//
// Containers arrive empty, showing a "drag blocks here" hint in the
// editor (blocks/layout.tsx), so nothing in them needs deleting first.

export type LayoutComponents = {
  Section: D<SectionFields> & { content: Slot };
  Grid: D<GridFields> & { items: Slot };
  Flex: D<FlexFields> & { items: Slot };
  Card: D<CardFields> & { content: Slot };
  Columns: D<ColumnsFields> & { left: Slot; right: Slot };
  Spacer: D<SpacerFields>;
  Divider: D<DividerFields>;
};

export const layoutConfigs: Config<LayoutComponents>["components"] = {
  Section: {
    label: "Section · full-width band",
    inline: true,
    fields: {
      content: { type: "slot", label: "Content", disallow: ["Section"] },
      background: select("Background", [
        ["white", "White"],
        ["wash", "White, soft wash (site default)"],
        ["surface", "Light grey"],
        ["black", "Black"],
        ["sparkles", "Black with sparkles"],
        ["wave", "Black with wave lines"],
        ["image", "Photo with shade"],
      ]),
      image: imageField("Background photo (for 'Photo with shade')"),
      shade: radio("Photo shade", SHADE),
      paddingY: select("Padding top & bottom", [
        ["s", "S · 16px"],
        ["m", "M · 40px"],
        ["l", "L · 80px"],
        ["xl", "XL · 128px"],
      ]),
      width: select("Content width", [
        ["narrow", "Narrow · 800px (reading)"],
        ["default", "Default · 1200px"],
        ["wide", "Wide · 1440px (site column)"],
        ["full", "Full bleed"],
      ]),
      align: radio("Align content", ALIGN2),
      minHeight: select("Minimum height", [
        ["auto", "Fit content"],
        ["50", "Half screen"],
        ["75", "Three quarters"],
        ["100", "Full screen"],
      ]),
      valign: radio("Vertical position (with a minimum height)", [
        ["top", "Top"],
        ["center", "Middle"],
        ["bottom", "Bottom"],
      ]),
      gap: number("Space between blocks (px)", 0, 120, 4),
      reveal: onOff("Fade in on scroll"),
      ...commonFields,
    },
    defaultProps: { ...SECTION, content: [] },
    resolveFields: (data, params) => {
      // Section's own "Fade in on scroll" (above) fades its content in, so
      // the block-level one in "Spacing & visibility" never shows here.
      const fields = withReveal(resolveCommon(data, params), false);
      const photo = data.props.background === "image";
      return {
        ...fields,
        image: { ...fields.image, visible: photo },
        shade: { ...fields.shade, visible: photo },
        valign: { ...fields.valign, visible: data.props.minHeight !== "auto" },
      };
    },
    render: (p) => <Section {...p} />,
  },

  Grid: {
    label: "Grid · equal columns",
    inline: true,
    fields: {
      items: { type: "slot", label: "Items" },
      mode: radio("Columns", [
        ["fixed", "Set per screen size"],
        ["auto", "Fit as many as fit"],
      ]),
      columns: number("Desktop columns", 1, 6),
      columnsTablet: number("Tablet columns (under 900px)", 1, 4),
      columnsMobile: number("Phone columns (under 640px)", 1, 3),
      minItemWidth: number("Minimum item width, px ('Fit as many')", 120, 600, 10),
      gap: number("Column gap (px)", 0, 120, 4),
      rowGap: number("Row gap (px)", 0, 120, 4),
      alignItems: select("Align items", [
        ["stretch", "Stretch to equal height"],
        ["start", "Top"],
        ["center", "Middle"],
        ["end", "Bottom"],
      ]),
      lines: onOff("Cell lines (line-art grid)"),
      ...commonFields,
    },
    defaultProps: { ...GRID, items: [] },
    // Hide the settings that don't apply to the chosen mode.
    resolveFields: (data, params) => {
      const fields = resolveCommon(data, params);
      const auto = data.props.mode === "auto";
      return {
        ...fields,
        columns: { ...fields.columns, visible: !auto },
        columnsTablet: { ...fields.columnsTablet, visible: !auto },
        columnsMobile: { ...fields.columnsMobile, visible: !auto },
        minItemWidth: { ...fields.minItemWidth, visible: auto },
      };
    },
    render: (p) => <Grid {...p} />,
  },

  Flex: {
    label: "Row · blocks side by side",
    inline: true,
    fields: {
      items: { type: "slot", label: "Items" },
      direction: radio("Arrange blocks", [
        ["row", "Side by side →"],
        ["column", "Stacked ↓"],
      ]),
      wrap: radio("When they don't fit", [
        ["wrap", "Move to a new line"],
        ["nowrap", "Squeeze onto one line"],
      ]),
      justify: select("Position along the row", [
        ["start", "Start"],
        ["center", "Center"],
        ["end", "End"],
        ["between", "Spread out, no space at the ends"],
        ["around", "Spread out, half space at the ends"],
        ["evenly", "Spread out evenly"],
      ]),
      align: select("Line up", [
        ["stretch", "Stretch to the same height"],
        ["start", "Top / start"],
        ["center", "Middle"],
        ["end", "Bottom / end"],
        ["baseline", "Along the text"],
      ]),
      gap: number("Space between blocks (px)", 0, 120, 4),
      stackOnMobile: onOff("Stack on phones"),
      ...commonFields,
    },
    defaultProps: { ...FLEX, items: [] },
    resolveFields: (data, params) => {
      const fields = resolveCommon(data, params);
      return { ...fields, wrap: { ...fields.wrap, visible: data.props.direction === "row" } };
    },
    render: (p) => <Flex {...p} />,
  },

  Card: {
    label: "Card · box around blocks",
    inline: true,
    fields: {
      content: { type: "slot", label: "Content", disallow: ["Section"] },
      variant: select("Style", [
        ["outline", "Outline"],
        ["surface", "Light grey"],
        ["dark", "Black"],
        ["image", "Photo with shade"],
        ["plain", "No background"],
      ]),
      image: imageField("Photo (for 'Photo with shade')"),
      shade: radio("Photo shade", SHADE),
      padding: radio("Padding", [
        ["s", "S"],
        ["m", "M"],
        ["l", "L"],
      ]),
      radius: radio("Corners", [
        ["square", "Page default"],
        ["soft", "Soft"],
        ["round", "Round"],
      ]),
      shadow: radio("Shadow", [
        ["none", "None"],
        ["soft", "Soft"],
      ]),
      hover: select("On hover", [
        ["none", "Nothing"],
        ["lift", "Lift"],
        ["shine", "Shine sweep"],
        ["zoom", "Zoom photo"],
      ]),
      align: radio("Align content", ALIGN2),
      justify: select("Vertical position", [
        ["start", "Top"],
        ["center", "Middle"],
        ["end", "Bottom"],
        ["between", "Spread out"],
      ]),
      gap: number("Space between blocks (px)", 0, 80, 2),
      minHeight: number("Minimum height (px, 0 = fit)", 0, 900, 10),
      href: text("Link the whole card to (optional)"),
      ...commonFields,
    },
    defaultProps: { ...CARD, content: [] },
    resolveFields: (data, params) => {
      const fields = resolveCommon(data, params);
      const photo = data.props.variant === "image";
      return {
        ...fields,
        image: { ...fields.image, visible: photo },
        shade: { ...fields.shade, visible: photo },
      };
    },
    render: (p) => <Card {...p} />,
  },

  Columns: {
    label: "Two columns · left and right",
    inline: true,
    fields: {
      left: { type: "slot", label: "Left column" },
      right: { type: "slot", label: "Right column" },
      ratio: select("Column widths", [
        ["1-1", "Half / half"],
        ["2-1", "Two thirds / one third"],
        ["1-2", "One third / two thirds"],
        ["3-1", "Three quarters / one quarter"],
        ["1-3", "One quarter / three quarters"],
      ]),
      gap: number("Gap (px)", 0, 160, 4),
      valign: select("Vertical align", [
        ["start", "Top"],
        ["center", "Middle"],
        ["end", "Bottom"],
        ["stretch", "Stretch"],
      ]),
      reverseOnMobile: onOff("Right column first on phones"),
      ...commonFields,
    },
    defaultProps: { ...COLUMNS, left: [], right: [] },
    resolveFields: resolveCommon,
    render: (p) => <Columns {...p} />,
  },

  Spacer: {
    label: "Spacer · empty space",
    inline: true,
    fields: {
      size: number("Height (% of page width)", 0, 30, 0.5),
      mobileSize: number("Height on phones (%)", 0, 40, 0.5),
      ...commonFields,
    },
    defaultProps: SPACER,
    resolveFields: resolveCommon,
    render: (p) => <Spacer {...p} />,
  },

  Divider: {
    label: "Divider · line",
    inline: true,
    fields: {
      style: select("Line", [
        ["line", "Solid"],
        ["dashed", "Dashed"],
        ["dots", "Dotted"],
        ["wave", "Wave (site motif)"],
      ]),
      label: text("Label in the middle (optional)"),
      width: radio("Width", [
        ["short", "Short"],
        ["content", "Content"],
        ["full", "Full bleed"],
      ]),
      spacing: radio("Space around", [
        ["s", "S"],
        ["m", "M"],
        ["l", "L"],
      ]),
      ...commonFields,
    },
    defaultProps: DIVIDER,
    resolveFields: resolveCommon,
    render: (p) => <Divider {...p} />,
  },
};
