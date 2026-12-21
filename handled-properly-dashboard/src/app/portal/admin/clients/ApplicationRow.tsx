"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  getOrGenerateApplicationSummary,
  convertApplicationToClient,
  declineApplication,
} from "./applications-actions";
import InvitePromptModal from "./InvitePromptModal";
import { useSave } from "@/components/portal/save/useSave";
import styles from "@/styles/admin-shared.module.css";

export type ApplicationRowData = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  companyName: string | null;
  eventDate: string | null;
  guestCount: number | null;
  location: string | null;
  budget: string | null;
  message: string;
  status: "pending" | "converted" | "declined";
  aiSummary: string | null;
  submittedAt: string;
};

export default function ApplicationRow({ application }: { application: ApplicationRowData }) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [summary, setSummary] = useState(application.aiSummary);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [isSummarizing, startSummarize] = useTransition();
  const save = useSave();
  // Optimistic status after Convert/Decline — applies until the refreshed
  // row arrives (a new `application` object) or a failure is dismissed.
  const [statusOverride, setStatusOverride] = useState<{
    from: ApplicationRowData;
    to: ApplicationRowData["status"];
  } | null>(null);
  const status = statusOverride && statusOverride.from === application ? statusOverride.to : application.status;
  const [convertedClient, setConvertedClient] = useState<{ id: string; name: string } | null>(null);

  const toggleExpanded = () => {
    const next = !expanded;
    setExpanded(next);
    if (next && !summary) {
      setSummaryError(null);
      startSummarize(async () => {
        const result = await getOrGenerateApplicationSummary(application.id);
        if ("error" in result) setSummaryError(result.error);
        else setSummary(result.summary);
      });
    }
  };

  const handleConvert = () => {
    setStatusOverride({ from: application, to: "converted" });
    void save(
      async () => {
        const result = await convertApplicationToClient(application.id);
        // Don't router.refresh() yet — the applications query filters out
        // converted rows, so an immediate refresh would unmount this row
        // (and the invite prompt below) before the admin can act on it.
        // Refresh only once they've closed the prompt instead.
        if (result && "client" in result) setConvertedClient(result.client);
        return result;
      },
      {
        key: `application:${application.id}`,
        label: `Converting ${application.name} to a client`,
        rollback: () => setStatusOverride(null),
      }
    );
  };

  const handleDecline = () => {
    if (!confirm("Decline this application?")) return;
    setStatusOverride({ from: application, to: "declined" });
    void save(() => declineApplication(application.id), {
      key: `application:${application.id}`,
      label: `Declining ${application.name}'s application`,
      rollback: () => setStatusOverride(null),
    }).then((ok) => {
      if (ok) router.refresh();
    });
  };

  return (
    <div className={styles.accordionItem}>
      <button
        type="button"
        className={styles.accordionHeader}
        onClick={toggleExpanded}
        aria-expanded={expanded}
      >
        <span className={styles.accordionTitle}>{application.name}</span>
        <span className={styles.metaRow}>
          {status === "declined" && <span className={styles.badgeMuted}>Declined</span>}
          {status === "converted" && application.status !== "converted" && (
            <span className={styles.badge}>Converted</span>
          )}
          <span className={styles.badgeMuted}>
            {new Date(application.submittedAt).toLocaleDateString()}
          </span>
          <span
            className={`${styles.accordionChevron} ${expanded ? styles.accordionChevronOpen : ""}`}
            aria-hidden="true"
          >
            ▾
          </span>
        </span>
      </button>

      {expanded && (
        <div className={styles.accordionBody}>
          {isSummarizing && <p className={styles.emptyState}>Summarizing…</p>}
          {summaryError && <p className={styles.error}>{summaryError}</p>}
          {summary && !isSummarizing && (
            <p className={styles.description} style={{ margin: 0 }}>
              {summary}
            </p>
          )}

          <table className={`${styles.table} ${styles.keyValueTable}`}>
            <tbody>
              <tr>
                <td>Email</td>
                <td>{application.email}</td>
              </tr>
              <tr>
                <td>Phone</td>
                <td>{application.phone || "—"}</td>
              </tr>
              <tr>
                <td>Company</td>
                <td>{application.companyName || "—"}</td>
              </tr>
              <tr>
                <td>Event date</td>
                <td>{application.eventDate || "—"}</td>
              </tr>
              <tr>
                <td>Guest count</td>
                <td>{application.guestCount ?? "—"}</td>
              </tr>
              <tr>
                <td>Location</td>
                <td>{application.location || "—"}</td>
              </tr>
              <tr>
                <td>Budget</td>
                <td>{application.budget || "—"}</td>
              </tr>
              <tr>
                <td>Message</td>
                <td>{application.message}</td>
              </tr>
            </tbody>
          </table>

          {status === "pending" && (
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={handleConvert}
              >
                Convert to Client
              </button>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={handleDecline}
              >
                Decline
              </button>
            </div>
          )}
        </div>
      )}

      <InvitePromptModal
        client={convertedClient}
        onClose={() => {
          setConvertedClient(null);
          router.refresh();
        }}
      />
    </div>
  );
}
