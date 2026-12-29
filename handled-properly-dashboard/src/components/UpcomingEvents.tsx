import EventSlider from "@/components/EventSlider";
import PinIcon from "@/components/icons/PinIcon";
import Sparkles from "@/components/Sparkles";
import styles from "./UpcomingEvents.module.css";
import type { UpcomingEvent } from "@/lib/data/upcoming-events";

const ACTION_LABEL: Record<UpcomingEvent["action"], string> = {
  tickets: "Buy Tickets",
  info: "Learn More",
};

// Dates are plain days (YYYY-MM-DD): read and shown in UTC so the day
// never shifts with the server's or visitor's time zone.
function formatDate(date: string, options: Intl.DateTimeFormatOptions) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
}

const fullDate = (date: string) =>
  formatDate(date, { weekday: "long", month: "long", day: "numeric", year: "numeric" });

// A small white calendar tile (FEB / 13) for the photo's corner.
function DateTile({ date }: { date: string }) {
  return (
    <time dateTime={date} className={styles.dateTile}>
      <span className={styles.dateMonth} aria-hidden="true">
        {formatDate(date, { month: "short" })}
      </span>
      <span className={styles.dateDay} aria-hidden="true">
        {formatDate(date, { day: "numeric" })}
      </span>
      <span className={styles.srOnly}>{fullDate(date)}</span>
    </time>
  );
}

// Placeholders: these don't do anything yet. `shine` adds the band of
// light that sweeps across it every few seconds (the carousel's buttons).
function ActionButton({ action, shine = false }: { action: UpcomingEvent["action"]; shine?: boolean }) {
  return (
    <button
      type="button"
      className={`${styles.action} ${action === "tickets" ? styles.actionPrimary : styles.actionSecondary}`}
    >
      {shine && <span className={styles.actionSheen} aria-hidden="true" />}
      {ACTION_LABEL[action]}
    </button>
  );
}

function Location({ location }: { location: string }) {
  return (
    <>
      <PinIcon />
      {location}
    </>
  );
}

// Right under the About section: the events coming up, each with its
// photo, date, location and a Buy Tickets or Learn More button. Black,
// with the soft glow, faint grain and twinkling sparkles all the site's
// black sections share (Sparkles). Phones get the same
// one-at-a-time slider as Featured Events, but with the edges of the
// events before and after peeking in at the sides (EventSlider's peek);
// desktop a row of cards.
export default function UpcomingEvents({ events }: { events: UpcomingEvent[] }) {
  if (events.length === 0) return null;

  return (
    <section className={styles.section}>
      <Sparkles />

      <h2 className={styles.heading}>Upcoming Events</h2>

      {/* Desktop (hidden on mobile, see the CSS). */}
      <div className={styles.grid}>
        {events.map((event) => (
          <article key={event.id} className={styles.card}>
            <div className={styles.photo}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={event.imageUrl} alt="" className={styles.image} />
              <div className={styles.photoTile}>
                <DateTile date={event.date} />
              </div>
            </div>
            <div>
              <h3 className={styles.cardTitle}>{event.title}</h3>
              <p className={styles.location}>
                <Location location={event.location} />
              </p>
            </div>
            <div className={styles.cardAction}>
              <ActionButton action={event.action} />
            </div>
          </article>
        ))}
      </div>

      {/* Mobile (hides itself on desktop). The slider hides the photos,
          date tile included, from screen readers, so the date is also in
          the caption for them. */}
      <EventSlider
        label="Upcoming events"
        peek
        items={events.map((event) => ({
          id: event.id,
          title: event.title,
          imageUrl: event.imageUrl,
          badge: <DateTile date={event.date} />,
          detail: (
            <>
              <span className={styles.srOnly}>{fullDate(event.date)}, </span>
              <Location location={event.location} />
            </>
          ),
          action: <ActionButton action={event.action} shine />,
        }))}
      />
    </section>
  );
}
