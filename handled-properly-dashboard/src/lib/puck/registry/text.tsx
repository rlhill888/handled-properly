import type { Config } from "@puckeditor/core";
import {
  Heading,
  EyebrowBlock,
  RichTextBlock,
  Quote,
  List,
  Pills,
  TextMarquee,
  type HeadingFields,
  type EyebrowFields,
  type RichTextFields,
  type QuoteFields,
  type ListFields,
  type PillsFields,
  type MarqueeFields,
} from "../blocks/text";
import { ALIGN3, commonFields, imageField, onOff, radio, resolveCommon, select, text, textarea, type D } from "./common";
import { EYEBROW, HEADING, LIST, MARQUEE, PILLS, QUOTE, RICHTEXT } from "./defaults";

// Puck config for the text blocks.

export type TextComponents = {
  Heading: D<HeadingFields>;
  Eyebrow: D<EyebrowFields>;
  RichText: D<RichTextFields>;
  Quote: D<QuoteFields>;
  List: D<ListFields>;
  Pills: D<PillsFields>;
  TextMarquee: D<MarqueeFields>;
};

export const textConfigs: Config<TextComponents>["components"] = {
  Heading: {
    inline: true,
    fields: {
      eyebrow: text("Eyebrow above (optional)", true),
      eyebrowLine: onOff("Eyebrow rule"),
      text: text("Heading", true),
      mutedText: text("Muted second line (optional)", true),
      level: select("Heading level (for structure, not size)", [
        ["h1", "H1 · page title, once per page"],
        ["h2", "H2 · section"],
        ["h3", "H3 · sub-section"],
        ["h4", "H4"],
      ]),
      size: select("Size", [
        ["xxl", "Display"],
        ["xl", "Extra large"],
        ["l", "Large"],
        ["m", "Medium"],
        ["s", "Small"],
      ]),
      align: radio("Align", ALIGN3),
      maxWidth: radio("Line length", [
        ["none", "Full"],
        ["narrow", "Short lines"],
      ]),
      ...commonFields,
    },
    defaultProps: HEADING,
    resolveFields: (data, params) => {
      const fields = resolveCommon(data, params);
      return { ...fields, eyebrowLine: { ...fields.eyebrowLine, visible: Boolean(data.props.eyebrow) } };
    },
    render: (p) => <Heading {...p} />,
  },

  Eyebrow: {
    label: "Eyebrow / label",
    inline: true,
    fields: {
      text: text("Text", true),
      line: onOff("Leading rule"),
      align: radio("Align", ALIGN3),
      ...commonFields,
    },
    defaultProps: EYEBROW,
    resolveFields: resolveCommon,
    render: (p) => <EyebrowBlock {...p} />,
  },

  RichText: {
    label: "Rich text",
    inline: true,
    fields: {
      body: { type: "richtext", label: "Text", contentEditable: true },
      size: radio("Size", [
        ["s", "Small"],
        ["m", "Body"],
        ["l", "Lead"],
      ]),
      tone: radio("Colour", [
        ["default", "Full"],
        ["muted", "Muted"],
      ]),
      maxWidth: radio("Line length", [
        ["narrow", "Reading · 640px"],
        ["medium", "Medium · 820px"],
        ["full", "Full"],
      ]),
      align: radio("Align", ALIGN3),
      columns: radio("Columns (desktop)", [
        [1, "One"],
        [2, "Two"],
      ]),
      ...commonFields,
    },
    defaultProps: RICHTEXT,
    resolveFields: resolveCommon,
    render: (p) => <RichTextBlock {...p} />,
  },

  Quote: {
    label: "Quote / testimonial",
    inline: true,
    fields: {
      quote: textarea("Quote (a client's real words)", true),
      name: text("Name", true),
      role: text("Event or role", true),
      image: imageField("Photo (optional)"),
      style: radio("Style", [
        ["statement", "Big quote mark"],
        ["card", "Card"],
        ["rule", "Side rule"],
      ]),
      size: radio("Size", [
        ["m", "Medium"],
        ["l", "Large"],
      ]),
      align: radio("Align", ALIGN3),
      ...commonFields,
    },
    defaultProps: QUOTE,
    resolveFields: resolveCommon,
    render: (p) => <Quote {...p} />,
  },

  List: {
    label: "List / checklist",
    inline: true,
    fields: {
      items: {
        type: "array",
        label: "Items",
        arrayFields: { text: text("Text"), detail: textarea("Detail (optional)") },
        defaultItemProps: (i: number) => ({ text: `Item ${i + 1}`, detail: "" }),
        getItemSummary: (item, i) => item.text || `Item ${(i ?? 0) + 1}`,
      },
      marker: select("Marker", [
        ["check", "✓ Check"],
        ["arrow", "→ Arrow"],
        ["dash", "— Dash"],
        ["dot", "• Dot"],
        ["number", "01 Numbers"],
        ["none", "None"],
      ]),
      columns: radio("Columns", [
        [1, "1"],
        [2, "2"],
        [3, "3"],
      ]),
      dividers: onOff("Lines between items"),
      size: radio("Size", [
        ["s", "S"],
        ["m", "M"],
        ["l", "L"],
      ]),
      ...commonFields,
    },
    defaultProps: LIST,
    resolveFields: resolveCommon,
    render: (p) => <List {...p} />,
  },

  Pills: {
    label: "Pills / tags",
    inline: true,
    fields: {
      items: {
        type: "array",
        label: "Pills",
        arrayFields: { label: text("Label") },
        defaultItemProps: (i: number) => ({ label: `Item ${i + 1}` }),
        getItemSummary: (item, i) => item.label || `Item ${(i ?? 0) + 1}`,
      },
      variant: radio("Style", [
        ["outline", "Outline"],
        ["solid", "Solid"],
        ["subtle", "Grey"],
      ]),
      size: radio("Size", [
        ["s", "S"],
        ["m", "M"],
      ]),
      fill: onOff("Stretch to fill the row"),
      align: radio("Align", ALIGN3),
      ...commonFields,
    },
    defaultProps: PILLS,
    resolveFields: resolveCommon,
    render: (p) => <Pills {...p} />,
  },

  TextMarquee: {
    label: "Scrolling text band",
    inline: true,
    fields: {
      items: {
        type: "array",
        label: "Words / phrases",
        arrayFields: { text: text("Text") },
        defaultItemProps: (i: number) => ({ text: `Item ${i + 1}` }),
        getItemSummary: (item, i) => item.text || `Item ${(i ?? 0) + 1}`,
        min: 1,
      },
      separator: radio("Between items", [
        ["dot", "•"],
        ["slash", "/"],
        ["star", "✦"],
        ["line", "—"],
      ]),
      size: select("Size", [
        ["s", "Small caps label"],
        ["m", "Medium"],
        ["l", "Large"],
        ["xl", "Huge"],
      ]),
      outline: onOff("Outlined letters"),
      speed: radio("Speed", [
        ["slow", "Slow"],
        ["normal", "Normal"],
        ["fast", "Fast"],
      ]),
      direction: radio("Direction", [
        ["left", "← Left"],
        ["right", "Right →"],
      ]),
      rules: onOff("Lines above and below"),
      ...commonFields,
    },
    defaultProps: MARQUEE,
    resolveFields: resolveCommon,
    render: (p) => <TextMarquee {...p} />,
  },
};
