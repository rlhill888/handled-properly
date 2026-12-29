import type { Config, Data } from "@puckeditor/core";
import Link from "next/link";
import "./field-types";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RevealBlocks from "@/components/RevealBlocks";
import { config, type Components } from "./config";
import { radio, select } from "./registry/common";
import { cx, theme } from "./blocks/shared";
import { imageSrc } from "./sections/shared";
import root from "./root.module.css";
import styles from "./post.module.css";

// The Puck config for Events Blog posts (/events/[slug]).
//
// A post uses the same blocks as a page. Only two things differ:
//   * its side-panel ("Post") fields are the post's details: title,
//     category, event date, summary, cover photo and "Feature on the
//     homepage" (today's BlogPostForm fields), plus the same page look
//     options pages have;
//   * its frame is the real /events/[slug] header (← All events, category,
//     title, date, cover photo), drawn from those fields above the blocks;
//   * "Body width" can keep the blocks in the old post page's column (up to
//     1100px, lined up with the cover), which is how posts written before the
//     page editor are shown (legacy-blocks.ts), or let them use the full width.
// Same server-component rules as config.tsx: no hooks, no editor imports.

export type PostRootProps = {
  title: string;
  category: string;
  eventDate: string; // "YYYY-MM-DD", or "" when not set
  summary: string;
  cover: string | null;
  featured: boolean;
  bodyWidth?: "full" | "column";
  background?: "white" | "wash" | "black";
  texture?: "none" | "dots";
  corners?: "site" | "soft" | "round";
};

export function formatEventDate(iso: string | undefined) {
  if (!iso) return "";
  return new Date(iso + "T00:00:00").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

export const postConfig: Config<Components, PostRootProps> = {
  // Same list as pages, minus the Shop group: posts aren't handed the
  // catalog (src/lib/shop/metadata.ts), so its blocks would show nothing.
  categories: { ...config.categories, shop: { ...config.categories!.shop, visible: false } },
  components: config.components,
  root: {
    fields: {
      title: { type: "text", label: "Post title" },
      category: { type: "text", label: "Category (optional)" },
      eventDate: { type: "date", label: "Event date (optional)" },
      summary: { type: "textarea", label: "Short summary (on the post's card and in search results)" },
      cover: { type: "image", label: "Cover photo (optional)", emptyLabel: "No cover photo" },
      featured: {
        type: "radio",
        label: "Feature on the homepage",
        options: [
          { label: "Yes", value: true },
          { label: "No", value: false },
        ],
      },
      bodyWidth: radio("Body width", [
        ["full", "Full width"],
        ["column", "Column, lined up with the cover"],
      ]),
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
      category: "",
      eventDate: "",
      summary: "",
      cover: null,
      featured: false,
      bodyWidth: "full",
      background: "white",
      texture: "none",
      corners: "site",
    },
    render: ({ children, puck, title, category, eventDate, cover, bodyWidth = "full", background = "white", texture = "none", corners = "site" }) => {
      const coverUrl = imageSrc(cover);
      // RevealBlocks fades in the blocks beside it, so it sits inside the
      // column when there is one.
      const body = (
        <>
          {children}
          {!puck?.isEditing && <RevealBlocks />}
        </>
      );
      return (
        <>
          <Navbar />
          <main
            className={cx(
              root.main,
              background === "black" ? theme.dark : theme.light,
              root[`bg_${background}`],
              corners !== "site" && root[`corners_${corners}`],
            )}
          >
            {texture === "dots" && <div className={root.dots} aria-hidden="true" />}
            <header className={styles.intro}>
              <Link href="/events" className={styles.backLink}>
                ← All events
              </Link>
              <p className={styles.eyebrow}>
                <span className={styles.eyebrowLine} />
                {category || "EVENT"}
              </p>
              <h1 className={styles.headline}>{title || "Untitled post"}</h1>
              {eventDate && <p className={styles.meta}>{formatEventDate(eventDate)}</p>}
            </header>
            {coverUrl && (
              <div className={styles.coverWrap}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={coverUrl} alt="" className={styles.cover} />
              </div>
            )}
            {bodyWidth === "column" ? (
              <div className={styles.columnFrame}>
                <div className={cx(styles.column, root.revealHost)}>{body}</div>
              </div>
            ) : (
              body
            )}
          </main>
          <Footer />
        </>
      );
    },
  },
};

// The stored post document (blog_posts.draft_data / .published_data).
export type PostData = Data<Components, PostRootProps>;
