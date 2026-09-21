"use client";

import { useActionState, useRef, useEffect, useState } from "react";
import { createContact, type ActionState } from "./actions";
import SubmitButton from "@/components/portal/SubmitButton";
import styles from "@/styles/admin-shared.module.css";

let nextRowId = 0;
function emptyRow() {
  return { id: nextRowId++, key: "", value: "" };
}

export default function NewContactForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(createContact, null);
  const formRef = useRef<HTMLFormElement>(null);
  const previousState = useRef<ActionState>(null);
  const [details, setDetails] = useState([emptyRow()]);

  useEffect(() => {
    if (previousState.current !== null && state === null) {
      formRef.current?.reset();
      setDetails([emptyRow()]);
    }
    previousState.current = state;
  }, [state]);

  const updateRow = (id: number, field: "key" | "value", text: string) => {
    setDetails((rows) => rows.map((row) => (row.id === id ? { ...row, [field]: text } : row)));
  };

  const removeRow = (id: number) => {
    setDetails((rows) => (rows.length > 1 ? rows.filter((row) => row.id !== id) : rows));
  };

  return (
    <form ref={formRef} action={formAction} className={styles.form}>
      {state?.error && <p className={styles.error}>{state.error}</p>}

      <div className={styles.formRow}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="contact-name">
            Name
          </label>
          <input id="contact-name" name="name" required className={styles.input} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="contact-email">
            Email
          </label>
          <input id="contact-email" name="email" type="email" required className={styles.input} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="contact-phone">
            Phone <span className={styles.optional}>(optional)</span>
          </label>
          <input id="contact-phone" name="phone" className={styles.input} />
        </div>
      </div>

      <div className={styles.field}>
        <span className={styles.label}>
          Additional details <span className={styles.optional}>(optional)</span>
        </span>
        <div className={styles.detailRows}>
          {details.map((row) => (
            <div key={row.id} className={styles.detailRow}>
              <input
                aria-label="Detail label"
                placeholder="Label (e.g. Instagram)"
                name="detailKey"
                value={row.key}
                onChange={(e) => updateRow(row.id, "key", e.target.value)}
                className={styles.input}
              />
              <input
                aria-label="Detail value"
                placeholder="Value"
                name="detailValue"
                value={row.value}
                onChange={(e) => updateRow(row.id, "value", e.target.value)}
                className={styles.input}
              />
              <button
                type="button"
                className={styles.iconButton}
                aria-label="Remove detail"
                onClick={() => removeRow(row.id)}
                disabled={details.length === 1}
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          className={styles.secondaryButton}
          style={{ marginTop: 8 }}
          onClick={() => setDetails((rows) => [...rows, emptyRow()])}
        >
          + Add detail
        </button>
      </div>

      <div className={styles.actions}>
        <SubmitButton pendingLabel="Adding…">Add Contact</SubmitButton>
      </div>
    </form>
  );
}
