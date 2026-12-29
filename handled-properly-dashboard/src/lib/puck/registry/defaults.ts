import type { SectionFields, GridFields, FlexFields, CardFields, ColumnsFields, SpacerFields, DividerFields } from "../blocks/layout";
import type { HeadingFields, EyebrowFields, RichTextFields, QuoteFields, ListFields, PillsFields, MarqueeFields } from "../blocks/text";
import type { ImageFields, GalleryFields, VideoFields, LogoStripFields } from "../blocks/media";
import type { CarouselFields } from "../blocks/carousel";
import type { ButtonFields, ButtonGroupFields, CtaBannerFields, LinkFields, LinkListFields } from "../blocks/actions";
import type { StepsFields, FaqFields, StatsFields, EventDetailsFields } from "../blocks/content";
import type { CountdownFields } from "../blocks/countdown";
import { commonDefaults, type D } from "./common";

// What each block looks like when it's first dragged in.
//
// Every example is generic ("Item 1", "Heading", "Example text.") so
// nothing reads as real content the admin has to hunt down and replace
// (and nothing invented reaches a live page, ADR-0031). Images start
// empty, links start as "#", and layout containers start empty: the
// admin drags blocks into them.

const c = commonDefaults;

/** `n` numbered examples: items(3, (i) => ({ text: `Item ${i}` })). */
export const items = <T,>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, k) => make(k + 1));

export const SECTION: D<SectionFields> = {
  background: "wash",
  image: null,
  shade: "medium",
  paddingY: "l",
  width: "default",
  align: "left",
  minHeight: "auto",
  valign: "center",
  gap: 24,
  reveal: "on",
  ...c,
};

export const GRID: D<GridFields> = {
  mode: "fixed",
  columns: 3,
  columnsTablet: 2,
  columnsMobile: 1,
  minItemWidth: 260,
  gap: 24,
  rowGap: 24,
  alignItems: "stretch",
  lines: "off",
  ...c,
};

export const FLEX: D<FlexFields> = {
  direction: "row",
  wrap: "wrap",
  justify: "start",
  align: "center",
  gap: 16,
  stackOnMobile: "off",
  ...c,
};

export const CARD: D<CardFields> = {
  variant: "outline",
  image: null,
  shade: "medium",
  padding: "m",
  radius: "square",
  shadow: "none",
  hover: "none",
  align: "left",
  justify: "start",
  gap: 14,
  minHeight: 0,
  href: "",
  ...c,
};

export const COLUMNS: D<ColumnsFields> = { ratio: "1-1", gap: 40, valign: "start", reverseOnMobile: "off", ...c };
export const SPACER: D<SpacerFields> = { size: 4, mobileSize: 8, ...c };
export const DIVIDER: D<DividerFields> = { style: "line", label: "", width: "content", spacing: "m", ...c };

export const HEADING: D<HeadingFields> = {
  eyebrow: "",
  eyebrowLine: "on",
  text: "Heading",
  mutedText: "",
  level: "h2",
  size: "l",
  align: "left",
  maxWidth: "none",
  ...c,
};

export const EYEBROW: D<EyebrowFields> = { text: "LABEL", line: "on", align: "left", ...c };

export const RICHTEXT: D<RichTextFields> = {
  body: "<p>Example text.</p>",
  size: "m",
  tone: "default",
  maxWidth: "narrow",
  align: "left",
  columns: 1,
  ...c,
};

export const QUOTE: D<QuoteFields> = {
  quote: "",
  name: "Name",
  role: "Role",
  image: null,
  style: "statement",
  size: "l",
  align: "left",
  ...c,
};

export const LIST: D<ListFields> = {
  items: items(3, (i) => ({ text: `Item ${i}`, detail: "" })),
  marker: "check",
  columns: 1,
  dividers: "off",
  size: "m",
  ...c,
};

export const PILLS: D<PillsFields> = {
  items: items(4, (i) => ({ label: `Item ${i}` })),
  variant: "outline",
  size: "m",
  fill: "off",
  align: "left",
  ...c,
};

export const MARQUEE: D<MarqueeFields> = {
  items: items(4, (i) => ({ text: `Item ${i}` })),
  separator: "dot",
  size: "l",
  outline: "off",
  speed: "normal",
  direction: "left",
  rules: "on",
  ...c,
};

