"use client";

// TEMPORARY — screenshot-only preview of the save-error card inside the real
// portal shell (sidebar + page). Delete after sign-off.
import PortalSidebar from "@/components/PortalSidebar";
import SaveErrorToasts from "@/components/portal/save/SaveErrorToasts";
import { ADMIN_LINKS } from "@/lib/portal-nav";
import shell from "../portal/portal-shell.module.css";
import styles from "@/styles/admin-shared.module.css";

const noop = () => {};

export default function Preview() {
  return (
    <div className={shell.shell}>
      <PortalSidebar roleLabel="Admin" links={ADMIN_LINKS} />
      <main className={shell.content}>
        <div className={styles.page}>
          <div className={styles.header}>
            <div>
              <span className={styles.eyebrow}>Admin</span>
              <h1 className={styles.title}>Clients</h1>
            </div>
          </div>
          <div className={styles.card}>
            <div className={styles.form}>
              <div className={styles.field}>
                <label className={styles.label}>Name</label>
                <input className={styles.input} defaultValue="Jordan Ellis" />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Email</label>
                <input className={styles.input} defaultValue="jordan@example.com" />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Notes</label>
                <textarea className={styles.textarea} defaultValue="Prefers text over email." />
              </div>
            </div>
          </div>
        </div>
      </main>
      <SaveErrorToasts
        errors={[
          {
            key: "preview",
            label: "Client details",
            message: "Another contact already uses the email jordan@example.com.",
            retry: noop,
            dismiss: noop,
          },
        ]}
        onRetry={noop}
        onDismiss={noop}
      />
    </div>
  );
}
