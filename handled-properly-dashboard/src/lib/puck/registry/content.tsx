import type { Config } from "@puckeditor/core";
import {
  Steps,
  Faq,
  Stats,
  EventDetails,
  type StepsFields,
  type FaqFields,
  type StatsFields,
  type EventDetailsFields,
} from "../blocks/content";
import { Countdown, type CountdownFields } from "../blocks/countdown";
import { ALIGN2, commonFields, imageField, onOff, radio, resolveCommon, select, text, textarea, type D } from "./common";
import { COUNTDOWN, EVENT, FAQ, STATS, STEPS } from "./defaults";

// Puck config for the content blocks (steps, FAQ, numbers, events).
// The component list groups them by type; see categories in config.tsx.

export type ContentComponents = {
  Steps: D<StepsFields>;
  Faq: D<FaqFields>;
  Stats: D<StatsFields>;
  EventDetails: D<EventDetailsFields>;
  Countdown: D<CountdownFields>;
};

const COLS = [
  [2, "2"],
  [3, "3"],
  [4, "4"],
] as const;

export const contentConfigs: Config<ContentComponents>["components"] = {
  Steps: {
    label: "Steps / process",
    inline: true,
    fields: {
      items: {
        type: "array",
        label: "Steps",
        arrayFields: { title: text("Title"), text: textarea("Text") },
        defaultItemProps: (i: number) => ({ title: `Item ${i + 1}`, text: "Example text." }),
        getItemSummary: (item, i) => item.title || `Step ${(i ?? 0) + 1}`,
        max: 6,
      },
      layout: radio("Layout", [
        ["row", "Across"],
        ["timeline", "Timeline"],
      ]),
      label: radio("Label", [
        ["step", "STEP 01"],
        ["number", "01"],
        ["none", "None"],
      ]),
      progress: onOff("Progress bars (across)"),
      ...commonFields,
    },
    defaultProps: STEPS,
    resolveFields: (data, params) => {
      const fields = resolveCommon(data, params);
      return { ...fields, progress: { ...fields.progress, visible: data.props.layout === "row" } };
    },
    render: (p) => <Steps {...p} />,
  },

  Faq: {
    label: "FAQ / accordion",
    inline: true,
    fields: {
      items: {
        type: "array",
        label: "Questions",
        arrayFields: { question: text("Question"), answer: textarea("Answer (blank line between paragraphs)") },
        defaultItemProps: (i: number) => ({ question: `Question ${i + 1}`, answer: "Example answer." }),
        getItemSummary: (item, i) => item.question || `Question ${(i ?? 0) + 1}`,
      },
      look: radio("Style", [
        ["divided", "Lines"],
        ["cards", "Boxes"],
      ]),
      icon: radio("Icon", [
        ["plus", "+"],
        ["chevron", "⌄"],
      ]),
      openFirst: onOff("First one open"),
      columns: radio("Columns (desktop)", [
        [1, "1"],
        [2, "2"],
      ]),
      ...commonFields,
    },
    defaultProps: FAQ,
    resolveFields: resolveCommon,
    render: (p) => <Faq {...p} />,
  },

  Stats: {
    label: "Numbers / stats",
    inline: true,
    fields: {
      items: {
        type: "array",
        label: "Numbers (real figures only)",
        arrayFields: { value: text("Number"), label: text("Label"), detail: text("Detail (optional)") },
        defaultItemProps: (i: number) => ({ value: "00", label: `Item ${i + 1}`, detail: "" }),
        getItemSummary: (item, i) => (item.label ? `${item.value} ${item.label}` : `Number ${(i ?? 0) + 1}`),
        max: 6,
      },
      columns: radio("Columns", COLS),
      look: radio("Style", [
        ["plain", "Plain"],
        ["divided", "Lines between"],
        ["cards", "Boxes"],
      ]),
      size: radio("Size", [
        ["m", "M"],
        ["l", "L"],
      ]),
      align: radio("Align", ALIGN2),
      ...commonFields,
    },
    defaultProps: STATS,
    resolveFields: resolveCommon,
    render: (p) => <Stats {...p} />,
  },

  EventDetails: {
    label: "Event details card",
    inline: true,
    fields: {
      title: text("Event name", true),
      date: text("Date (YYYY-MM-DD)"),
      time: text("Time (e.g. 7:00 PM)"),
      location: text("Location"),
      description: textarea("Description", true),
      image: imageField("Photo"),
      primaryLabel: text("Main button"),
      primaryHref: text("Main button link"),
      secondaryLabel: text("Second button (optional)"),
      secondaryHref: text("Second button link"),
      theme: radio("Theme", [
        ["dark", "Black"],
        ["light", "White"],
      ]),
      layout: radio("Photo", [
        ["side", "Beside"],
        ["top", "Above"],
        ["none", "No photo"],
      ]),
      ...commonFields,
    },
    defaultProps: EVENT,
    resolveFields: (data, params) => {
      const fields = resolveCommon(data, params);
      return { ...fields, image: { ...fields.image, visible: data.props.layout !== "none" } };
    },
    render: (p) => <EventDetails {...p} />,
  },

  Countdown: {
    inline: true,
    fields: {
      label: text("Label above", true),
      date: text("Date (YYYY-MM-DD)"),
      time: text("Time (24h, e.g. 19:00)"),
      timeZone: select("Time zone of that date and time", [
        ["America/New_York", "Eastern (New York)"],
        ["America/Chicago", "Central (Chicago)"],
        ["America/Denver", "Mountain (Denver)"],
        ["America/Los_Angeles", "Pacific (Los Angeles)"],
        ["Europe/London", "London"],
        ["Europe/Paris", "Paris"],
        ["UTC", "UTC"],
      ]),
      units: radio("Show", [
        ["dhms", "Days to seconds"],
        ["dhm", "Days, hours, minutes"],
        ["d", "Days only"],
      ]),
      finishedText: text("When it reaches zero, show"),
      look: radio("Style", [
        ["plain", "Plain"],
        ["boxed", "Boxes"],
        ["dark", "Black panel"],
      ]),
      size: radio("Size", [
        ["m", "M"],
        ["l", "L"],
      ]),
      align: radio("Align", ALIGN2),
      ...commonFields,
    },
    defaultProps: COUNTDOWN,
    resolveFields: resolveCommon,
    render: (p) => <Countdown {...p} />,
  },
};
