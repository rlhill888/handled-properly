import { imageSrc } from "@/lib/puck/sections/shared";
import { RhombusStrip, SlideCarousel, type Slide } from "./CarouselClient";
import { frame, theme, type Common, type WithPuck } from "./shared";

// Carousel, in the site's two carousel styles:
//   * Regular: EventSlider's snapping slides with arrows and a count,
//     shown 1-4 at a time.
//   * Rhombus: Featured Events' diagonal strip of slanted tiles
//     (FeaturedEventsDiagonalStrip), drifting on its own.
// This server half turns stored image paths into URLs and hands plain
// props to the client half (CarouselClient.tsx).

export type CarouselFields = {
  slides: { image: string | null; alt: string; title: string; detail: string; href: string }[];
  look: "regular" | "rhombus";
  perView: 1 | 2 | 3 | 4;
  aspect: "16-9" | "4-3" | "1-1" | "3-4";
  caption: "below" | "over" | "none";
  indicator: "count" | "bars" | "none";
  autoplay: "on" | "off";
  interval: number;
  loop: "on" | "off";
  slant: "s" | "m" | "l";
  tileSize: "s" | "m" | "l";
  speed: "slow" | "normal" | "fast";
  expand: "on" | "off";
  grayscale: "off" | "on" | "hover";
  sheen: "on" | "off";
  bleed: "on" | "off";
} & Common;

const RATIO = { "16-9": "16 / 9", "4-3": "4 / 3", "1-1": "1 / 1", "3-4": "3 / 4" } as const;

export function Carousel(props: WithPuck<CarouselFields>) {
  const { slides, look, perView, aspect, caption, indicator, autoplay, interval, loop, slant, tileSize, speed, expand, grayscale, sheen, bleed, puck } =
    props;
  const list: Slide[] = (slides ?? [])
    .map((s) => ({ src: imageSrc(s.image), alt: s.alt ?? "", title: s.title ?? "", detail: s.detail ?? "", href: s.href ?? "" }))
    .filter((s) => puck.isEditing || s.src);

  if (list.length === 0) {
    return (
      <div {...frame(props)} hidden={!puck.isEditing}>
        <span className={theme.placeholder}>Add slides in the sidebar</span>
      </div>
    );
  }

  return (
    <div {...frame(props, undefined, bleed === "on" ? { maxWidth: "none", paddingInline: 0 } : undefined)}>
      {look === "rhombus" ? (
        <RhombusStrip
          slides={list}
          slant={{ s: 0.07, m: 0.12, l: 0.2 }[slant]}
          size={tileSize}
          speed={{ slow: 14, normal: 26, fast: 48 }[speed]}
          expand={expand === "on"}
          tone={grayscale}
          sheen={sheen === "on"}
          editing={puck.isEditing}
        />
      ) : (
        <SlideCarousel
          slides={list}
          perView={perView}
          aspect={RATIO[aspect]}
          caption={caption}
          indicator={indicator}
          autoplay={autoplay === "on"}
          interval={interval}
          loop={loop === "on"}
          tone={grayscale}
          sheen={sheen === "on"}
          editing={puck.isEditing}
        />
      )}
    </div>
  );
}
