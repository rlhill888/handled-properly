import Link from "next/link";
import type { CSSProperties } from "react";
import ScrollReveal from "@/components/ScrollReveal";
import ArrowIcon from "@/components/icons/ArrowIcon";
import EventSlider from "@/components/EventSlider";
import Sparkles from "@/components/Sparkles";
import FeaturedEventsDiagonalStrip from "@/components/FeaturedEventsDiagonalStrip";
import styles from "./FeaturedEvents.module.css";
import type { BlogPostSummary } from "@/lib/data/site-content";

function Card({ post, index, hidden }: { post: BlogPostSummary; index: number; hidden?: boolean }) {
  return (
    <a
      href={`/events/${post.slug}`}
      className={styles.card}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
    >
      <div className={styles.thumb}>
        {post.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.coverImageUrl} alt="" className={styles.thumbImage} />
        ) : (
          <span className={styles.thumbIndex}>{String(index + 1).padStart(2, "0")}</span>
        )}
        <span className={styles.sheen} aria-hidden="true" style={{ animationDelay: `${(index % 6) * 0.9}s` }} />
      </div>
      <div className={styles.cardFooter}>
        <div>
          <p className={styles.cardTitle}>{post.title}</p>
          {post.category && <p className={styles.cardCategory}>{post.category}</p>}
        </div>
        <span className={styles.cardArrow}>
          <ArrowIcon />
        </span>
      </div>
    </a>
  );
}

export default function FeaturedEvents({
  posts,
  mobileLayout = "slider",
}: {
  posts: BlogPostSummary[];
  /** How the events show on mobile (desktop always uses the marquee):
      "slider", one at a time (EventSlider), or "diagonal", the
      original drifting strip of slanted tiles (FeaturedEventsDiagonalStrip). */
  mobileLayout?: "slider" | "diagonal";
}) {
  if (posts.length === 0) return null;

  return (
    <section className={styles.section}>
      {/* Black on phones only, so the glow and sparkles are too. */}
      <Sparkles mobileOnly />

      {/* .introReveal overrides how much ScrollReveal's fade actually
          fades (see its rule in this file's CSS) -- this section
          starts partly above the fold on mobile before any scroll (it
          sits directly under Hero there), which put this intro right at the
          edge of the reveal's progress range on load. The default
          0-opacity start rendered it "stuck" at a low, arbitrary, ghosted
          opacity there instead of either hidden or visible. Starting the
          fade from a deliberate, always-legible minimum instead of 0
          keeps the reveal animation for a normal scroll-in from below,
          without that broken-looking in-between state during the peek. */}
      <ScrollReveal className={`${styles.intro} ${styles.introReveal}`}>
        <div className={styles.titleGroup}>
          <h2 className={styles.heading}>Past Events</h2>
          <p className={styles.subtext}>
            A look back at recent productions. Click on a photo to see details about the event.
          </p>
        </div>
        <a href="/events" className={styles.exploreLink}>
          <span className={styles.exploreSheen} aria-hidden="true" />
          Explore All Events
          <ArrowIcon direction="up-right" />
        </a>
      </ScrollReveal>

      {/* Desktop: a continuously-scrolling marquee (hidden on mobile, see
          the CSS). The track renders the post list twice back to back and
          animates left by exactly 50% of its own width, so the loop point
          is seamless -- the visible cards never jump or reset. The
          duplicate copy is aria-hidden/untabbable since it's the same
          events again, purely for the visual loop. */}
      <div className={styles.carousel}>
        <div
          className={styles.track}
          style={{ "--marquee-duration": `${posts.length * 6}s` } as CSSProperties}
        >
          {posts.map((post, index) => (
            <Card key={post.id} post={post} index={index} />
          ))}
          {posts.map((post, index) => (
            <Card key={`dup-${post.id}`} post={post} index={index} hidden />
          ))}
        </div>
      </div>

      {/* Mobile (each hides itself on desktop). */}
      {mobileLayout === "diagonal" ? (
        <FeaturedEventsDiagonalStrip posts={posts} />
      ) : (
        <EventSlider
          label="Past events"
          items={posts.map((post) => ({
            id: post.id,
            title: post.title,
            detail: post.category,
            imageUrl: post.coverImageUrl,
            href: `/events/${post.slug}`,
          }))}
        />
      )}

      {/* Mobile's way to the full list: a white button under the events,
          in place of the intro's link (hidden there on mobile; this one is
          hidden on desktop). */}
      <Link href="/events" className={styles.exploreButton}>
        <span className={styles.exploreSheen} aria-hidden="true" />
        Explore All Events
      </Link>
    </section>
  );
}
