"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import ArrowIcon from "@/components/icons/ArrowIcon";
import CartButton from "@/components/CartButton";
import { useCart } from "@/lib/shop/cart";
import styles from "./Navbar.module.css";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Events", href: "/events" },
  { label: "Shop", href: "/shop" },
  { label: "Contact", href: "/contact" },
];

// Matches the breakpoint in Navbar.module.css where the bar switches to
// the hamburger layout.
const MOBILE_QUERY = "(max-width: 900px)";

// How far the page has to scroll before an awaitScrollOnMobile bar slides
// in. Small but above zero, so iOS rubber-band bounce at the very top
// doesn't flash it.
const REVEAL_AFTER_PX = 20;

function subscribeToScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

const isNearTop = () => window.scrollY < REVEAL_AFTER_PX;

type NavbarProps = {
  /** Shown as the logo text in the bar and the drawer. */
  brandName?: string;
  /** Mobile only: keep the bar hidden at the top of the page, so the
   *  page's first section starts at the top of the screen, and slide it in
   *  once the visitor scrolls down. Desktop is unchanged. */
  awaitScrollOnMobile?: boolean;
};

export default function Navbar({
  brandName = "Handled Properly",
  awaitScrollOnMobile = false,
}: NavbarProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  // True in the server render so the bar is already hidden on first paint
  // instead of showing and then sliding away; corrected right after
  // hydration if the page loaded already scrolled (reload, back
  // navigation). The CSS only acts on it at mobile widths.
  const atTop = useSyncExternalStore(subscribeToScroll, isNearTop, () => true);
  const logoText = brandName.toUpperCase();

  // Adding to the cart brings a scrolled-away bar back, so the visitor
  // sees the cart icon appear. (Set while rendering, React's pattern for
  // state that follows a changing value, rather than in an effect.)
  const { added } = useCart();
  const [seenAdded, setSeenAdded] = useState(added);
  if (added !== seenAdded) {
    setSeenAdded(added);
    if (added) setHidden(false);
  }

  // Same drawer UX as the portal's mobile nav (PortalSidebar): locks
  // background scroll while open and closes on Escape, not just on
  // overlay click/link click.
  useEffect(() => {
    if (!menuOpen) return;

    document.body.style.overflow = "hidden";
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  // Hide the bar on scroll-down, reveal it on scroll-up. Skipped while the
  // drawer is open so the bar doesn't slide away behind it, and ignored
  // near the top so the page doesn't flicker the bar on tiny scroll jitter.
  // With awaitScrollOnMobile on a phone, the bar instead stays hidden at the
  // top and stays shown once scrolled: hiding it on scroll-down would mean
  // it never appeared while the visitor scrolls down.
  useEffect(() => {
    let lastY = window.scrollY;
    const mobile = window.matchMedia(MOBILE_QUERY);

    const handleScroll = () => {
      const y = window.scrollY;
      const delta = y - lastY;

      if (!menuOpen) {
        if (awaitScrollOnMobile && mobile.matches) {
          setHidden(false);
        } else if (y < 80) {
          setHidden(false);
        } else if (delta > 0) {
          setHidden(true);
        } else if (delta < 0) {
          setHidden(false);
        }
      }

      lastY = y;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [menuOpen, awaitScrollOnMobile]);

  const headerClass = [
    styles.header,
    hidden ? styles.headerHidden : "",
    awaitScrollOnMobile ? styles.headerAwaitScroll : "",
    awaitScrollOnMobile && atTop ? styles.headerAtTop : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <header className={headerClass}>
        <div className={styles.bar}>
          <a href="/" className={styles.logo}>
            <span className={styles.logoText}>{logoText}</span>
          </a>

          <nav className={styles.nav}>
            <ul className={styles.navList}>
              {NAV_LINKS.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <li key={link.href} className={styles.navItem}>
                    <a
                      href={link.href}
                      className={`${styles.navLink} ${isActive ? styles.navLinkActive : ""}`}
                    >
                      {link.label}
                      {isActive && <span className={styles.navDot} aria-hidden="true" />}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Only once something is in the cart. */}
          <CartButton />

          <a href="/get-started" className={styles.cta}>
            <span>Get Started</span>
            <span className={styles.ctaArrow}>
              <ArrowIcon direction="up-right" />
            </span>
          </a>

          <button
            className={styles.menuButton}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      <div
        className={`${styles.drawerOverlay} ${menuOpen ? styles.drawerOverlayOpen : ""}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />

      <div
        className={`${styles.drawer} ${menuOpen ? styles.drawerOpen : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
      >
        <div className={styles.drawerHeader}>
          <span className={styles.drawerLogo}>{logoText}</span>
          <button
            type="button"
            className={styles.drawerClose}
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          >
            ×
          </button>
        </div>

        <nav className={styles.drawerNav}>
          <ul className={styles.drawerNavList}>
            {NAV_LINKS.map((link) => {
              const isActive = pathname === link.href;
              return (
                <li key={link.href} className={styles.drawerNavItem}>
                  <a
                    href={link.href}
                    className={`${styles.drawerNavLink} ${isActive ? styles.drawerNavLinkActive : ""}`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {link.label}
                    {isActive && <span className={styles.drawerNavDot} aria-hidden="true" />}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <a href="/get-started" className={styles.drawerCta} onClick={() => setMenuOpen(false)}>
          <span className={styles.drawerCtaSheen} aria-hidden="true" />
          Start planning with me today
        </a>
      </div>
    </>
  );
}