export const IMAGE: D<ImageFields> = {
  image: null,
  alt: "",
  caption: "",
  aspect: "auto",
  fit: "cover",
  radius: "square",
  grayscale: "off",
  effect: "none",
  width: "content",
  href: "",
  ...c,
};

export const GALLERY: D<GalleryFields> = {
  images: items(3, () => ({ image: null, alt: "" })),
  layout: "grid",
  columns: 3,
  aspect: "4-3",
  gap: 12,
  grayscale: "hover",
  radius: "square",
  ...c,
};

// Empty slides show as numbered tiles in the editor and are left out of
// the live page until they have a photo.
const slide = (n: number) => ({ image: null, alt: "", title: `Slide ${n}`, detail: "Example text", href: "" });

export const CAROUSEL: D<CarouselFields> = {
  slides: items(5, slide),
  look: "regular",
  perView: 3,
  aspect: "3-4",
  caption: "below",
  indicator: "count",
  autoplay: "on",
  interval: 5,
  loop: "on",
  slant: "m",
  tileSize: "m",
  speed: "normal",
  expand: "on",
  grayscale: "off",
  sheen: "on",
  bleed: "off",
  ...c,
};

export const VIDEO: D<VideoFields> = { url: "", title: "", aspect: "16-9", caption: "", width: "narrow", ...c };

export const LOGOS: D<LogoStripFields> = {
  logos: items(4, (i) => ({ image: null, name: `Logo ${i}`, href: "" })),
  mode: "row",
  size: "m",
  grayscale: "on",
  ...c,
};

export const BUTTON: D<ButtonFields> = {
  label: "Button",
  href: "#",
  variant: "solid",
  size: "m",
  icon: "up-right",
  sheen: "off",
  align: "left",
  fullWidth: "off",
  newTab: "off",
  ...c,
};

export const LINK: D<LinkFields> = {
  label: "Link",
  href: "#",
  look: "arrow",
  caps: "on",
  size: "m",
  tone: "default",
  icon: "up-right",
  align: "left",
  newTab: "off",
  ...c,
};

export const BUTTON_GROUP: D<ButtonGroupFields> = {
  buttons: [
    { label: "Button 1", href: "#", style: "solid" },
    { label: "Button 2", href: "#", style: "outline" },
  ],
  size: "m",
  align: "left",
  sheen: "on",
  stackOnMobile: "on",
  ...c,
};

export const CTA: D<CtaBannerFields> = {
  eyebrow: "LABEL",
  heading: "Heading",
  text: "",
  buttons: [{ label: "Button", href: "#", style: "solid" }],
  background: "wave",
  image: null,
  layout: "stacked",
  align: "center",
  size: "l",
  ...c,
};

export const LINKS: D<LinkListFields> = {
  links: items(3, (i) => ({ label: `Link ${i}`, detail: "", href: "#" })),
  style: "rows",
  align: "left",
  newTab: "off",
  ...c,
};

export const STEPS: D<StepsFields> = {
  items: items(3, (i) => ({ title: `Item ${i}`, text: "Example text." })),
  layout: "row",
  label: "step",
  progress: "on",
  ...c,
};

export const FAQ: D<FaqFields> = {
  items: items(3, (i) => ({ question: `Question ${i}`, answer: "Example answer." })),
  look: "divided",
  icon: "plus",
  openFirst: "off",
  columns: 1,
  ...c,
};

export const STATS: D<StatsFields> = {
  items: items(3, (i) => ({ value: "00", label: `Item ${i}`, detail: "" })),
  columns: 3,
  look: "divided",
  size: "l",
  align: "left",
  ...c,
};

export const EVENT: D<EventDetailsFields> = {
  title: "Event title",
  date: "2027-06-12",
  time: "7:00 PM",
  location: "Location",
  description: "",
  image: null,
  primaryLabel: "Button 1",
  primaryHref: "#",
  secondaryLabel: "Button 2",
  secondaryHref: "#",
  theme: "dark",
  layout: "side",
  ...c,
};

export const COUNTDOWN: D<CountdownFields> = {
  label: "LABEL",
  date: "2027-06-12",
  time: "19:00",
  timeZone: "America/New_York",
  units: "dhms",
  finishedText: "Finished",
  look: "plain",
  size: "l",
  align: "center",
  ...c,
};
