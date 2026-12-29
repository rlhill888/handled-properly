import type { CSSProperties } from "react";
import { imageSrc } from "@/lib/puck/sections/shared";
import { cx, editorSafe, frame, theme, type Common, type WithPuck } from "./shared";
import styles from "./media.module.css";

// Media blocks. Images default to the site's monochrome
// look: grayscale is an option, and "colour on hover" is the same reveal
// the featured-event cards use.

type Aspect = "auto" | "16-9" | "4-3" | "1-1" | "3-4" | "21-9";
const ASPECT: Record<Aspect, string | undefined> = {
  auto: undefined,
  "16-9": "16 / 9",
  "4-3": "4 / 3",
  "1-1": "1 / 1",
  "3-4": "3 / 4",
  "21-9": "21 / 9",
};
type Tone = "off" | "on" | "hover";
type Radius = "square" | "soft" | "round" | "circle";

// ================================================================ Image

export type ImageFields = {
  image: string | null;
  alt: string;
  caption: string;
  aspect: Aspect;
  fit: "cover" | "contain";
  radius: Radius;
  grayscale: Tone;
  effect: "none" | "shine" | "zoom";
  width: "content" | "wide";
  href: string;
} & Common;

export function ImageBlock(props: WithPuck<ImageFields>) {
  const { image, alt, caption, aspect, fit, radius, grayscale, effect, width, href, puck } = props;
  const src = imageSrc(image);
  const media = src ? (
    <span
      className={cx(
        styles.media,
        styles[`radius_${radius ?? "square"}`],
        styles[`tone_${grayscale ?? "off"}`],
        effect && effect !== "none" && styles[`effect_${effect}`],
      )}
      style={{ aspectRatio: ASPECT[aspect ?? "auto"] }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt || caption || ""} className={styles.img} style={{ objectFit: fit ?? "cover" }} />
      {effect === "shine" && <span className={styles.shine} aria-hidden="true" />}
    </span>
  ) : (
    <span className={theme.placeholder} style={{ aspectRatio: ASPECT[aspect ?? "auto"] ?? "16 / 7" }}>
      {puck.isEditing ? "Upload an image in the sidebar" : ""}
    </span>
  );
  if (!src && !puck.isEditing) return <div {...frame(props)} hidden />;
  return (
    <div {...frame(props, undefined, width === "wide" ? { maxWidth: "none", paddingInline: 0 } : undefined)}>
      <figure className={styles.figure}>
        {href ? (
          <a href={href} onClick={editorSafe(puck.isEditing)} className={styles.mediaLink}>
            {media}
          </a>
        ) : (
          media
        )}
        {caption && <figcaption className={styles.caption}>{caption}</figcaption>}
      </figure>
    </div>
  );
}

// ============================================================== Gallery

export type GalleryFields = {
  images: { image: string | null; alt: string }[];
  layout: "grid" | "masonry" | "strip";
  columns: 2 | 3 | 4 | 5;
  aspect: Aspect;
  gap: number;
  grayscale: Tone;
  radius: Radius;
} & Common;

