"use client";

import { useEffect, useRef, useState } from "react";
import shared from "@/styles/admin-shared.module.css";
import site from "../website.module.css";
import NewPageForm from "./NewPageForm";
import styles from "./pages.module.css";

// The top of Website › Pages: the heading (`intro`, from the server) and
// the "+ New page" button, which opens the create form in a modal (the
// native <dialog>: it dims the page, keeps keyboard focus inside, and
// closes on Esc). Cancel or a click on the dimmed page also closes it.
// ?new=1 (the Website screen's "+ New page") opens it straight away.
const TEXT = {
  page: { button: "New page", title: "Create a new page", text: "It opens in the editor as a blank page, ready for blocks." },
  post: { button: "New post", title: "Write a new post", text: "It opens in the editor. Add the event's details in the side panel, then build the write-up from blocks." },
};

export default function PagesTop({ intro, startOpen, kind = "page" }: { intro: React.ReactNode; startOpen: boolean; kind?: "page" | "post" }) {
  const t = TEXT[kind];
  const [open, setOpen] = useState(startOpen);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const pressedOnBackdrop = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLInputElement>("input[name='title']")?.focus();
    }
    if (!open && dialog.open) dialog.close();
    if (!open) {
      // Drop ?new=1 so a reload doesn't open the form again.
      if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
    }
  }, [open]);

  return (
    <>
      <div className={site.header}>
        {intro}
        <button
          ref={buttonRef}
          type="button"
          className={`${shared.primaryButton} ${site.buttonWithIcon}`}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          <span aria-hidden="true" className={site.plus}>
            +
          </span>
          {t.button}
        </button>
      </div>

      <dialog
        ref={dialogRef}
        id="new-page-dialog"
        className={styles.modal}
        aria-labelledby="new-page"
        onClose={() => {
          setOpen(false);
          buttonRef.current?.focus();
        }}
        // Only a click that starts and ends on the dimmed area closes it, so
        // selecting text in a field and letting go outside doesn't.
        onMouseDown={(e) => {
          pressedOnBackdrop.current = e.target === e.currentTarget;
        }}
        onClick={(e) => {
          if (pressedOnBackdrop.current && e.target === e.currentTarget) setOpen(false);
        }}
      >
        {open && (
          <div className={styles.modalBody}>
            <h2 id="new-page" className={styles.modalTitle}>
              {t.title}
            </h2>
            <p className={styles.modalText}>{t.text}</p>
            <NewPageForm kind={kind} onCancel={() => setOpen(false)} />
          </div>
        )}
      </dialog>
    </>
  );
}
