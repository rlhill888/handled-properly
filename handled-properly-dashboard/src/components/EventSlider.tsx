"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type ReactNode,
  type RefObject,
} from "react";
import ArrowIcon from "@/components/icons/ArrowIcon";
import styles from "./EventSlider.module.css";

export type EventSliderItem = {
  id: string;
  title: string;
  /** A smaller line under the title, e.g. the category or the location. */
  detail?: ReactNode;
  imageUrl: string | null;
  /** Where tapping the photo or the title goes; without one, neither is a
      link. */
  href?: string;
  /** Drawn over the photo's top-left corner, e.g. the event's date. */
  badge?: ReactNode;
  /** A button under the caption, full width, e.g. "Buy Tickets". */
  action?: ReactNode;
};

const ADVANCE_EVERY_MS = 4500;
// After the visitor touches it, a slightly longer rest before it carries
// on by itself.
const RESUME_AFTER_MS = 7000;
const SLIDE_MS = 1000;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

// "2" -> "02", for the count in the "text" layout.
const pad = (n: number) => String(n).padStart(2, "0");

// Starts and stops gently, with a low top speed in the middle.
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

type Motion = { frame: number; target: number };

// Where the slides sit in the row. lead is how many copies come before the
// first real event (1 with peek, for the sliver of the last event to its
// left; 0 otherwise), so the event at row position i is i - lead. step is
// the distance from one slide to the next: the row's width without peek,
// the slide's width plus the gap with it. Measured rather than worked out,
// so it can't drift from the CSS.
function trackGeometry(scroller: HTMLElement) {
  const lead = Number(scroller.dataset.lead ?? 0);
  const slides = scroller.children as HTMLCollectionOf<HTMLElement>;
  const step =
    slides.length > lead + 1
      ? slides[lead + 1].offsetLeft - slides[lead].offsetLeft
      : scroller.clientWidth;
  return { lead, step };
}

// Slides the row one event forward (+1) or back (-1) over SLIDE_MS and
// reports the event it's heading to straight away (the caption fades over
// as the photo slides). Animated here rather than with scrollTo({ behavior:
// "smooth" }), whose speed the browser fixes. Snapping is off while it
// runs, or the browser would pull each in-between position back to a
// slide.
//
// The real events are followed by a copy of the first (see the component),
// so the loop never rewinds past every event: forward from the last event
// slides onto the copy, then jumps to the real first one, which looks
// identical; back from the first event jumps to the copy and slides back
// from there. With peek the neighbours' edges show too, so there are also
// copies of the last event before the first and of the second after the
// first's copy: whichever way the jump goes, the slivers either side are
// the same before and after it. Pressed again mid-slide, it heads on from
// where the row is. Returns false if it can't (a further step across the
// loop point mid-slide).
function slide(
  scroller: HTMLElement,
  count: number,
  delta: 1 | -1,
  motion: RefObject<Motion | null>,
  onTarget: (index: number) => void,
  onSettle?: () => void,
) {
  const { lead, step } = trackGeometry(scroller);
  // Row position of the first event's copy, after the last real event.
  const loopEnd = lead + count;
  const running = motion.current;
  let target = (running ? running.target : Math.round(scroller.scrollLeft / step)) + delta;
  if (target > loopEnd || (target < lead && running)) return false;

  if (running) cancelAnimationFrame(running.frame);
  scroller.style.scrollSnapType = "none";
  if (target < lead) {
    scroller.scrollLeft = loopEnd * step;
    target = loopEnd - 1;
  }

  const from = scroller.scrollLeft;
  const to = target * step;
  const start = performance.now();
  const instant = window.matchMedia(REDUCED_MOTION).matches;
  const current: Motion = { frame: 0, target };
  motion.current = current;
  onTarget((target - lead) % count);

  const tick = (now: number) => {
    const t = instant ? 1 : Math.min(1, (now - start) / SLIDE_MS);
    scroller.scrollLeft = from + (to - from) * easeInOutSine(t);
    if (t < 1) {
      current.frame = requestAnimationFrame(tick);
      return;
    }
    if (target === loopEnd) scroller.scrollLeft = lead * step;
    scroller.style.scrollSnapType = "";
    motion.current = null;
    onSettle?.();
  };
  current.frame = requestAnimationFrame(tick);
  return true;
}

// Stops a slide where it is (the visitor grabbed the row) and hands the row
// back to normal snapping.
function stopSlide(scroller: HTMLElement, motion: RefObject<Motion | null>) {
  if (!motion.current) return;
  cancelAnimationFrame(motion.current.frame);
  motion.current = null;
  scroller.style.scrollSnapType = "";
}

