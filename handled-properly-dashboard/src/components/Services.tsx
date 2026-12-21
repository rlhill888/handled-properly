import Link from "next/link";
import ScrollReveal from "@/components/ScrollReveal";
import ServiceIcon, { type ServiceIconName } from "@/components/icons/ServiceIcon";
import styles from "./Services.module.css";

type Service = { icon: ServiceIconName; title: string; description: string };

// The four areas Anthony works in, as on his previous site.
const AREAS: Service[] = [
  {
    icon: "events",
    title: "Events",
    description:
      "We plan and produce experiences start to finish — including concerts, weddings, festivals, album releases, birthdays, graduations, Fashion Week, Art Basel, Coachella, F1, and more. Every detail is handled to bring your vision to life at the highest level.",
  },
  {
    icon: "concierge",
    title: "Concierge",
    description:
      "We provide full-service concierge support including private drivers, exotic and black car services, security, travel coordination, VIP access, nightlife experiences, and personalized day-to-day planning.",
  },
  {
    icon: "sourcing",
    title: "Sourcing",
    description:
      "We connect you with the right people and resources to execute flawlessly — from personal assistants and staffing to models, castings, and full-scale production teams. We also assist with business setup, contracts, systems, and operational structure.",
  },
  {
    icon: "media",
    title: "Media/Press",
    description:
      "We elevate your brand through strategic media and storytelling — including photoshoots, campaigns, commercial production, press coverage, paparazzi access, and full branding and marketing support to maximize your visibility.",
  },
];

// The services list from the same site.
const SERVICES: Service[] = [
  {
    icon: "production",
    title: "Full-Service Production",
    description:
      "From concept to execution, we deliver seamless, high-impact experiences. Every detail is handled with precision — featuring top-tier models, elite stylists, and visually striking production that commands attention.",
  },
  {
    icon: "press",
    title: "Campaigns & Press",
    description:
      "Strategic storytelling meets global reach. We craft tailored PR campaigns that position your brand for visibility across leading outlets such as Vogue, Forbes, and beyond.",
  },
  {
    icon: "luxury",
    title: "Luxury Add-Ons & Enhancements",
    description: "Elevate your experience with curated, high-touch services designed to stand out.",
  },
  {
    icon: "photo",
    title: "Photography & Videography",
    description: "Editorial-grade content built for campaigns, press, and social dominance.",
  },
  {
    icon: "vip",
    title: "VIP Experiences",
    description: "Concierge, yachts, private security, and white-glove hospitality.",
  },
  {
    icon: "celebrity",
    title: "Celebrity Placements",
    description: "A-list hosts, appearances, meet-and-greets, and live performances.",
  },
  {
    icon: "popup",
    title: "Pop-Up Activations",
    description: "Immersive brand moments designed for visibility and engagement.",
  },
];

// What Anthony does: a heading, the four areas he works in as cards, then
// the full list of services, each with an icon of what it is. The areas
// and the list each fade in as they're reached (see ScrollReveal).
export default function Services() {
  return (
    <section className={styles.section}>
      <ScrollReveal>
        <div className={styles.header}>
          <p className={styles.eyebrow}>Services</p>
          <h2 className={styles.heading}>Creating experiences &amp; elevating brands.</h2>
        </div>

        <div className={styles.areas}>
          {AREAS.map((area) => (
            <div key={area.title} className={styles.card}>
              <span className={styles.icon}>
                <ServiceIcon name={area.icon} size={20} />
              </span>
              <h3 className={styles.title}>{area.title}</h3>
              <p className={styles.description}>{area.description}</p>
            </div>
          ))}
        </div>
      </ScrollReveal>

      <ScrollReveal className={styles.more}>
        <h3 className={styles.moreHeading}>What we offer</h3>
        <ul className={styles.list}>
          {SERVICES.map((service) => (
            <li key={service.title} className={styles.item}>
              <span className={styles.itemIcon}>
                <ServiceIcon name={service.icon} size={16} />
              </span>
              <div>
                <p className={styles.itemTitle}>{service.title}</p>
                <p className={styles.itemDescription}>{service.description}</p>
              </div>
            </li>
          ))}
          <li className={styles.item}>
            <span className={styles.itemIcon}>
              <ServiceIcon name="more" size={16} />
            </span>
            <div>
              <p className={styles.itemTitle}>And more</p>
              <p className={styles.itemDescription}>
                Have something else in mind?{" "}
                <Link href="/get-started" className={styles.itemLink}>
                  Let&apos;s talk.
                </Link>
              </p>
            </div>
          </li>
        </ul>
      </ScrollReveal>
    </section>
  );
}
