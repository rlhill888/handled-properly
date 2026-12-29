import CountdownClock from "./CountdownClock";
import { cx, Eyebrow, frame, theme, type Common, type WithPuck } from "./shared";
import styles from "./countdown.module.css";

// Countdown to an event. The admin types a wall-clock date
// and time in a named time zone ("7pm in New York"); it's converted to an
// instant here, on the server, so every visitor counts down to the same
// moment wherever they are.

export type CountdownFields = {
  label: string;
  date: string;
  time: string;
  timeZone: string;
  units: "dhms" | "dhm" | "d";
  finishedText: string;
  look: "plain" | "boxed" | "dark";
  size: "m" | "l";
  align: "left" | "center";
} & Common;

function zonedToEpoch(date: string, time: string, timeZone: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? "")) return null;
  const [h, m] = /^\d{1,2}:\d{2}$/.test(time ?? "") ? time.split(":").map(Number) : [0, 0];
  const [y, mo, d] = date.split("-").map(Number);
  const asUtc = Date.UTC(y, mo - 1, d, h, m);
  try {
    // The zone's offset at that moment: format the instant in the zone and
    // see how far its wall clock is from UTC's.
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", {
        timeZone,
        hourCycle: "h23",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
        .formatToParts(asUtc)
        .map((p) => [p.type, p.value]),
    );
    const wall = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
    return asUtc - (wall - asUtc);
  } catch {
    return asUtc;
  }
}

export function Countdown(props: WithPuck<CountdownFields>) {
  const { label, date, time, timeZone, units, finishedText, look, size, align } = props;
  return (
    <div {...frame(props)}>
      <div
        className={cx(styles.wrap, styles[`look_${look}`], styles[`size_${size}`], align === "center" && styles.align_center, look === "dark" && theme.dark)}
      >
        {label && <Eyebrow text={label} />}
        <CountdownClock target={zonedToEpoch(date, time, timeZone)} units={units} finishedText={finishedText} />
      </div>
    </div>
  );
}
