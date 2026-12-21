"use client";

import { updateValue } from "./actions";
import AutosaveForm from "@/components/portal/save/AutosaveForm";
import styles from "@/styles/admin-shared.module.css";
import type { AboutValue } from "@/lib/data/site-content";

export default function EditValueForm({ item }: { item: AboutValue }) {
  return (
    <AutosaveForm
      action={updateValue.bind(null, item.id)}
      saveKey={`about-value:${item.id}`}
      label={`Value "${item.title}"`}
      className={styles.form}
    >
      <EditValueFormFields item={item} />
    </AutosaveForm>
  );
}

function EditValueFormFields({ item }: { item: AboutValue }) {
  return (
    <>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="value-title-edit">
          Title
        </label>
        <input
          id="value-title-edit"
          name="title"
          required
          defaultValue={item.title}
          className={styles.input}
        />
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="value-description-edit">
          Description
        </label>
        <textarea
          id="value-description-edit"
          name="description"
          rows={3}
          defaultValue={item.description}
          className={styles.input}
        />
      </div>

    </>
  );
}
