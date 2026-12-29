import Link from "next/link";
import ArrowIcon from "@/components/icons/ArrowIcon";
import { listPosts, type PublishStatus } from "@/lib/data/site-pages";
import { imageSrc } from "@/lib/puck/sections/shared";
import shared from "@/styles/admin-shared.module.css";
import { BlogIcon } from "../icons";
import site from "../website.module.css";
import CardActions from "../pages/CardActions";
import PagesTop from "../pages/PagesTop";
import styles from "../pages/pages.module.css";

// Website › Events Blog, in the same style as Pages. Each post is its own page at /events/[slug]
// and opens in the same editor as pages (its details sit in the side
// panel). "+ New post" opens the short create form in a modal.
export const dynamic = "force-dynamic";

function status(s: PublishStatus) {
  if (s === "unpublished") return { label: "Not published yet", tone: site.dotMuted };
  if (s === "changes") return { label: "Changes not published yet", tone: site.dotWarn };
  return { label: "Published", tone: site.dotOk };
}

function ago(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hr ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} days ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default async function EventsBlogAdminPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const [posts, sp] = await Promise.all([listPosts(), searchParams]);

  return (
    <div className={`${shared.page} ${site.page}`}>
      <PagesTop
        kind="post"
        startOpen={sp.new === "1"}
        intro={
          <div>
            <Link href="/portal/admin/website" className={styles.back}>
              <span aria-hidden="true">←</span> Website
            </Link>
            <h1 className={shared.title}>Events Blog</h1>
            <p className={site.lede}>Write-ups of events you&apos;ve run. Each post is its own page at /events/…, built with the same editor as your pages.</p>
          </div>
        }
      />

      <section aria-labelledby="your-posts">
        <div className={site.sectionHead}>
          <h2 id="your-posts" className={site.sectionTitle}>
            Your posts
          </h2>
          <p className={site.sectionNote}>
            {posts.length} {posts.length === 1 ? "post" : "posts"}
          </p>
        </div>

        {posts.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>No posts yet</p>
            <p className={styles.emptyText}>Press + New post to write up an event you&apos;ve run.</p>
          </div>
        ) : (
          <ul className={styles.grid}>
            {posts.map((p) => {
              const s = status(p.status);
              const title = p.title.trim() || "Untitled post";
              const cover = imageSrc(p.cover);
              return (
                <li key={p.slug} className={styles.card}>
                  {/* The post's cover photo, as on its /events card. A second
                      way into the editor, so it's hidden from screen readers
                      and skipped by Tab (the title link is the real one). */}
                  <Link href={`/portal/page-editor/events/${p.slug}`} className={styles.cover} tabIndex={-1} aria-hidden="true">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cover} alt="" />
                    ) : (
                      <span className={styles.coverEmpty}>
                        <BlogIcon />
                        No cover photo
                      </span>
                    )}
                  </Link>

                  <div className={styles.cardTop}>
                    <span className={site.status}>
                      <span className={`${site.dot} ${s.tone}`} />
                      {s.label}
                    </span>
                  </div>

                  <div className={styles.cardBody}>
                    <Link href={`/portal/page-editor/events/${p.slug}`} className={styles.title}>
                      {title}
                    </Link>
                    <p className={styles.meta}>
                      /events/{p.slug} · Edited {ago(p.updatedAt)}
                    </p>
                    {p.featured && <p className={styles.meta}>Featured on the homepage</p>}
                  </div>

                  <CardActions
                    kind="post"
                    slug={p.slug}
                    title={title}
                    canDelete
                    main={
                      <>
                        <Link href={`/portal/page-editor/events/${p.slug}`} className={shared.primaryButton}>
                          Edit
                        </Link>
                        {p.status !== "unpublished" && (
                          <a href={`/events/${p.slug}`} target="_blank" rel="noreferrer" className={`${shared.secondaryButton} ${site.buttonWithIcon}`}>
                            View <ArrowIcon direction="up-right" size={12} />
                          </a>
                        )}
                      </>
                    }
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
