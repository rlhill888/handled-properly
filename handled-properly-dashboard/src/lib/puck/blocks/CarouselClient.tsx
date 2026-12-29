"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import ArrowIcon from "@/components/icons/ArrowIcon";
import styles from "./carousel.module.css";

// The browser half of the Carousel block. It receives plain,
// serialisable props (image URLs, strings, numbers): never Puck's
// context, which a Server Component can't pass to a Client Component.

export type Slide = { src: string | null; alt: string; title: string; detail: string; href: string };

const cx = (...n: (string | false | null | undefined)[]) => n.filter(Boolean).join(" ");
const pad = (n: number) => String(n).padStart(2, "0");
const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ======================================================= Regular slider

// EventSlider's behaviour on every screen size: slides snap into place,
// arrows step one slide, the count reads "01 / 05", and it advances by
// itself while on screen (never while editing, or with reduced motion).
// Hovering, focusing or swiping pauses it.
export function SlideCarousel({
  slides,
  perView,
  aspect,
  caption,
  indicator,
  autoplay,
  interval,
  loop,
  tone,
  sheen,
  editing,
}: {
  slides: Slide[];
  perView: number;
  aspect: string;
  caption: "below" | "over" | "none";
  indicator: "count" | "bars" | "none";
  autoplay: boolean;
  interval: number;
  loop: boolean;
  tone: "off" | "on" | "hover";
  sheen: boolean;
  editing: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const count = slides.length;

  const geometry = useCallback(() => {
    const el = ref.current;
    if (!el || el.children.length === 0) return { step: 1, last: 0 };
    const kids = el.children as HTMLCollectionOf<HTMLElement>;
    const step = kids.length > 1 ? kids[1].offsetLeft - kids[0].offsetLeft : el.clientWidth;
    const visible = Math.max(1, Math.round((el.clientWidth + 1) / step));
    return { step, last: Math.max(0, count - visible) };
  }, [count]);

  const go = useCallback(
    (i: number) => {
      const el = ref.current;
      if (!el) return;
      const { step, last } = geometry();
      const target = i > last ? (loop ? 0 : last) : i < 0 ? (loop ? last : 0) : i;
      el.scrollTo({ left: target * step, behavior: reducedMotion() ? "auto" : "smooth" });
    },
    [geometry, loop],
  );

  // The last position the slider can scroll to depends on how many
  // slides fit, which changes with the screen size.
  const [last, setLast] = useState(count - 1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setLast(geometry().last);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.5 });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, [geometry]);

  useEffect(() => {
    if (!autoplay || editing || paused || !inView || count < 2 || reducedMotion()) return;
    const t = window.setTimeout(() => go(active + 1), Math.max(2, interval) * 1000);
    return () => window.clearTimeout(t);
  }, [autoplay, editing, paused, inView, count, interval, active, go]);

  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    setActive(Math.min(count - 1, Math.round(el.scrollLeft / geometry().step)));
  };

  const atStart = !loop && active <= 0;
  const atEnd = !loop && active >= last;

  return (
    <div
      className={styles.slider}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        ref={ref}
        className={cx(styles.scroller, caption === "over" && styles.scrollerOver)}
        style={{ "--per-d": perView } as CSSProperties}
        onScroll={onScroll}
        onPointerDown={() => setPaused(true)}
        role="region"
        aria-roledescription="carousel"
        aria-label="Slides"
      >
        {slides.map((s, i) => {
          const Tag = s.href ? "a" : "div";
          return (
            <Tag
              key={i}
              href={s.href || undefined}
              onClick={editing ? (e: MouseEvent) => e.preventDefault() : undefined}
              className={styles.slide}
              aria-label={s.href ? s.title || s.alt : undefined}
            >
              <span className={cx(styles.photo, styles[`tone_${tone}`])} style={{ aspectRatio: aspect }}>
                {s.src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.src} alt={s.href ? "" : s.alt} className={styles.img} draggable={false} />
                ) : (
                  <span className={styles.empty}>{pad(i + 1)}</span>
                )}
                {sheen && <span className={styles.sheen} style={{ animationDelay: `${(i % 6) * 0.9}s` }} aria-hidden="true" />}
                {caption === "over" && (s.title || s.detail) && (
                  <span className={styles.overCaption}>
                    {s.title && <span className={styles.slideTitle}>{s.title}</span>}
                    {s.detail && <span className={styles.slideDetail}>{s.detail}</span>}
                  </span>
                )}
              </span>
              {caption === "below" && (s.title || s.detail) && (
                <span className={styles.belowCaption}>
                  <span>
                    {s.title && <span className={styles.slideTitle}>{s.title}</span>}
                    {s.detail && <span className={styles.slideDetail}>{s.detail}</span>}
                  </span>
                  {s.href && (
                    <span className={styles.circle}>
                      <ArrowIcon />
                    </span>
                  )}
                </span>
              )}
            </Tag>
          );
        })}
      </div>

      {count > 1 && (
        <div className={styles.nav}>
          {indicator === "count" && (
            <p className={styles.count} aria-hidden="true">
              {pad(active + 1)} / {pad(count)}
            </p>
          )}
          {indicator === "bars" && (
            <div className={styles.bars}>
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  className={cx(styles.bar, i === active && styles.barActive)}
                  onClick={() => go(i)}
                  aria-label={`Go to slide ${i + 1}`}
                />
              ))}
            </div>
          )}
          {indicator === "none" && <span />}
          <div className={styles.arrows}>
            <button type="button" className={styles.arrow} onClick={() => go(active - 1)} disabled={atStart} aria-label="Previous slide">
              <ArrowIcon className={styles.flip} />
            </button>
            <button type="button" className={styles.arrow} onClick={() => go(active + 1)} disabled={atEnd} aria-label="Next slide">
              <ArrowIcon />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ======================================================= Rhombus strip

