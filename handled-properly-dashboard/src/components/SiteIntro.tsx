import type { CSSProperties } from "react";
import styles from "./SiteIntro.module.css";

const INTRO_ID = "site-intro";
const SEEN_KEY = "site-intro-seen";
const PANEL_COUNT = 6; // 6 columns on desktop; phones show the first 4 (see the CSS)

// Plays once per visit (per browser tab), not on every page load: all links on
// the site are plain <a> tags, so clicking the logo from another page is a
// full reload of "/" and would otherwise replay the intro every time. Runs
// while the HTML is being parsed, right after the intro's markup, so a repeat
// visit hides it before anything is painted -- see "How to prevent flash
// before hydration" in node_modules/next/dist/docs/01-app/02-guides. Adding
// ?intro to the URL always plays it, for previewing.
const SKIP_IF_SEEN = `(function(){try{var s=sessionStorage,k=${JSON.stringify(SEEN_KEY)};if(s.getItem(k)&&!/[?&]intro(?:[=&]|$)/.test(location.search))document.getElementById(${JSON.stringify(INTRO_ID)}).setAttribute("data-skip","");else s.setItem(k,"1")}catch(e){}})()`;

// The landing page's opening: the screen starts black, split into columns by
// faint grid lines (the line-grid motif from the site's art), and the
// columns lift away one after another, left to right, like a stage curtain
// going up. Hero's title lines rise into place as they clear (see
// .headlineText in Hero.module.css). Never blocks clicks (pointer-events:
// none) and is skipped entirely for reduced motion.
export default function SiteIntro() {
  return (
    <>
      {/* suppressHydrationWarning: the script below may add data-skip
          before React hydrates; the DOM's version should win. */}
      <div id={INTRO_ID} className={styles.intro} aria-hidden="true" suppressHydrationWarning>
        {Array.from({ length: PANEL_COUNT }, (_, i) => (
          <span key={i} className={styles.panel} style={{ "--panel": i } as CSSProperties} />
        ))}
      </div>
      <script dangerouslySetInnerHTML={{ __html: SKIP_IF_SEEN }} />
    </>
  );
}
