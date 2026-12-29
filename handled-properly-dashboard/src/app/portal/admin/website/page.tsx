import Link from "next/link";
import ArrowIcon from "@/components/icons/ArrowIcon";
import { listPages, type PublishStatus } from "@/lib/data/site-pages";
import shared from "@/styles/admin-shared.module.css";
import { BlogIcon, ConnectIcon, PagesIcon, ShopIcon, TrustedIcon } from "./icons";
import styles from "./website.module.css";

// Admin › Website. Two plain parts:
//   1. Pages: every page, whether it's live, and an Edit button, so most
//      visits end here in one click.
//   2. The rest of the site's content, as cards that say in one sentence
//      what each controls, each opening its own screen.
export const dynamic = "force-dynamic";

function status(s: PublishStatus) {
  if (s === "unpublished") return { label: "Not published yet", tone: styles.dotMuted };
  if (s === "changes") return { label: "Changes not published yet", tone: styles.dotWarn };
  return { label: "Published", tone: styles.dotOk };
}

function ago(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hr ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} days ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// What each card lets the admin change, and the screen it opens.
const CONTENT: { title: string; text: string; where: string; icon: React.ReactNode; href: string }[] = [
  {
    title: "Trusted By",
    text: "Add, reorder or remove the partner logos that scroll across the homepage.",
    where: "On the homepage",
    icon: <TrustedIcon />,
    href: "/portal/admin/website/trusted-by",
  },
  {
    title: "Events Blog",
    text: "Write up past events and choose which posts are featured on the homepage.",
    where: "On /events and the homepage",
    icon: <BlogIcon />,
    href: "/portal/admin/website/blog",
  },
  {
    title: "Shop",
    text: "Add, edit and arrange the categories and items for sale, with prices and photos.",
    where: "On /shop",
    icon: <ShopIcon />,
    href: "/portal/admin/website/shop",
  },
  {
    title: "Linktree",
    text: "Edit your link-in-bio page: headshot, short bio, social links and featured items.",
    where: "On /about-and-connect",
    icon: <ConnectIcon />,
    href: "/portal/admin/website/about-and-connect",
  },
];

export default async function WebsitePage() {
  const pages = await listPages();

  return (
    <div className={`${shared.page} ${styles.page}`}>
      <div className={styles.header}>
        <div>
          <span className={shared.eyebrow}>Admin</span>
          <h1 className={shared.title}>Website</h1>
          <p className={styles.lede}>Edit what visitors see on the public site.</p>
        </div>
        <a href="/" target="_blank" rel="noreferrer" className={`${shared.secondaryButton} ${styles.buttonWithIcon}`}>
          View live site <ArrowIcon direction="up-right" size={12} />
        </a>
      </div>

      {/* 1. Pages */}
      <section className={styles.panel} aria-labelledby="pages-heading">
        <div className={styles.panelHead}>
          <div className={styles.panelIntro}>
            <span className={styles.iconTile} aria-hidden="true">
              <PagesIcon />
            </span>
            <div>
              <h2 id="pages-heading" className={styles.panelTitle}>
                Pages
              </h2>
              <p className={styles.panelText}>Drag and drop blocks to build a page, then press Publish.</p>
            </div>
          </div>
          <div className={styles.panelActions}>
            <Link href="/portal/admin/website/pages" className={shared.secondaryButton}>
              Manage pages
            </Link>
            <Link href="/portal/admin/website/pages?new=1" className={`${shared.primaryButton} ${styles.buttonWithIcon}`}>
              <span aria-hidden="true" className={styles.plus}>
                +
              </span>
              New page
            </Link>
          </div>
        </div>

        <ul className={styles.pageList}>
          {pages.map((p) => {
            const s = status(p.status);
            return (
              <li key={p.slug} className={styles.pageRow}>
                <div className={styles.pageInfo}>
                  <Link href={`/portal/page-editor/${p.slug}`} className={styles.pageTitle}>
                    {p.title}
                  </Link>
                  <span className={styles.pageUrl}>/{p.slug}</span>
                </div>
                <div className={styles.pageStatus}>
                  <span className={styles.status}>
                    <span className={`${styles.dot} ${s.tone}`} />
                    {s.label}
                  </span>
                  <span className={styles.edited}>Edited {ago(p.updatedAt)}</span>
                </div>
                <div className={styles.pageActions}>
                  {p.status !== "unpublished" && (
                    <a href={`/${p.slug}`} target="_blank" rel="noreferrer" className={`${shared.secondaryButton} ${styles.buttonWithIcon}`}>
                      View <ArrowIcon direction="up-right" size={12} />
                    </a>
                  )}
                  <Link href={`/portal/page-editor/${p.slug}`} className={shared.primaryButton}>
                    Edit
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 2. Everything else */}
      <section aria-labelledby="content-heading">
        <div className={styles.sectionHead}>
          <h2 id="content-heading" className={styles.sectionTitle}>
            Homepage &amp; other content
          </h2>
        </div>
        <div className={styles.contentGrid}>
          {CONTENT.map((c) => (
            <Link key={c.title} href={c.href} className={styles.contentCard}>
              <span className={styles.iconTileLight} aria-hidden="true">
                {c.icon}
              </span>
              <p className={styles.contentTitle}>{c.title}</p>
              <p className={styles.contentText}>{c.text}</p>
              <p className={styles.where}>{c.where}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
