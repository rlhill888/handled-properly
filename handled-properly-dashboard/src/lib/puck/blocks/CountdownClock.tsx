"use client";

import { useEffect, useState } from "react";
import styles from "./countdown.module.css";

// The one block that needs JavaScript in the browser. It
// receives a plain number (the target as epoch ms), never Puck's context,
// because a Server Component can only pass serialisable props to a
// Client Component. Renders "--" until mounted so the server HTML and the
// first client render match.
export default function CountdownClock({
  target,
  units,
  finishedText,
}: {
  target: number | null;
  units: "dhms" | "dhm" | "d";
  finishedText: string;
}) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  const left = target != null && now != null ? Math.max(0, target - now) : null;
  if (left === 0 && finishedText) return <p className={styles.finished}>{finishedText}</p>;

  const parts = [
    { label: "Days", value: left == null ? null : Math.floor(left / 86_400_000) },
    { label: "Hours", value: left == null ? null : Math.floor(left / 3_600_000) % 24 },
    { label: "Minutes", value: left == null ? null : Math.floor(left / 60_000) % 60 },
    { label: "Seconds", value: left == null ? null : Math.floor(left / 1000) % 60 },
  ].slice(0, units === "dhms" ? 4 : units === "dhm" ? 3 : 1);

  return (
    <div className={styles.clock} role="timer" aria-live="off">
      {parts.map((p) => (
        <div key={p.label} className={styles.unit}>
          <span className={styles.value}>{p.value == null ? "--" : String(p.value).padStart(2, "0")}</span>
          <span className={styles.label}>{p.label}</span>
        </div>
      ))}
    </div>
  );
}