// FeaturedEventsDiagonalStrip, opened up to every screen size: tiles
// clipped into parallelograms (the photo itself stays upright), overlapped
// so the diagonal cuts line up, drifting slowly in an endless loop (the
// list is rendered twice and wraps at half the track). Swiping takes over
// for good. Tapping a tile opens a larger, centred view of it.
export function RhombusStrip({
  slides,
  slant,
  size,
  speed,
  expand,
  tone,
  sheen,
  editing,
}: {
  slides: Slide[];
  slant: number;
  size: "s" | "m" | "l";
  speed: number;
  expand: boolean;
  tone: "off" | "on" | "hover";
  sheen: boolean;
  editing: boolean;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const positionRef = useRef(0);
  const [open, setOpen] = useState<number | null>(null);
  const [stopped, setStopped] = useState(false);
  const [hover, setHover] = useState(false);
  const count = slides.length;

  // Driven by transform, not scrollLeft: scrollLeft only holds whole
  // pixels, so a slow drift would round to nothing and stutter.
  useEffect(() => {
    if (count === 0 || open !== null || stopped || hover || reducedMotion()) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = now - last;
      last = now;
      const track = trackRef.current;
      if (track) {
        const half = track.scrollWidth / 2;
        if (half > 0) {
          let p = positionRef.current + speed * (dt / 1000);
          if (p >= half) p -= half;
          positionRef.current = p;
          track.style.transform = `translateX(${-p}px)`;
        }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [count, open, stopped, hover, speed]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // The drift never touches scrollLeft, so any scroll event is the
  // visitor swiping: fold the drift into scrollLeft and hand over.
  const onScroll = () => {
    if (stopped) return;
    const v = viewportRef.current;
    const t = trackRef.current;
    if (!v) return;
    v.scrollLeft += positionRef.current;
    if (t) t.style.transform = "";
    setStopped(true);
  };

  const onTile = (e: MouseEvent, i: number) => {
    if (editing) return e.preventDefault();
    if (!expand) return; // a plain link, or nothing
    e.preventDefault();
    setOpen((cur) => (cur === i ? null : i));
  };

  const tile = (s: Slide, i: number, copy: boolean) => {
    const Tag = s.href || expand ? "a" : "div";
    return (
      <Tag
        key={`${copy}-${i}`}
        href={s.href || (expand ? "#" : undefined)}
        className={cx(styles.tile, open === i && styles.tileActive)}
        onClick={(e: MouseEvent) => onTile(e, i)}
        aria-hidden={copy || undefined}
        tabIndex={copy ? -1 : undefined}
        aria-label={copy ? undefined : s.title || s.alt || `Slide ${i + 1}`}
      >
        <span className={cx(styles.tilePhoto, styles[`tone_${tone}`])}>
          {s.src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={s.src} alt="" className={styles.img} draggable={false} />
          ) : (
            <span className={styles.empty}>{pad(i + 1)}</span>
          )}
          {sheen && <span className={styles.sheen} style={{ animationDelay: `${(i % 6) * 0.9}s` }} aria-hidden="true" />}
        </span>
      </Tag>
    );
  };

  const current = open === null ? null : slides[open];
  const Inner = current?.href ? "a" : "div";

  return (
    <>
      <div
        className={cx(styles.strip, styles[`tile_${size}`])}
        style={{ "--slant-ratio": slant } as CSSProperties}
        ref={viewportRef}
        onScroll={onScroll}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
        onPointerLeave={() => setHover(false)}
      >
        <div className={styles.stripTrack} ref={trackRef}>
          {slides.map((s, i) => tile(s, i, false))}
          {slides.map((s, i) => tile(s, i, true))}
        </div>
      </div>

      {current && (
        <>
          <div className={styles.backdrop} onClick={() => setOpen(null)} />
          <div className={styles.expanded} role="dialog" aria-modal="true" aria-label={current.title || "Slide"}>
            <button type="button" className={styles.close} onClick={() => setOpen(null)} aria-label="Close">
              ×
            </button>
            <Inner href={current.href || undefined} className={styles.expandedInner}>
            <span className={styles.expandedPhoto}>
              {current.src && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={current.src} alt={current.alt} className={styles.img} />
              )}
              <span className={styles.expandedShine} aria-hidden="true" />
            </span>
            {(current.title || current.detail) && (
              <span className={styles.expandedFooter}>
                <span>
                  {current.title && <span className={styles.slideTitle}>{current.title}</span>}
                  {current.detail && <span className={styles.slideDetail}>{current.detail}</span>}
                </span>
                {current.href && (
                  <span className={styles.circle}>
                    <ArrowIcon />
                  </span>
                )}
              </span>
            )}
            </Inner>
          </div>
        </>
      )}
    </>
  );
}
