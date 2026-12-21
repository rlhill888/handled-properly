"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import ArrowIcon from "@/components/icons/ArrowIcon";
import styles from "./FeaturedEvents.module.css";
import type { BlogPostSummary } from "@/lib/data/site-content";

// Featured Events' original mobile layout: a slowly drifting diagonal strip
// of slanted tiles, where tapping a tile opens it in a centered overlay.
// Not shown at the moment -- the homepage uses EventSlider on
// mobile instead -- but kept as is, so it can be switched back by passing
// mobileLayout="diagonal" to FeaturedEvents (see page.tsx). Its styles are
// the .mobile* rules in FeaturedEvents.module.css.

function MobileCard({
  post,
  index,
  isActive,
  onSelect,
  hidden,
}: {
  post: BlogPostSummary;
  index: number;
  isActive: boolean;
  onSelect: (event: MouseEvent<HTMLAnchorElement>) => void;
  hidden?: boolean;
}) {
  return (
    <a
      href={`/events/${post.slug}`}
      className={`${styles.mobileCard} ${isActive ? styles.mobileCardActive : ""}`}
      onClick={onSelect}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
    >
      <div className={styles.mobileThumb}>
        {post.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.coverImageUrl} alt="" className={styles.mobileImage} />
        ) : null}
        {/* Same ambient, looping sheen as the desktop marquee's .sheen --
            .mobileCard's own clip-path clips it to the rhombus shape for
            free, no separate mobile-specific version needed. Staggered
            per tile so they don't all catch the light at once while the
            strip auto-slides. */}
        <span className={styles.sheen} aria-hidden="true" style={{ animationDelay: `${(index % 6) * 0.9}s` }} />
      </div>
    </a>
  );
}

// The centered, full-screen "expanded" view of a tapped event: a separate
// overlay rather than growing the in-flow tile in place, so it can be sized
// and centered against the viewport (not the scroll strip) while staying a
// rhombus, and so opening it never resizes the strip underneath.
function MobileExpandedEvent({ post, onClose }: { post: BlogPostSummary; onClose: () => void }) {
  return (
    <>
      <div className={styles.mobileExpandBackdrop} onClick={onClose} />
      <a href={`/events/${post.slug}`} className={styles.mobileExpandedCard}>
        <div className={styles.mobileExpandedThumb}>
          {post.coverImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={post.coverImageUrl} alt="" className={styles.mobileImage} />
          ) : null}
          <span className={styles.mobileSheen} aria-hidden="true" />
        </div>
        <div className={styles.mobileExpandedFooter}>
          <div>
            <p className={styles.cardTitle}>{post.title}</p>
            {post.category && <p className={styles.cardCategory}>{post.category}</p>}
          </div>
          <span className={styles.cardArrow}>
            <ArrowIcon />
          </span>
        </div>
      </a>
    </>
  );
}

export default function FeaturedEventsDiagonalStrip({ posts }: { posts: BlogPostSummary[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  // viewportRef is the scrollable element (what a manual swipe scrolls);
  // trackRef is the flex row inside it that the ambient auto-slide moves
  // via CSS transform. Splitting them keeps native touch-scrolling intact
  // for a manual swipe while the ambient animation runs on a separate,
  // sub-pixel-precise channel -- see the effect below for why.
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const positionRef = useRef(0);
  const hasPosts = posts.length > 0;
  // Once the user actually swipes the strip themselves, the ambient
  // auto-slide stops for good rather than fighting their input or
  // resuming later -- from that point it's a normal manually-scrolled
  // strip.
  const [autoSlideStopped, setAutoSlideStopped] = useState(false);

  // Ambient auto-slide: loops the strip endlessly in one direction,
  // driven by a CSS transform rather than scrollLeft. scrollLeft only
  // stores whole pixels, so a slow, sub-1px-per-frame increment rounds
  // down to nothing every frame and the strip visibly stutters; transform
  // has no such rounding and animates smoothly. The track below renders
  // the post list twice back to back, and this wraps position by exactly
  // half its width once it's scrolled a full copy -- the same seamless-
  // loop technique as the desktop marquee, rather than bouncing back and
  // forth (which showed a sliver of blank page at each turnaround, since
  // the strip doesn't quite reach the true edge there). Pauses while a
  // card is expanded and resumes after, but stops permanently the moment
  // the user swipes it manually (see handleMobileScroll).
  useEffect(() => {
    if (!hasPosts || expandedId || autoSlideStopped) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const speed = 26; // px/second -- a slow drift, not a fast marquee
    let raf = 0;
    let last = performance.now();

    function step(now: number) {
      const dt = now - last;
      last = now;
      const track = trackRef.current;
      if (track) {
        const half = track.scrollWidth / 2; // width of one (of the two) copies
        if (half > 0) {
          let position = positionRef.current + speed * (dt / 1000);
          if (position >= half) {
            position -= half; // wraps invisibly -- the duplicate copy is right there
          }
          positionRef.current = position;
          track.style.transform = `translateX(${-position}px)`;
        }
      }
      raf = requestAnimationFrame(step);
    }

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [hasPosts, expandedId, autoSlideStopped]);

  function handleMobileSelect(event: MouseEvent<HTMLAnchorElement>, postId: string) {
    // The in-flow tile never navigates directly -- it only opens (or, if
    // already open, closes) the centered overlay, which has its own link.
    event.preventDefault();
    setExpandedId((current) => (current === postId ? null : postId));
  }

  function handleMobileScroll() {
    if (autoSlideStopped) return;
    // The ambient slide never touches scrollLeft (it moves the track via
    // transform instead), so scrollLeft is otherwise always exactly where
    // it started -- any scroll event here can only be the user swiping.
    // Fold the transform offset into real scrollLeft so the strip doesn't
    // jump, then hand off to native scrolling for good.
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport) return;
    viewport.scrollLeft += positionRef.current;
    if (track) track.style.transform = "";
    setAutoSlideStopped(true);
  }

  if (!hasPosts) return null;

  const expandedPost = posts.find((post) => post.id === expandedId) ?? null;

  return (
    <>
      {/* A tap-to-expand diagonal strip. Tiles are clipped into
          parallelograms (not skewed -- the photo itself stays upright) and
          overlapped with a negative margin so the diagonal cuts line up
          edge-to-edge; the strip itself is full-bleed so the outer tiles
          run off the actual screen edge. It loops endlessly on its own (the
          list renders twice back to back, same as the desktop marquee);
          tapping a tile opens a separate centered overlay (still a rhombus)
          with the event description, and dims the tile behind it. Tapping
          either copy of a tile opens the same overlay, since both share
          the same post id. */}
      <div className={styles.mobileCarousel} ref={viewportRef} onScroll={handleMobileScroll}>
        <div className={styles.mobileTrack} ref={trackRef}>
          {posts.map((post, index) => (
            <MobileCard
              key={post.id}
              post={post}
              index={index}
              isActive={expandedId === post.id}
              onSelect={(event) => handleMobileSelect(event, post.id)}
            />
          ))}
          {posts.map((post, index) => (
            <MobileCard
              key={`dup-${post.id}`}
              post={post}
              index={index}
              isActive={expandedId === post.id}
              onSelect={(event) => handleMobileSelect(event, post.id)}
              hidden
            />
          ))}
        </div>
      </div>

      {expandedPost && <MobileExpandedEvent post={expandedPost} onClose={() => setExpandedId(null)} />}
    </>
  );
}
