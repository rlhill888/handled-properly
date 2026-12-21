import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import AboutIntro from "@/components/AboutIntro";
import UpcomingEvents from "@/components/UpcomingEvents";
import BuiltForMoments from "@/components/BuiltForMoments";
import TrustedBy from "@/components/TrustedBy";
import Services from "@/components/Services";
import HowItWorks from "@/components/HowItWorks";
import FeaturedEvents from "@/components/FeaturedEvents";
import ClosingCta from "@/components/ClosingCta";
import Footer from "@/components/Footer";
import AmbientBackground from "@/components/AmbientBackground";
import SiteIntro from "@/components/SiteIntro";
import { getTrustedPartners, getFeaturedBlogPosts } from "@/lib/data/site-content";
import { PLACEHOLDER_UPCOMING_EVENTS } from "@/lib/data/upcoming-events";
import styles from "./page.module.css";

// Admin-edited content (Trusted By, Featured Events) must show up on the
// next page load, not just the next deploy -- without this, Next prerenders
// the page once at build time as static HTML (see the "○ /" build output)
// since nothing here otherwise triggers dynamic rendering.
export const dynamic = "force-dynamic";

// The landing page is branded as Anthony Serrano; the rest of the site
// (and the root layout's metadata) still says Handled Properly.
const BRAND_NAME = "Anthony Serrano";

export const metadata: Metadata = {
  title: BRAND_NAME,
  description: "Event producer, creative director and event planner.",
};

export default async function Home() {
  const [partners, featuredPosts] = await Promise.all([
    getTrustedPartners(),
    getFeaturedBlogPosts(4),
  ]);

  return (
    <main className={styles.main}>
      {/* First, so its script runs as early as possible (see SiteIntro). */}
      <SiteIntro />
      <AmbientBackground />
      <Navbar brandName={BRAND_NAME} awaitScrollOnMobile />
      <div className={styles.hero}>
        <Hero />
      </div>
      <div className={styles.aboutIntro}>
        <AboutIntro />
      </div>
      <div className={styles.upcomingEvents}>
        <UpcomingEvents events={PLACEHOLDER_UPCOMING_EVENTS} />
      </div>
      <div className={styles.builtForMoments}>
        <BuiltForMoments />
      </div>
      {/* HowItWorks pins itself (position: sticky) while its own
          scroll-linked progress crossfades between steps; a reveal
          wrapper's persistent `transform` on its visible state would
          change the sticky element's containing block in some browsers,
          breaking the pin. Its own crossfade already provides the
          "reveal" here. */}
      <div className={styles.howItWorks}>
        <HowItWorks />
      </div>
      {/* TrustedBy/Services/FeaturedEvents each reveal their own pieces
          internally (per card/logo, staggered) rather than being wrapped
          as one lump here -- matches how bjp-vending-website's homepage
          applies ScrollReveal at the individual-block level. */}
      <div className={styles.trustedBy}>
        <TrustedBy partners={partners} />
      </div>
      <div className={styles.services}>
        <Services />
      </div>
      {/* Placed by `order` in page.module.css, not by its position here:
          right after the BuiltForMoments wrapper. */}
      <div className={styles.featuredEvents}>
        <FeaturedEvents posts={featuredPosts} />
      </div>
      <div className={styles.closingCta}>
        <ClosingCta />
      </div>
      <div className={styles.footer}>
        <Footer brandName={BRAND_NAME} />
      </div>
    </main>
  );
}
