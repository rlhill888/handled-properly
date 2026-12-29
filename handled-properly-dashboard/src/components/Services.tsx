import Link from "next/link";
import EventSlider from "@/components/EventSlider";
import ScrollReveal from "@/components/ScrollReveal";
import ServiceIcon, { type ServiceIconName } from "@/components/icons/ServiceIcon";
import styles from "./Services.module.css";

type Service = { icon: ServiceIconName; title: string; description: string };

// A service in "What we offer", with the photo its slide shows on phones
// (in public/services; 1200 x 900, 4:3, the slide's shape). The photos are
// from Unsplash (free to use, no credit needed); swap in Anthony's own by
// replacing the files.
type Offer = Service & { photo: string };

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
const SERVICES: Offer[] = [
  {
    icon: "production",
    title: "Full-Service Production",
    photo: "/services/full-service-production.jpg",
    description:
      "From concept to execution, we deliver seamless, high-impact experiences. Every detail is handled with precision — featuring top-tier models, elite stylists, and visually striking production that commands attention.",
  },
  {
    icon: "press",
    title: "Campaigns & Press",
    photo: "/services/campaigns-and-press.jpg",
    description:
      "Strategic storytelling meets global reach. We craft tailored PR campaigns that position your brand for visibility across leading outlets such as Vogue, Forbes, and beyond.",
  },
  {
    icon: "luxury",
    title: "Luxury Add-Ons & Enhancements",
    photo: "/services/luxury-add-ons.jpg",
    description: "Elevate your experience with curated, high-touch services designed to stand out.",
  },
  {
    icon: "photo",
    title: "Photography & Videography",
    photo: "/services/photography-and-videography.jpg",
    description: "Editorial-grade content built for campaigns, press, and social dominance.",
  },
  {
    icon: "vip",
    title: "VIP Experiences",
    photo: "/services/vip-experiences.jpg",
    description: "Concierge, yachts, private security, and white-glove hospitality.",
  },
  {
    icon: "celebrity",
    title: "Celebrity Placements",
    photo: "/services/celebrity-placements.jpg",
    description: "A-list hosts, appearances, meet-and-greets, and live performances.",
  },
  {
    icon: "popup",
    title: "Pop-Up Activations",
    photo: "/services/pop-up-activations.jpg",
    description: "Immersive brand moments designed for visibility and engagement.",
  },
];

// The last entry in "What we offer", after the services.
const AND_MORE = {
  title: "And more",
  photo: "/services/and-more.jpg",
  description: (
    <>
      Have something else in mind?{" "}
      <Link href="/get-started" className={styles.itemLink}>
        Let&apos;s talk.
      </Link>
    </>
  ),
};

// What Anthony does: a heading, the four areas he works in as cards, then
// "What we offer", every service with an icon of what it is: a list on
// desktop, and on phones a slideshow (EventSlider), one service at a time
// with a photo of each. The areas and the services each fade in as
// they're reached (see ScrollReveal).
export default function Services() {
  const slides = [
    ...SERVICES.map((service) => ({
      id: service.title,
      title: service.title,
      detail: service.description,
      imageUrl: service.photo,
      badge: <SlideIcon name={service.icon} />,
    })),
    {
      id: AND_MORE.title,
      title: AND_MORE.title,
      detail: AND_MORE.description,
      imageUrl: AND_MORE.photo,
      badge: <SlideIcon name="more" />,
    },
  ];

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
              <p className={styles.itemTitle}>{AND_MORE.title}</p>
              <p className={styles.itemDescription}>{AND_MORE.description}</p>
            </div>
          </li>
        </ul>
        {/* Phones only (it hides itself from 900px, where the list above
            shows instead). Slower than the event sliders, to give time to
            read each description. */}
        <EventSlider
          items={slides}
          label="What we offer"
          itemName="service"
          layout="text"
          advanceEveryMs={7000}
          deferImages
        />
      </ScrollReveal>
    </section>
  );
}

// The service's icon over the top-left corner of its photo: black on a
// white square, so it shows on any photo.
function SlideIcon({ name }: { name: ServiceIconName }) {
  return (
    <span className={styles.slideIcon}>
      <ServiceIcon name={name} size={16} />
    </span>
  );
}