// Events on mobile (Featured Events, Upcoming Events), and anything else
// shown the same way (Services' "What we offer"): one event at a time,
// each photo the full width of the screen, side by side with no gaps, so
// neighbouring photos slide along edge to edge. With peek, each photo is
// instead the width of the page's text column, with rounded corners and
// a small gap between, so the edges of the one before and the one after
// show in the side margins. The caption
// underneath stays put and fades from one event's to the next, between a
// left and a right arrow. Swipe, or use the arrows, to move one event
// either way (round in a loop). While it's on screen it also slides on by
// itself every few seconds. Touching it (a swipe, an arrow, even a page
// scroll that starts on it) only pauses that: it never slides out from
// under a finger, and carries on RESUME_AFTER_MS after the last touch.
// It stays paused while it has keyboard focus. With a single event there's
// nothing to move to: no arrows, no sliding.
//
// Colours follow the surrounding text colour, so it works on a dark
// section or a light one.
//
// layout "centered" (the default) puts the caption between the arrows,
// for short captions such as an event's name. "text" is for a title with
// a paragraph under it: the arrows sit in a row under the photo with a
// count ("02 / 08"), and the caption runs the full width below them,
// left-aligned.
//
// peek: see above (Upcoming Events uses it).
//
// deferImages leaves the photos out until the slider is within a screen
// or so of view: for a slider far down the page, and so nothing is
// downloaded on desktop, where the slider is hidden and never comes into
// view.
export default function EventSlider({
  items,
  label,
  itemName = "event",
  layout = "centered",
  advanceEveryMs = ADVANCE_EVERY_MS,
  peek = false,
  deferImages = false,
}: {
  items: EventSliderItem[];
  label: string;
  /** What one item is, for the arrows' labels ("Next event"). */
  itemName?: string;
  layout?: "centered" | "text";
  /** How long each item stays before it slides on by itself. */
  advanceEveryMs?: number;
  /** Show the edges of the items either side of the current one. */
  peek?: boolean;
  deferImages?: boolean;
}) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const motionRef = useRef<Motion | null>(null);
  const holdingRef = useRef(false);
  const [active, setActive] = useState(0);
  const [touches, setTouches] = useState(0);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const [inView, setInView] = useState(false);
  const [nearView, setNearView] = useState(!deferImages);
  const count = items.length;
  const canSlide = count > 1;
  // Copies before the first real event (see trackGeometry).
  const lead = peek && canSlide ? 1 : 0;

  // With peek, the row starts on the first real event, past the copy of
  // the last one in front of it; set before the first paint after
  // hydration. (That copy can't be snapped to, so the browser usually
  // starts there by itself.)
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || lead === 0) return;
    scroller.scrollLeft = lead * trackGeometry(scroller).step;
  }, [lead, count]);

  // Only slides by itself while it's actually on screen (this also covers
  // desktop, where the slider is hidden).
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.6,
    });
    observer.observe(scroller);
    return () => observer.disconnect();
  }, []);

  // With deferImages: the photos go in once it's within about a screen
  // and a half of view, and stay.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || nearView) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNearView(true);
      },
      { rootMargin: "150% 0px" },
    );
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [nearView]);

  // Wait, slide, wait, slide... Every touch restarts this (see touched),
  // with the longer wait first. A slide already under way when this stops
  // (say it scrolled off screen) just finishes.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || !inView || keyboardFocus || !canSlide) return;
    if (window.matchMedia(REDUCED_MOTION).matches) return;

    let timer = 0;
    let stopped = false;
    const scheduleNext = (wait: number) => {
      timer = window.setTimeout(() => {
        if (holdingRef.current) {
          scheduleNext(advanceEveryMs);
          return;
        }
        const started = slide(scroller, count, 1, motionRef, setActive, () => {
          if (!stopped) scheduleNext(advanceEveryMs);
        });
        if (!started) scheduleNext(advanceEveryMs);
      }, wait);
    };
    scheduleNext(touches > 0 ? Math.max(RESUME_AFTER_MS, advanceEveryMs) : advanceEveryMs);

    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [touches, inView, keyboardFocus, canSlide, count, advanceEveryMs]);

  // A swipe: the caption follows whichever event is nearest. (Slides
  // started here set it themselves, at the start.)
  function handleScroll() {
    const scroller = scrollerRef.current;
    if (!scroller || motionRef.current) return;
    const { lead: before, step } = trackGeometry(scroller);
    const index = Math.round(scroller.scrollLeft / step) - before;
    setActive(Math.min(count - 1, Math.max(0, index)));
  }

  // Pauses sliding by itself, from now until RESUME_AFTER_MS from now.
  const touched = () => setTouches((n) => n + 1);

  // A finger (or wheel, or key) on the row: stop any slide where it is, so
  // the visitor has it.
  function handleGrab() {
    touched();
    if (scrollerRef.current) stopSlide(scrollerRef.current, motionRef);
  }

  function handlePointerDown() {
    holdingRef.current = true;
    handleGrab();
  }

  function handlePointerUp() {
    holdingRef.current = false;
    touched();
  }

  function handleArrow(delta: 1 | -1) {
    touched();
    if (scrollerRef.current) slide(scrollerRef.current, count, delta, motionRef, setActive);
  }

  // Tabbing in pauses it until focus leaves; a tap that focuses an arrow
  // doesn't (it isn't :focus-visible).
  function handleFocus(event: FocusEvent<HTMLDivElement>) {
    if (event.target.matches(":focus-visible")) setKeyboardFocus(true);
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setKeyboardFocus(false);
  }

  // copy names which loop copy this is (see slide), if it is one.
  const renderPhoto = (item: EventSliderItem, index: number, copy?: "before" | "after" | "after2") => {
    const Photo = item.href ? "a" : "div";
    const isCopy = copy !== undefined;
    return (
      <Photo
        key={copy ? `${copy}-${item.id}` : item.id}
        href={item.href}
        className={`${styles.slide} ${isCopy ? styles.slideCopy : ""}`}
        aria-label={item.href ? item.title : undefined}
        aria-hidden={isCopy || !item.href || undefined}
        tabIndex={isCopy && item.href ? -1 : undefined}
      >
        {item.imageUrl ? (
          nearView && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.imageUrl} alt="" className={styles.image} />
          )
        ) : (
          <span className={styles.index}>{String(index + 1).padStart(2, "0")}</span>
        )}
        {item.badge && <div className={styles.badge}>{item.badge}</div>}
      </Photo>
    );
  };

  const previousButton = (
    <button
      type="button"
      className={styles.arrowButton}
      onClick={() => handleArrow(-1)}
      aria-label={`Previous ${itemName}`}
    >
      <ArrowIcon className={styles.flip} />
    </button>
  );

  const nextButton = (
    <button
      type="button"
      className={styles.arrowButton}
      onClick={() => handleArrow(1)}
      aria-label={`Next ${itemName}`}
    >
      <ArrowIcon />
    </button>
  );

  // Every caption sits in the same spot; only the current one shows. The
  // box is as tall as the tallest, so changing events never moves what's
  // below.
  const captions = (
    <div className={`${styles.captions} ${layout === "text" ? styles.captionsText : ""}`}>
      {items.map((item, index) => {
        const Text = item.href ? "a" : "div";
        return (
          <Text
            key={item.id}
            href={item.href}
            className={`${styles.caption} ${index === active ? styles.captionActive : ""}`}
          >
            <p className={styles.title}>{item.title}</p>
            {item.detail && <p className={styles.detail}>{item.detail}</p>}
          </Text>
        );
      })}
    </div>
  );

  return (
    <div className={styles.slider} onFocus={handleFocus} onBlur={handleBlur}>
      <div
        ref={scrollerRef}
        className={`${styles.scroller} ${peek ? styles.scrollerPeek : ""}`}
        data-lead={lead}
        onScroll={handleScroll}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleGrab}
        onKeyDown={handleGrab}
        role="region"
        aria-label={label}
      >
        {/* The loop's copies (see slide), hidden from screen readers and
            the tab order: with peek, the last event in front of the first
            and the second after the first's copy, for the slivers either
            side; always, the first after the last. */}
        {lead > 0 && renderPhoto(items[count - 1], count - 1, "before")}
        {items.map((item, index) => renderPhoto(item, index))}
        {canSlide && renderPhoto(items[0], 0, "after")}
        {lead > 0 && renderPhoto(items[1], 1, "after2")}
      </div>

      {layout === "text" ? (
        <>
          {canSlide && (
            <div className={styles.navRow}>
              {/* The screen reader has the caption; the count is for the
                  eye. */}
              <p className={styles.count} aria-hidden="true">
                {pad(active + 1)} / {pad(count)}
              </p>
              <div className={styles.navArrows}>
                {previousButton}
                {nextButton}
              </div>
            </div>
          )}
          {captions}
        </>
      ) : (
        <div className={styles.captionRow}>
          {canSlide && previousButton}
          {captions}
          {canSlide && nextButton}
        </div>
      )}

      {/* Each event's button, under the arrows rather than between them,
          stacked and crossfading like the captions. */}
      {items.some((item) => item.action) && (
        <div className={styles.actions}>
          {items.map((item, index) => (
            <div
              key={item.id}
              className={`${styles.caption} ${index === active ? styles.captionActive : ""}`}
            >
              {item.action}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
