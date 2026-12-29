import type { Config } from "@puckeditor/core";
import {
  ImageBlock,
  Gallery,
  Video,
  LogoStrip,
  type ImageFields,
  type GalleryFields,
  type VideoFields,
  type LogoStripFields,
} from "../blocks/media";
import { Carousel, type CarouselFields } from "../blocks/carousel";
import { ASPECTS, commonFields, GRAYSCALE, imageField, number, onOff, radio, resolveCommon, select, text, type D } from "./common";
import { CAROUSEL, GALLERY, IMAGE, LOGOS, VIDEO } from "./defaults";

// Puck config for the media blocks.

export type MediaComponents = {
  Image: D<ImageFields>;
  Gallery: D<GalleryFields>;
  Carousel: D<CarouselFields>;
  Video: D<VideoFields>;
  LogoStrip: D<LogoStripFields>;
};

const RADIUS = [
  ["square", "Page default"],
  ["soft", "Soft"],
  ["round", "Round"],
  ["circle", "Circle"],
] as const;

export const mediaConfigs: Config<MediaComponents>["components"] = {
  Image: {
    inline: true,
    fields: {
      image: imageField("Image"),
      alt: text("Alt text (describe it for screen readers)"),
      caption: text("Caption (optional)"),
      aspect: select("Crop", ASPECTS),
      fit: radio("Fit", [
        ["cover", "Fill the crop"],
        ["contain", "Show it all"],
      ]),
      radius: radio("Corners", RADIUS),
      grayscale: select("Colour", GRAYSCALE),
      effect: radio("Effect", [
        ["none", "None"],
        ["shine", "Shine sweep"],
        ["zoom", "Zoom on hover"],
      ]),
      width: radio("Width", [
        ["content", "Content"],
        ["wide", "Full bleed"],
      ]),
      href: text("Link (optional)"),
      ...commonFields,
    },
    defaultProps: IMAGE,
    resolveFields: (data, params) => {
      const fields = resolveCommon(data, params);
      return { ...fields, fit: { ...fields.fit, visible: data.props.aspect !== "auto" } };
    },
    render: (p) => <ImageBlock {...p} />,
  },

  Gallery: {
    inline: true,
    fields: {
      images: {
        type: "array",
        label: "Images",
        arrayFields: { image: imageField("Image"), alt: text("Alt text") },
        defaultItemProps: { image: null, alt: "" },
        getItemSummary: (item, i) => item.alt || (item.image ? `Image ${(i ?? 0) + 1}` : `Image ${(i ?? 0) + 1} (empty)`),
      },
      layout: radio("Layout", [
        ["grid", "Grid"],
        ["masonry", "Masonry"],
        ["strip", "Swipe strip"],
      ]),
      columns: radio("Columns", [
        [2, "2"],
        [3, "3"],
        [4, "4"],
        [5, "5"],
      ]),
      aspect: select("Crop (grid and strip)", ASPECTS),
      gap: number("Gap (px)", 0, 48, 2),
      grayscale: select("Colour", GRAYSCALE),
      radius: radio("Corners", RADIUS),
      ...commonFields,
    },
    defaultProps: GALLERY,
    resolveFields: (data, params) => {
      const fields = resolveCommon(data, params);
      return { ...fields, aspect: { ...fields.aspect, visible: data.props.layout !== "masonry" } };
    },
    render: (p) => <Gallery {...p} />,
  },

  Carousel: {
    inline: true,
    fields: {
      look: radio("Style", [
        ["regular", "Regular"],
        ["rhombus", "Rhombus"],
      ]),
      slides: {
        type: "array",
        label: "Slides",
        arrayFields: {
          image: imageField("Photo"),
          alt: text("Alt text"),
          title: text("Title (optional)"),
          detail: text("Detail line (optional)"),
          href: text("Link (optional)"),
        },
        defaultItemProps: (i: number) => ({ image: null, alt: "", title: `Slide ${i + 1}`, detail: "Example text", href: "" }),
        getItemSummary: (item, i) => item.title || `Slide ${(i ?? 0) + 1}`,
        min: 1,
      },
      // Regular
      perView: radio("Slides in view (desktop)", [
        [1, "1"],
        [2, "2"],
        [3, "3"],
        [4, "4"],
      ]),
      aspect: radio("Photo shape", [
        ["16-9", "16:9"],
        ["4-3", "4:3"],
        ["1-1", "Square"],
        ["3-4", "Portrait"],
      ]),
      caption: radio("Titles", [
        ["below", "Below photo"],
        ["over", "On the photo"],
        ["none", "Hide"],
      ]),
      indicator: radio("Position indicator", [
        ["count", "01 / 05"],
        ["bars", "Bars"],
        ["none", "None"],
      ]),
      autoplay: onOff("Advance by itself (paused while editing)"),
      interval: number("Seconds per slide", 2, 20, 0.5),
      loop: onOff("Loop back to the start"),
      // Rhombus
      slant: radio("Slant", [
        ["s", "Subtle"],
        ["m", "Site default"],
        ["l", "Steep"],
      ]),
      tileSize: radio("Tile size", [
        ["s", "S"],
        ["m", "M"],
        ["l", "L"],
      ]),
      speed: radio("Drift speed", [
        ["slow", "Slow"],
        ["normal", "Normal"],
        ["fast", "Fast"],
      ]),
      expand: onOff("Tap a tile to open it larger"),
      // Both
      grayscale: select("Colour", GRAYSCALE),
      sheen: onOff("Sheen on photos"),
      bleed: onOff("Full bleed (edge to edge)"),
      ...commonFields,
    },
    defaultProps: CAROUSEL,
    // Show only the settings for the chosen style.
    resolveFields: (data, params) => {
      const fields = resolveCommon(data, params);
      const rh = data.props.look === "rhombus";
      const only = <F extends { visible?: boolean }>(f: F, show: boolean) => ({ ...f, visible: show });
      return {
        ...fields,
        perView: only(fields.perView, !rh),
        aspect: only(fields.aspect, !rh),
        caption: only(fields.caption, !rh),
        indicator: only(fields.indicator, !rh),
        autoplay: only(fields.autoplay, !rh),
        interval: only(fields.interval, !rh && data.props.autoplay === "on"),
        loop: only(fields.loop, !rh),
        slant: only(fields.slant, rh),
        tileSize: only(fields.tileSize, rh),
        speed: only(fields.speed, rh),
        expand: only(fields.expand, rh),
      };
    },
    render: (p) => <Carousel {...p} />,
  },

  Video: {
    label: "Video (YouTube / Vimeo)",
    inline: true,
    fields: {
      url: text("YouTube or Vimeo link"),
      title: text("Title (for screen readers)"),
      aspect: radio("Shape", [
        ["16-9", "16:9"],
        ["4-3", "4:3"],
        ["1-1", "Square"],
        ["9-16", "Vertical"],
      ]),
      caption: text("Caption (optional)"),
      width: radio("Width", [
        ["narrow", "Narrow"],
        ["content", "Content"],
        ["wide", "Wide"],
      ]),
      ...commonFields,
    },
    defaultProps: VIDEO,
    resolveFields: resolveCommon,
    render: (p) => <Video {...p} />,
  },

  LogoStrip: {
    label: "Logo strip",
    inline: true,
    fields: {
      logos: {
        type: "array",
        label: "Logos",
        arrayFields: {
          image: imageField("Logo (PNG or SVG)", "No logo: the name is shown as text"),
          name: text("Name"),
          href: text("Link (optional)"),
        },
        defaultItemProps: (i: number) => ({ image: null, name: `Logo ${i + 1}`, href: "" }),
        getItemSummary: (item, i) => item.name || `Logo ${(i ?? 0) + 1}`,
      },
      mode: radio("Layout", [
        ["row", "Row"],
        ["marquee", "Scrolling"],
      ]),
      size: radio("Size", [
        ["s", "S"],
        ["m", "M"],
        ["l", "L"],
      ]),
      grayscale: select("Colour", GRAYSCALE),
      ...commonFields,
    },
    defaultProps: LOGOS,
    resolveFields: resolveCommon,
    render: (p) => <LogoStrip {...p} />,
  },
};
