"use client";

import { useState } from "react";
import { submitRequestText } from "../../actions";
import { useSave } from "@/components/portal/save/useSave";
import styles from "@/styles/admin-shared.module.css";

// A one-time submission, so it keeps its explicit Submit button. Failures go
// to the shared save-error popup (Retry re-sends the same response); the
// typed response stays in the box either way, so nothing is lost.
export default function RequestTextForm({
  requestId,
  defaultValue,
}: {
  requestId: string;
  defaultValue: string | null;
}) {
  const save = useSave();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setSubmitting(true);
    void save(() => submitRequestText(requestId, null, formData), {
      key: `request-text:${requestId}`,
      label: "Your response",
      hint: "Your response is still in the box.",
    }).finally(() => setSubmitting(false));
  };

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="response_text">
          Response
        </label>
        <textarea
          id="response_text"
          name="response_text"
          required
          className={styles.textarea}
          defaultValue={defaultValue ?? ""}
        />
      </div>
      <div className={styles.actions}>
        <button type="submit" className={styles.primaryButton} disabled={submitting}>
          {submitting ? "Submitting…" : "Submit"}
        </button>
      </div>
    </form>
  );
}
