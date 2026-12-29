import Link from "next/link";
import ArrowIcon from "@/components/icons/ArrowIcon";
import { listPages, type PublishStatus } from "@/lib/data/site-pages";
import shared from "@/styles/admin-shared.module.css";
import { PageIcon } from "../icons";
import site from "../website.module.css";
import CardActions from "./CardActions";
import PagesTop from "./PagesTop";
import styles from "./pages.module.css";

// Website › Pages: every Site Page as a card (same style as the Website
// screen). "+ New page" opens the form
// to create one; it stays hidden until then.
// Editing opens the full-screen editor at /portal/page-editor/[slug].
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

export default async function PagesAdminPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const [pages, sp] = await Promise.all([listPages(), searchParams]);

  return (
    <div className={`${shared.page} ${site.page}`}>
      <PagesTop
        startOpen={sp.new === "1"}
        intro={
          <div>
            <Link href="/portal/admin/website" className={styles.back}>
              <span aria-hidden="true">←</span> Website
            </Link>
            <h1 className={shared.title}>Pages</h1>
            <p className={site.lede}>Create, edit and publish the pages on your site. Changes save as you go; visitors see them once you press Publish.</p>
          </div>
        }
      />

      <section aria-labelledby="your-pages">
        <div className={site.sectionHead}>
          <h2 id="your-pages" className={site.sectionTitle}>
            Your pages
          </h2>
          <p className={site.sectionNote}>
            {pages.length} {pages.length === 1 ? "page" : "pages"}
          </p>
        </div>

        <ul className={styles.grid}>
          {pages.map((p) => {
            const s = status(p.status);
            return (
              <li key={p.slug} className={styles.card}>
                <div className={styles.cardTop}>
                  <span className={site.iconTileLight} aria-hidden="true">
                    <PageIcon />
                  </span>
                  <span className={site.status}>
                    <span className={`${site.dot} ${s.tone}`} />
                    {s.label}
                  </span>
                </div>

                <div className={styles.cardBody}>
                  <Link href={`/portal/page-editor/${p.slug}`} className={styles.title}>
                    {p.title}
                  </Link>
                  <p className={styles.meta}>
                    /{p.slug} · Edited {ago(p.updatedAt)}
                  </p>
                </div>

                <CardActions
                  slug={p.slug}
                  title={p.title}
                  canDelete={p.kind === "custom"}
                  main={
                    <>
                      <Link href={`/portal/page-editor/${p.slug}`} className={shared.primaryButton}>
                        Edit
                      </Link>
                      {p.status !== "unpublished" && (
                        <a href={`/${p.slug}`} target="_blank" rel="noreferrer" className={`${shared.secondaryButton} ${site.buttonWithIcon}`}>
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
      </section>

    </div>
  );
}
