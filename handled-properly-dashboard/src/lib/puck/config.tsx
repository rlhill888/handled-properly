import type { Config, Data } from "@puckeditor/core";
import "./field-types";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RevealBlocks from "@/components/RevealBlocks";
import {
  HeroSection,
  SplitSection,
  FeatureBandSection,
  StatementCardSection,
  NumberedCardsSection,
  ClosingCtaSection,
  type HeroProps,
  type SplitProps,
  type BandProps,
  type StatementProps,
  type NumberedCardsProps,
  type CtaProps,
} from "./sections/AboutSections";
import { layoutConfigs, type LayoutComponents } from "./registry/layout";
import { textConfigs, type TextComponents } from "./registry/text";
import { mediaConfigs, type MediaComponents } from "./registry/media";
import { actionConfigs, type ActionComponents } from "./registry/actions";
import { contentConfigs, type ContentComponents } from "./registry/content";
import { shopConfigs, type ShopComponents } from "./registry/shop";
import { radio, select } from "./registry/common";
import { cx, theme } from "./blocks/shared";
import styles from "./root.module.css";

// The single Puck config, shared by the editor (<Puck>, a
// Client Component) and the public pages (<Render> from
// @puckeditor/core/rsc, a Server Component). See
// docs/adr/0036-site-pages-built-with-puck.md.
//
// Rules that keep it working in both places (from Puck's server-components
// docs):
//   * no hooks in render functions; anything interactive (Navbar,
//     ScrollReveal, the image field) lives in its own "use client" file;
//   * render functions *call* those components (`(p) => <X {...p} />`)
//     rather than passing them in directly (`render: X`);
//   * no editor-only imports from @puckeditor/core here: only types;
//   * no client code in field definitions either. Image fields are a
//     registered field type, `{ type: "image" }` (see field-types.ts), and
//     the editor supplies the widget. Otherwise every public page would
//     download the editor.

const imageField = (label: string, emptyLabel?: string) => ({ type: "image" as const, label, emptyLabel });

const yesNo = [
  { label: "Show", value: true },
  { label: "Hide", value: false },
];

export type Components = {
  // About-page sections, now reusable on any page
  Hero: HeroProps;
  Split: SplitProps;
  FeatureBand: BandProps;
  StatementCard: StatementProps;
  NumberedCards: NumberedCardsProps;
  ClosingCta: CtaProps;
} & LayoutComponents &
  TextComponents &
  MediaComponents &
  ActionComponents &
  ContentComponents &
  ShopComponents;

export type RootProps = {
  title: string;
  description: string;
  showNavbar: boolean;
  showFooter: boolean;
  background?: "white" | "wash" | "black";
  texture?: "none" | "dots";
  corners?: "site" | "soft" | "round";
};

