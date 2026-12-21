"use client";

import type { SaveError } from "./SaveStatusProvider";
import styles from "./SaveErrorToasts.module.css";

// Failed saves, pinned to the top of the screen. Deliberately not a modal:
// the page stays usable underneath, so a failure never blocks the user. Each
// card names what didn't save and why, with Retry and × (close, which puts
// that change back to what's stored).

const MAX_VISIBLE = 3;

export default function SaveErrorToasts({
  errors,
  onRetry,
  onDismiss,
}: {
  errors: SaveError[];
  onRetry: (error: SaveError) => void;
  onDismiss: (error: SaveError) => void;
}) {
  if (errors.length === 0) return null;

  // Newest on top: the most recent failure is the one the user just caused.
  const newestFirst = errors.slice().reverse();
  const visible = newestFirst.slice(0, MAX_VISIBLE);
  const hidden = newestFirst.length - visible.length;

  return (
    <div className={styles.region} role="region" aria-label="Save errors">
      {visible.map((error) => (
        <div key={error.key} className={styles.toast} role="alert">
          <div className={styles.body}>
            <span className={styles.eyebrow}>Couldn&apos;t save</span>
            <p className={styles.subject}>{error.label}</p>
            <p className={styles.message}>{error.message}</p>
            <div className={styles.footer}>
              <button type="button" className={styles.retryButton} onClick={() => onRetry(error)}>
                Retry
              </button>
              <span className={styles.hint}>{error.hint ?? "Closing undoes this change."}</span>
            </div>
          </div>
          <button
            type="button"
            className={styles.closeButton}
            aria-label={`Close — undo ${error.label}`}
            onClick={() => onDismiss(error)}
          >
            ×
          </button>
        </div>
      ))}
      {hidden > 0 && (
        <p className={styles.more}>
          + {hidden} more {hidden === 1 ? "change" : "changes"} didn&apos;t save
        </p>
      )}
    </div>
  );
}
