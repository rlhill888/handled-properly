import type { Config } from "@puckeditor/core";
import {
  ButtonBlock,
  ButtonGroup,
  LinkBlock,
  CtaBanner,
  LinkList,
  type ButtonFields,
  type ButtonGroupFields,
  type LinkFields,
  type CtaBannerFields,
  type LinkListFields,
} from "../blocks/actions";
import { ALIGN2, ALIGN3, BUTTON_STYLES, commonFields, imageField, onOff, radio, resolveCommon, select, text, textarea, type D } from "./common";
import { BUTTON, BUTTON_GROUP, CTA, LINK, LINKS } from "./defaults";

// Puck config for buttons and calls to action.

export type ActionComponents = {
  Link: D<LinkFields>;
  Button: D<ButtonFields>;
  ButtonGroup: D<ButtonGroupFields>;
  CtaBanner: D<CtaBannerFields>;
  LinkList: D<LinkListFields>;
};

const buttonsArray = (label: string, max: number) => ({
  type: "array" as const,
  label,
  max,
  arrayFields: {
    label: text("Label"),
    href: text("Link"),
    style: radio("Style", BUTTON_STYLES),
  },
  defaultItemProps: (i: number) => ({ label: `Button ${i + 1}`, href: "#", style: "outline" as const }),
  getItemSummary: (item: { label: string }, i?: number) => item.label || `Button ${(i ?? 0) + 1}`,
});

const SIZE = [
  ["s", "S"],
  ["m", "M"],
  ["l", "L"],
] as const;

export const actionConfigs: Config<ActionComponents>["components"] = {
  Link: {
    inline: true,
    fields: {
      label: text("Text", true),
      href: text("Link"),
      look: select("Style", [
        ["arrow", "Arrow · Learn more ↗"],
        ["underline", "Underlined"],
        ["slide", "Underline on hover"],
        ["nav", "Navbar style (muted, dot on hover)"],
        ["circle", "Circled arrow"],
      ]),
      caps: onOff("Uppercase"),
      size: radio("Size", SIZE),
      tone: radio("Colour", [
        ["default", "Full"],
        ["muted", "Muted"],
      ]),
      icon: radio("Arrow", [
        ["up-right", "↗"],
        ["right", "→"],
        ["none", "None"],
      ]),
      align: radio("Align", ALIGN3),
      newTab: onOff("Open in a new tab"),
      ...commonFields,
    },
    defaultProps: LINK,
    resolveFields: (data, params) => {
      const fields = resolveCommon(data, params);
      const nav = data.props.look === "nav";
      return { ...fields, caps: { ...fields.caps, visible: !nav }, icon: { ...fields.icon, visible: !nav } };
    },
    render: (p) => <LinkBlock {...p} />,
  },

  Button: {
    inline: true,
    fields: {
      label: text("Label", true),
      href: text("Link"),
      variant: radio("Style", BUTTON_STYLES),
      size: radio("Size", SIZE),
      icon: radio("Arrow", [
        ["up-right", "↗"],
        ["right", "→"],
        ["none", "None"],
      ]),
      sheen: onOff("Sheen (solid only)"),
      align: radio("Align", ALIGN3),
      fullWidth: onOff("Full width"),
      newTab: onOff("Open in a new tab"),
      ...commonFields,
    },
    defaultProps: BUTTON,
    resolveFields: (data, params) => {
      const fields = resolveCommon(data, params);
      const v = data.props.variant;
      return { ...fields, sheen: { ...fields.sheen, visible: v === "solid" || v === "dark" } };
    },
    render: (p) => <ButtonBlock {...p} />,
  },

  ButtonGroup: {
    label: "Button group",
    inline: true,
    fields: {
      buttons: buttonsArray("Buttons", 4),
      size: radio("Size", SIZE),
      align: radio("Align", ALIGN3),
      sheen: onOff("Sheen on the first button"),
      stackOnMobile: onOff("Full-width stack on phones"),
      ...commonFields,
    },
    defaultProps: BUTTON_GROUP,
    resolveFields: resolveCommon,
    render: (p) => <ButtonGroup {...p} />,
  },

  CtaBanner: {
    label: "Call-to-action banner",
    inline: true,
    fields: {
      eyebrow: text("Eyebrow", true),
      heading: text("Heading", true),
      text: textarea("Text (optional)", true),
      buttons: buttonsArray("Buttons", 2),
      background: select("Background", [
        ["wave", "Black with wave lines"],
        ["sparkles", "Black with sparkles"],
        ["black", "Black"],
        ["image", "Photo with shade"],
        ["wash", "Soft white"],
        ["outline", "Outline"],
      ]),
      image: imageField("Background photo"),
      layout: radio("Layout", [
        ["stacked", "Stacked"],
        ["inline", "Text left, buttons right"],
      ]),
      align: radio("Align (stacked)", ALIGN2),
      size: radio("Size", [
        ["m", "Compact"],
        ["l", "Tall"],
      ]),
      ...commonFields,
    },
    defaultProps: CTA,
    resolveFields: (data, params) => {
      const fields = resolveCommon(data, params);
      return {
        ...fields,
        image: { ...fields.image, visible: data.props.background === "image" },
        align: { ...fields.align, visible: data.props.layout === "stacked" },
      };
    },
    render: (p) => <CtaBanner {...p} />,
  },

  LinkList: {
    label: "Link list (link in bio)",
    inline: true,
    fields: {
      links: {
        type: "array",
        label: "Links",
        arrayFields: { label: text("Label"), detail: text("Detail (optional)"), href: text("Link") },
        defaultItemProps: (i: number) => ({ label: `Link ${i + 1}`, detail: "", href: "#" }),
        getItemSummary: (item, i) => item.label || `Link ${(i ?? 0) + 1}`,
      },
      style: radio("Style", [
        ["rows", "Rows"],
        ["cards", "Boxes"],
        ["pills", "Pills"],
      ]),
      align: radio("Align (pills)", ALIGN3),
      newTab: onOff("Open in a new tab"),
      ...commonFields,
    },
    defaultProps: LINKS,
    resolveFields: (data, params) => {
      const fields = resolveCommon(data, params);
      return { ...fields, align: { ...fields.align, visible: data.props.style === "pills" } };
    },
    render: (p) => <LinkList {...p} />,
  },
};