export function Gallery(props: WithPuck<GalleryFields>) {
  const { images, layout, columns, aspect, gap, grayscale, radius, puck } = props;
  const items = (images ?? []).filter((i) => puck.isEditing || i.image);
  return (
    <div {...frame(props)}>
      <ul
        className={cx(styles.gallery, styles[`gallery_${layout}`])}
        style={{ "--g-cols": columns, "--g-gap": `${gap}px` } as CSSProperties}
      >
        {items.map((item, i) => {
          const src = imageSrc(item.image);
          return (
            <li key={i} className={styles.galleryItem}>
              {src ? (
                <span
                  className={cx(styles.media, styles[`radius_${radius}`], styles[`tone_${grayscale}`], styles.effect_zoom)}
                  style={{ aspectRatio: layout === "masonry" ? undefined : ASPECT[aspect] }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={item.alt} className={styles.img} loading="lazy" />
                </span>
              ) : (
                <span className={theme.placeholder} style={{ aspectRatio: ASPECT[aspect] ?? "4 / 3" }}>
                  Image {i + 1}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ================================================================ Video

export type VideoFields = {
  url: string;
  title: string;
  aspect: "16-9" | "4-3" | "1-1" | "9-16";
  caption: string;
  width: "content" | "narrow" | "wide";
} & Common;

// Only YouTube and Vimeo, embedded in their privacy-friendly modes
// (youtube-nocookie, Vimeo dnt=1). The URL is parsed here, so an admin
// can't paste arbitrary iframe HTML.
function embedUrl(url: string): string | null {
  try {
    const u = new URL(url.trim());
    const host = u.hostname.replace(/^www\.|^m\./, "");
    let id: string | null = null;
    if (host === "youtu.be") id = u.pathname.slice(1);
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([^/?]+)/)?.[1] ?? null;
    }
    if (id && /^[\w-]{6,20}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const vid = u.pathname.match(/(\d{6,12})/)?.[1];
      if (vid) return `https://player.vimeo.com/video/${vid}?dnt=1`;
    }
  } catch {
    /* not a URL */
  }
  return null;
}

export function Video(props: WithPuck<VideoFields>) {
  const { url, title, aspect, caption, width, puck } = props;
  const src = embedUrl(url ?? "");
  const ratio = { "16-9": "16 / 9", "4-3": "4 / 3", "1-1": "1 / 1", "9-16": "9 / 16" }[aspect];
  if (!src && !puck.isEditing) return <div {...frame(props)} hidden />;
  return (
    <div {...frame(props, cx(styles.video, styles[`videoWidth_${width}`]))}>
      <figure className={styles.figure}>
        {src ? (
          <span className={styles.videoFrame} style={{ aspectRatio: ratio }}>
            <iframe
              src={src}
              title={title || "Video"}
              loading="lazy"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              className={styles.iframe}
            />
            {/* In the editor a click on the video should select the block,
                not start playback inside a nested iframe. */}
            {puck.isEditing && <span className={styles.iframeShield} />}
          </span>
        ) : (
          <span className={theme.placeholder} style={{ aspectRatio: ratio }}>
            {url ? "That link isn't a YouTube or Vimeo video" : "Paste a YouTube or Vimeo link in the sidebar"}
          </span>
        )}
        {caption && <figcaption className={styles.caption}>{caption}</figcaption>}
      </figure>
    </div>
  );
}

// =========================================================== Logo strip

export type LogoStripFields = {
  logos: { image: string | null; name: string; href: string }[];
  mode: "row" | "marquee";
  size: "s" | "m" | "l";
  grayscale: Tone;
} & Common;

// Partner or press logos. A logo with no image falls back to its name in
// TrustedBy's uppercase type. The marquee repeats the list, like TrustedBy.
export function LogoStrip(props: WithPuck<LogoStripFields>) {
  const { logos, mode, size, grayscale, puck } = props;
  const list = (logos ?? []).filter((l) => l.image || l.name);
  const item = (l: LogoStripFields["logos"][number], i: number, hidden = false) => {
    const src = imageSrc(l.image);
    const inner = src ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={hidden ? "" : l.name} className={cx(styles.logoImg, styles[`tone_${grayscale}`])} />
    ) : (
      <span className={styles.logoName}>{l.name}</span>
    );
    return (
      <li key={`${hidden}-${i}`} className={styles.logo} aria-hidden={hidden || undefined}>
        {l.href && !hidden ? (
          <a href={l.href} onClick={editorSafe(puck.isEditing)}>
            {inner}
          </a>
        ) : (
          inner
        )}
      </li>
    );
  };
  return (
    <div
      {...frame(
        props,
        cx(styles.logos, styles[`logoSize_${size}`], mode === "marquee" && styles.logosMarquee),
        mode === "marquee" ? { maxWidth: "none", paddingInline: 0 } : undefined,
      )}
    >
      <ul
        className={mode === "marquee" ? styles.logoTrack : styles.logoRow}
        style={{ "--marquee-duration": `${Math.max(16, list.length * 5)}s` } as CSSProperties}
      >
        {list.map((l, i) => item(l, i))}
        {mode === "marquee" && list.map((l, i) => item(l, i, true))}
      </ul>
    </div>
  );
}
