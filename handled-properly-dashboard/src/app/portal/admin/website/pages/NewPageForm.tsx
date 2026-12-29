"use client";

import { useActionState, useState } from "react";
import { createPage } from "./actions";
import { createPost } from "../blog/actions";
import shared from "@/styles/admin-shared.module.css";
import styles from "./pages.module.css";

// The same short form creates a page (at /its-address) or an Events Blog
// post (at /events/its-address). Either way it then opens the editor.
const TEXT = {
  page: { title: "Page title", titleExample: "e.g. Weddings", prefix: "/", slugExample: "weddings" },
  post: { title: "Post title", titleExample: "e.g. Spring wedding at the gardens", prefix: "/events/", slugExample: "spring-wedding" },
};

export default function NewPageForm({ kind = "page", onCancel }: { kind?: "page" | "post"; onCancel: () => void }) {
  const t = TEXT[kind];
  const [state, action, pending] = useActionState(kind === "post" ? createPost : createPage, null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);

  const autoSlug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return (
    <form action={action} className={styles.form}>
      {state?.error && <p className={shared.error}>{state.error}</p>}

      <div className={styles.fields}>
        <label className={styles.field}>
          <span className={styles.label}>{t.title}</span>
          <input
            className={shared.input}
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.titleExample}
            required
            autoFocus
          />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Web address</span>
          <span className={styles.urlInput}>
            <span className={styles.urlPrefix} aria-hidden="true">
              {t.prefix}
            </span>
            <input
              className={shared.input}
              style={{ paddingLeft: kind === "post" ? 72 : undefined }}
              name="slug"
              value={slugTouched ? slug : autoSlug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              placeholder={t.slugExample}
              required
            />
          </span>
          <span className={styles.hint}>Filled in from the title. Change it if you like.</span>
        </label>
      </div>

      <div className={styles.submitRow}>
        <button className={shared.secondaryButton} type="button" onClick={onCancel}>
          Cancel
        </button>
        <button className={shared.primaryButton} type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create and open editor"}
        </button>
      </div>
    </form>
  );
}
