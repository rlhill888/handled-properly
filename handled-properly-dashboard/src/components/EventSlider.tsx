"use client";

import { useEffect, useRef, useState, type FocusEvent, type ReactNode, type RefObject } from "react";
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

// Starts and stops gently, with a low top speed in the middle.
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

type Motion = { frame: number; target: number };

// Slides the row one event forward (+1) or back (-1) over SLIDE_MS and
// reports the event it's heading to straight away (the caption fades over
// as the photo slides). Animated here rather than with scrollTo({ behavior:
// "smooth" }), whose speed the browser fixes. Snapping is off while it
// runs, or the browser would pull each in-between position back to a
// slide.
//
// The row ends with a copy of the first event (see the component), so the
// loop never rewinds past every event: forward from the last event slides
// onto the copy, then jumps to the real first one, which looks identical;
// back from the first event jumps to the copy and slides back from there.
// Pressed again mid-slide, it heads on from where the row is. Returns false
// if it can't (a further step across the loop point mid-slide).
function slide(
  scroller: HTMLElement,
  count: number,
  delta: 1 | -1,
  motion: RefObject<Motion | null>,
  onTarget: (index: number) => void,
  onSettle?: () => void,
) {
  const width = scroller.clientWidth;
  const running = motion.current;
  let target = (running ? running.target : Math.round(scroller.scrollLeft / width)) + delta;
  if (target > count || (target < 0 && running)) return false;

  if (running) cancelAnimationFrame(running.frame);
  scroller.style.scrollSnapType = "none";
  if (target < 0) {
    scroller.scrollLeft = count * width;
    target = count - 1;
  }

  const from = scroller.scrollLeft;
  const to = target * width;
  const start = performance.now();
  const instant = window.matchMedia(REDUCED_MOTION).matches;
  const current: Motion = { frame: 0, target };
  motion.current = current;
  onTarget(target % count);

  const tick = (now: number) => {
    const t = instant ? 1 : Math.min(1, (now - start) / SLIDE_MS);
    scroller.scrollLeft = from + (to - from) * easeInOutSine(t);
    if (t < 1) {
      current.frame = requestAnimationFrame(tick);
      return;
    }
    if (target === count) scroller.scrollLeft = 0;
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

// Events on mobile (Featured Events, Upcoming Events): one event at a
// time, each photo the full width of the screen, side by side with no
// gaps, so neighbouring photos slide along edge to edge. The caption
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
export default function EventSlider({ items, label }: { items: EventSliderItem[]; label: string }) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const motionRef = useRef<Motion | null>(null);
  const holdingRef = useRef(false);
  const [active, setActive] = useState(0);
  const [touches, setTouches] = useState(0);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const [inView, setInView] = useState(false);
  const count = items.length;
  const canSlide = count > 1;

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
          scheduleNext(ADVANCE_EVERY_MS);
          return;
        }
        const started = slide(scroller, count, 1, motionRef, setActive, () => {
          if (!stopped) scheduleNext(ADVANCE_EVERY_MS);
        });
        if (!started) scheduleNext(ADVANCE_EVERY_MS);
      }, wait);
    };
    scheduleNext(touches > 0 ? RESUME_AFTER_MS : ADVANCE_EVERY_MS);

    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [touches, inView, keyboardFocus, canSlide, count]);

  // A swipe: the caption follows whichever event is nearest. (Slides
  // started here set it themselves, at the start.)
  function handleScroll() {
    const scroller = scrollerRef.current;
    if (!scroller || motionRef.current) return;
    const index = Math.round(scroller.scrollLeft / scroller.clientWidth);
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

  const renderPhoto = (item: EventSliderItem, index: number, isCopy = false) => {
    const Photo = item.href ? "a" : "div";
    return (
      <Photo
        key={isCopy ? `copy-${item.id}` : item.id}
        href={item.href}
        className={`${styles.slide} ${isCopy ? styles.slideCopy : ""}`}
        aria-label={item.href ? item.title : undefined}
        aria-hidden={isCopy || !item.href || undefined}
        tabIndex={isCopy && item.href ? -1 : undefined}
      >
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.imageUrl} alt="" className={styles.image} />
        ) : (
          <span className={styles.index}>{String(index + 1).padStart(2, "0")}</span>
        )}
        {item.badge && <div className={styles.badge}>{item.badge}</div>}
      </Photo>
    );
  };

  return (
    <div className={styles.slider} onFocus={handleFocus} onBlur={handleBlur}>
      <div
        ref={scrollerRef}
        className={styles.scroller}
        onScroll={handleScroll}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleGrab}
        onKeyDown={handleGrab}
        role="region"
        aria-label={label}
      >
        {items.map((item, index) => renderPhoto(item, index))}
        {/* The copy of the first event the loop slides through (see
            slide); hidden from screen readers and the tab order. */}
        {canSlide && renderPhoto(items[0], 0, true)}
      </div>

      <div className={styles.captionRow}>
        {canSlide && (
          <button
            type="button"
            className={styles.arrowButton}
            onClick={() => handleArrow(-1)}
            aria-label="Previous event"
          >
            <ArrowIcon className={styles.flip} />
          </button>
        )}

        {/* Every caption sits in the same spot; only the current one shows.
            The box is as tall as the tallest, so changing events never
            moves what's below. */}
        <div className={styles.captions}>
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

        {canSlide && (
          <button
            type="button"
            className={styles.arrowButton}
            onClick={() => handleArrow(1)}
            aria-label="Next event"
          >
            <ArrowIcon />
          </button>
        )}
      </div>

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
