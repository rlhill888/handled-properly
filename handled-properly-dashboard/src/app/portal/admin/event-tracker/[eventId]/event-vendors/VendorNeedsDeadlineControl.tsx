"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { setVendorNeedsDueDate } from "../../actions";
import { useSave } from "@/components/portal/save/useSave";
import CalendarIcon from "@/components/portal/CalendarIcon";
import ClockIcon from "@/components/portal/ClockIcon";
import InfoIcon from "@/components/portal/InfoIcon";
import styles from "@/styles/admin-shared.module.css";

function toDateValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function toTimeValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// An input icon overlaid on the left edge of a native date/time input —
// there's no shared "input with icon" primitive elsewhere in this app, so
// it's built inline here rather than as a new admin-shared.module.css class
// used by exactly one caller.
function toIso(date: string, time: string): string | null {
  return date ? new Date(`${date}T${time || "00:00"}`).toISOString() : null;
}

// Native date/time inputs fire a change per edited segment (typing the
// hour, then the minutes) — wait this long after the last one before saving.
const SAVE_DELAY_MS = 500;

function IconInput({
  icon,
  ...inputProps
}: { icon: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div style={{ position: "relative", flex: 1 }}>
      <span
        style={{
          position: "absolute",
          left: 12,
          top: "50%",
          transform: "translateY(-50%)",
          color: "var(--muted)",
          pointerEvents: "none",
          display: "flex",
        }}
      >
        {icon}
      </span>
      <input {...inputProps} className={styles.input} style={{ width: "100%", paddingLeft: 36 }} />
    </div>
  );
}

export default function VendorNeedsDeadlineControl({
  eventId,
  initialDueDate,
}: {
  eventId: string;
  initialDueDate: string | null;
}) {
  const router = useRouter();
  const save = useSave();
  const [expanded, setExpanded] = useState(false);
  const [date, setDate] = useState(toDateValue(initialDueDate));
  const [time, setTime] = useState(toTimeValue(initialDueDate));
  const lastSaved = useRef({ date: toDateValue(initialDueDate), time: toTimeValue(initialDueDate) });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Saves run one after another so a slow earlier save can't land after,
  // and overwrite, a later one.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const persist = (nextDate: string, nextTime: string) => {
    if (nextDate === lastSaved.current.date && nextTime === lastSaved.current.time) return;
    const previous = lastSaved.current;
    lastSaved.current = { date: nextDate, time: nextTime };
    queue.current = queue.current.then(() =>
      save(
        async () => {
          const result = await setVendorNeedsDueDate(eventId, toIso(nextDate, nextTime));
          if (!result?.error) router.refresh();
          return result;
        },
        {
          key: `vendor-needs-deadline:${eventId}`,
          label: "Item request deadline",
          rollback: () => {
            lastSaved.current = previous;
            setDate(previous.date);
            setTime(previous.time);
          },
        }
      )
    );
  };

  const scheduleSave = (nextDate: string, nextTime: string) => {
    if (timer.current) clearTimeout(timer.current);
    // No date yet = nothing to save (a time alone isn't a deadline).
    if (!nextDate) return;
    timer.current = setTimeout(() => {
      timer.current = null;
      persist(nextDate, nextTime);
    }, SAVE_DELAY_MS);
  };

  // Leaving the field saves right away instead of waiting out the delay.
  const flush = () => {
    if (!timer.current) return;
    clearTimeout(timer.current);
    timer.current = null;
    if (date) persist(date, time);
  };

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    setDate("");
    setTime("");
    persist("", "");
  };

  // What's on screen, not what's stored — the info line and Clear button
  // follow your edits immediately.
  const shownIso = toIso(date, time);

  return (
    <div className={styles.accordionItem} style={{ marginBottom: 16 }}>
      <button
        type="button"
        className={styles.accordionHeader}
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, textAlign: "left" }}>
          <span className={styles.iconBox} aria-hidden="true">
            <CalendarIcon size={16} />
          </span>
          <div>
            <div>
              <span className={styles.accordionTitle}>Item request deadline</span>{" "}
              <span className={styles.optional}>(Optional)</span>
            </div>
            <p className={styles.description} style={{ margin: 0, marginTop: 4, fontWeight: 400 }}>
              Set when vendors must submit their event item requirements.
            </p>
          </div>
        </div>
        <span
          className={`${styles.accordionChevron} ${expanded ? styles.accordionChevronOpen : ""}`}
          aria-hidden="true"
        >
          ▾
        </span>
      </button>

      {expanded && (
        <div className={styles.accordionBody}>
          <div className={styles.formRow}>
            <IconInput
              icon={<CalendarIcon size={14} />}
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                scheduleSave(e.target.value, time);
              }}
              onBlur={flush}
            />
            <IconInput
              icon={<ClockIcon size={14} />}
              type="time"
              value={time}
              onChange={(e) => {
                setTime(e.target.value);
                scheduleSave(date, e.target.value);
              }}
              onBlur={flush}
            />
          </div>

          {shownIso && (
            <div className={styles.actions}>
              <button type="button" className={styles.secondaryButton} onClick={clear}>
                Clear deadline
              </button>
            </div>
          )}

          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--muted)" }}>
            <InfoIcon size={14} />
            <p className={styles.description} style={{ margin: 0 }}>
              {shownIso
                ? `Vendors can no longer add items to their list after ${new Date(shownIso).toLocaleString()}.`
                : "No deadline set — vendors can add items at any time."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
