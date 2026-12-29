"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { removePage } from "./actions";
import { removePost } from "../blog/actions";
import shared from "@/styles/admin-shared.module.css";
import { TrashIcon } from "../icons";
import styles from "./pages.module.css";

// The buttons at the bottom of a page card. `main` (Edit, View) comes from
// the server. Pages the admin made also get a bin button at the end of the
// row. Pressing it opens "Delete …?" along the bottom of the card, with
// Cancel / Delete page; Esc cancels.
export default function CardActions({
  kind = "page",
  slug,
  title,
  canDelete,
  main,
}: {
  kind?: "page" | "post";
  slug: string;
  title: string;
  canDelete: boolean;
  main: React.ReactNode;
}) {
  const noun = kind === "post" ? "post" : "page";
  const path = kind === "post" ? `/events/${slug}` : `/${slug}`;
  const [confirming, setConfirming] = useState(false);
  const binRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const id = useId();

  // Focus Cancel when the question appears, and go back to the bin after.
  useEffect(() => {
    if (confirming) cancelRef.current?.focus();
    else if (wasOpen.current) binRef.current?.focus();
    wasOpen.current = confirming;
  }, [confirming]);

  return (
    <>
      <div className={styles.mainActions}>
        {main}
        {canDelete && (
          <button
            ref={binRef}
            type="button"
            className={`${shared.secondaryButton} ${styles.binButton}`}
            aria-label={`Delete ${title}`}
            aria-expanded={confirming}
            title={`Delete ${noun}`}
            onClick={() => setConfirming((c) => !c)}
          >
            <TrashIcon />
          </button>
        )}
      </div>

      {confirming && (
        <form
          action={(kind === "post" ? removePost : removePage).bind(null, slug)}
          className={styles.confirm}
          aria-labelledby={`${id}-q`}
          aria-describedby={`${id}-d`}
          onKeyDown={(e) => e.key === "Escape" && setConfirming(false)}
        >
          <p id={`${id}-q`} className={styles.confirmTitle}>
            Delete &ldquo;{title}&rdquo;?
          </p>
          <p id={`${id}-d`} className={styles.confirmText}>
            Visitors will no longer be able to open {path}. This can&apos;t be undone.
          </p>
          <div className={styles.confirmButtons}>
            <button ref={cancelRef} type="button" className={`${shared.secondaryButton} ${styles.smallButton}`} onClick={() => setConfirming(false)}>
              Cancel
            </button>
            <ConfirmDelete noun={noun} />
          </div>
        </form>
      )}
    </>
  );
}

function ConfirmDelete({ noun }: { noun: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${shared.primaryButton} ${styles.smallButton} ${styles.dangerSolid}`} disabled={pending}>
      <TrashIcon />
      {pending ? "Deleting…" : `Delete ${noun}`}
    </button>
  );
}
