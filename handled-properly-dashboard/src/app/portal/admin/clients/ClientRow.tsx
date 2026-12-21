"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateClientRecord, inviteClient } from "./actions";
import AutosaveForm from "@/components/portal/save/AutosaveForm";
import { useSave } from "@/components/portal/save/useSave";
import styles from "@/styles/admin-shared.module.css";

export type ClientRowData = {
  clientId: string;
  contactId: string;
  name: string;
  email: string;
  phone: string | null;
  companyName: string | null;
  notes: string | null;
  authUserId: string | null;
  inviteStatus: string;
};

export default function ClientRow({ client }: { client: ClientRowData }) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const save = useSave();
  // Optimistic "invited" — holds until the refreshed row (new authUserId)
  // arrives or the user dismisses a failed invite.
  const [invitedFrom, setInvitedFrom] = useState<ClientRowData | null>(null);
  const invited = Boolean(client.authUserId) || invitedFrom === client;

  const handleInvite = () => {
    setInvitedFrom(client);
    void save(() => inviteClient(client.clientId), {
      key: `client-invite:${client.clientId}`,
      label: `Portal invite for ${client.name}`,
      rollback: () => {
      // An invite can fail AFTER the account was created (e.g. the email
      // didn't send), so refetch rather than assume nothing changed.
        setInvitedFrom(null);
        router.refresh();
      },
    }).then((ok) => {
      if (ok) router.refresh();
    });
  };

  return (
    <div className={styles.accordionItem}>
      <button
        type="button"
        className={styles.accordionHeader}
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
      >
        <span className={styles.accordionTitle}>{client.name}</span>
        {invited && (
          <span className={client.inviteStatus === "active" ? styles.badge : styles.badgeMuted}>
            {client.authUserId ? client.inviteStatus : "invited"}
          </span>
        )}
        <span
          className={`${styles.accordionChevron} ${expanded ? styles.accordionChevronOpen : ""}`}
          aria-hidden="true"
        >
          ▾
        </span>
      </button>

      {expanded && (
        <div className={styles.accordionBody}>
          {!editing ? (
            <>
              <table className={`${styles.table} ${styles.keyValueTable}`}>
                <tbody>
                  <tr>
                    <td>Email</td>
                    <td>{client.email}</td>
                  </tr>
                  <tr>
                    <td>Phone</td>
                    <td>{client.phone || "—"}</td>
                  </tr>
                  <tr>
                    <td>Company</td>
                    <td>{client.companyName || "—"}</td>
                  </tr>
                  {client.notes && (
                    <tr>
                      <td>Notes</td>
                      <td>{client.notes}</td>
                    </tr>
                  )}
                </tbody>
              </table>
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setEditing(true)}
                >
                  Edit
                </button>
                {!invited && (
                  <button type="button" className={styles.secondaryButton} onClick={handleInvite}>
                    Invite to Portal
                  </button>
                )}
              </div>
            </>
          ) : (
            <AutosaveForm
              action={updateClientRecord}
              saveKey={`client:${client.clientId}`}
              label={`Client details for ${client.name}`}
              className={styles.form}
            >
              <input type="hidden" name="client_id" value={client.clientId} />
              <input type="hidden" name="contact_id" value={client.contactId} />

              <div className={styles.formRow}>
                <div className={styles.field}>
                  <label className={styles.label}>Name</label>
                  <input name="name" defaultValue={client.name} required className={styles.input} />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Email</label>
                  <input
                    name="email"
                    type="email"
                    defaultValue={client.email}
                    required
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.field}>
                  <label className={styles.label}>Phone</label>
                  <input name="phone" defaultValue={client.phone ?? ""} className={styles.input} />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Company</label>
                  <input
                    name="company_name"
                    defaultValue={client.companyName ?? ""}
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.field}>
                <label className={styles.label}>Notes</label>
                <textarea name="notes" defaultValue={client.notes ?? ""} className={styles.textarea} />
              </div>

              <div className={styles.actions}>
                {/* Changes are already saved; this only closes the editor
                    (AutosaveForm flushes a pending save as it unmounts). */}
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setEditing(false)}
                >
                  Done
                </button>
              </div>
            </AutosaveForm>
          )}
        </div>
      )}
    </div>
  );
}