export const config: Config<Components, RootProps> = {
  // The component list, grouped by what each block is. Every component
  // must sit in a category: Puck lists any it can't find under "Other".
  categories: {
    // A Card is a container (a box you drag blocks into), so it sits
    // with the other containers rather than in a group of its own.
    layout: { title: "Layout", components: ["Section", "Grid", "Flex", "Columns", "Card", "Spacer", "Divider"] },
    text: { title: "Text", components: ["Heading", "Eyebrow", "RichText", "Quote", "TextMarquee"] },
    lists: { title: "Lists", components: ["List", "Pills", "Steps", "Faq"] },
    media: { title: "Media", components: ["Image", "Gallery", "Carousel", "Video", "LogoStrip"] },
    links: { title: "Links & buttons", components: ["Link", "Button", "ButtonGroup", "LinkList", "CtaBanner"] },
    events: { title: "Events & numbers", components: ["EventDetails", "Countdown", "Stats"] },
    // Read the categories and items from Website › Shop (ADR-0037).
    shop: { title: "Shop", components: ["ShopCategories", "ShopItems"] },
    // The /about sections stay registered so /about renders and its
    // existing sections can still be edited, moved, duplicated and
    // deleted, but `visible: false` keeps them out of the list, so they
    // can't be dragged onto a page.
    about: {
      title: "About page sections",
      components: ["Hero", "Split", "FeatureBand", "StatementCard", "NumberedCards", "ClosingCta"],
      visible: false,
    },
  },

  // Page-level settings, in Puck's "Page" panel. title/description feed
  // generateMetadata(). showNavbar/showFooter let one page type cover both
  // /about (Navbar + Footer) and a bio-link page like /about-and-connect,
  // which shows neither (ADR-0033).
  root: {
    fields: {
      title: { type: "text", label: "Page title (browser tab / SEO)" },
      description: { type: "textarea", label: "Meta description" },
      showNavbar: { type: "radio", label: "Site navbar", options: yesNo },
      showFooter: { type: "radio", label: "Site footer", options: yesNo },
      // Page-wide look. Blocks read the theme through CSS variables
      // (blocks/shared.module.css), so a black page turns every block's
      // text white without each block needing its own dark mode.
      background: select("Page background", [
        ["white", "White"],
        ["wash", "White, soft wash"],
        ["black", "Black"],
      ]),
      texture: radio("Background texture", [
        ["none", "None"],
        ["dots", "Drifting dot grid"],
      ]),
      corners: radio("Corners on cards, buttons and images", [
        ["site", "Site (2px)"],
        ["soft", "Soft (8px)"],
        ["round", "Round (16px)"],
      ]),
    },
    defaultProps: {
      title: "",
      description: "",
      showNavbar: true,
      showFooter: true,
      background: "white",
      texture: "none",
      corners: "site",
    },
    render: ({ children, puck, showNavbar, showFooter, background = "white", texture = "none", corners = "site" }) => (
      <>
        {showNavbar && <Navbar />}
        <main
          className={cx(
            styles.main,
            background === "black" ? theme.dark : theme.light,
            styles[`bg_${background}`],
            corners !== "site" && styles[`corners_${corners}`],
          )}
        >
          {texture === "dots" && <div className={styles.dots} aria-hidden="true" />}
          {children}
          {!puck?.isEditing && <RevealBlocks />}
        </main>
        {showFooter && <Footer />}
      </>
    ),
  },

  components: {
    // ------------------------------------------------ About sections
    Hero: {
      label: "Hero / introduction",
      inline: true,
      fields: {
        eyebrow: { type: "text", label: "Eyebrow", contentEditable: true },
        headline: { type: "textarea", label: "Headline (one line per row; last row is muted)" },
        intro: { type: "textarea", label: "Intro" },
        tagline: { type: "text", label: "Tagline", contentEditable: true },
        image: imageField("Photo", "Bundled /about/hero.png until you upload one"),
      },
      defaultProps: {
        eyebrow: "ABOUT US",
        headline: "Big moments.\nSmall details.\nHandled properly.",
        intro: "",
        tagline: "",
        image: null,
      },
      render: (props) => <HeroSection {...props} />,
    },

    Split: {
      label: "Image + text (Our Story / Who We Are / Our Vision)",
      inline: true,
      fields: {
        kicker: { type: "text", label: "Kicker", contentEditable: true },
        body: { type: "textarea", label: "Body (blank line between paragraphs)" },
        image: imageField("Image"),
        theme: {
          type: "radio",
          label: "Background",
          options: [
            { label: "Black", value: "dark" },
            { label: "White", value: "light" },
          ],
        },
        imageSide: {
          type: "radio",
          label: "Image side (desktop)",
          options: [
            { label: "Left", value: "left" },
            { label: "Right", value: "right" },
          ],
        },
        effect: {
          type: "radio",
          label: "Image effect",
          options: [
            { label: "None", value: "none" },
            { label: "Shine sweep", value: "shine" },
          ],
        },
        fallback: {
          type: "select",
          label: "When no image is uploaded",
          options: [
            { label: "Show text only", value: "none" },
            { label: "Bundled story photo", value: "story" },
            { label: "Dark placeholder box", value: "placeholder" },
          ],
        },
      },
      defaultProps: {
        kicker: "SECTION",
        body: "Write a paragraph here.\n\nLeave a blank line to start another.",
        image: null,
        theme: "dark",
        imageSide: "left",
        effect: "none",
        fallback: "placeholder",
      },
      render: (props) => <SplitSection {...props} />,
    },

    FeatureBand: {
      label: "Feature band (What We Do)",
      inline: true,
      fields: {
        kicker: { type: "text", label: "Kicker", contentEditable: true },
        body: { type: "textarea", label: "Body (blank line between paragraphs)" },
        image: imageField("Image (optional)"),
      },
      defaultProps: { kicker: "WHAT WE DO", body: "Describe it here.", image: null },
      render: (props) => <FeatureBandSection {...props} />,
    },

    StatementCard: {
      label: "Statement card (Our Mission)",
      inline: true,
      fields: {
        kicker: { type: "text", label: "Kicker", contentEditable: true },
        body: { type: "textarea", label: "Body" },
        image: imageField("Background photo", "Dark gradient until you upload one"),
      },
      defaultProps: { kicker: "OUR MISSION", body: "One bold statement.", image: null },
      render: (props) => <StatementCardSection {...props} />,
    },

    NumberedCards: {
      label: "Numbered cards (Our Values)",
      inline: true,
      fields: {
        kicker: { type: "text", label: "Kicker", contentEditable: true },
        image: imageField("Banner photo (optional)"),
        items: {
          type: "array",
          label: "Cards",
          arrayFields: {
            title: { type: "text", label: "Title" },
            description: { type: "textarea", label: "Description" },
          },
          defaultItemProps: { title: "New value", description: "A short explanation." },
          getItemSummary: (item, i) => item.title || `Card ${(i ?? 0) + 1}`,
        },
      },
      defaultProps: { kicker: "OUR VALUES", image: null, items: [] },
      render: (props) => <NumberedCardsSection {...props} />,
    },

    ClosingCta: {
      label: "Closing CTA",
      inline: true,
      fields: {
        heading: { type: "text", label: "Heading", contentEditable: true },
        buttonText: { type: "text", label: "Button text", contentEditable: true },
        buttonHref: { type: "text", label: "Button link" },
      },
      defaultProps: { heading: "Ready to plan your event?", buttonText: "Plan Your Event", buttonHref: "/get-started" },
      render: (props) => <ClosingCtaSection {...props} />,
    },


    // ------------------------------------------------ General blocks
    ...layoutConfigs,
    ...textConfigs,
    ...mediaConfigs,
    ...actionConfigs,
    ...contentConfigs,
    ...shopConfigs,
  },
};

// The stored page document (site_pages.draft / .published).
export type PageData = Data<Components, RootProps>;

export const COMPONENT_TYPES = Object.keys(config.components) as (keyof Components)[];
