"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Modal from "@/components/portal/Modal";
import { inviteClient } from "./actions";
import { useSave } from "@/components/portal/save/useSave";
import styles from "@/styles/admin-shared.module.css";

// Shown right after a Client is created (NewClientButton) or an Application
// is converted (ApplicationRow) — a one-time nudge to invite them to the
// Client Portal immediately, with an easy way to skip and invite later from
// their row on this same page (see ClientRow's own "Invite to Portal"
// button, which calls the same inviteClient action).
export default function InvitePromptModal({
  client,
  onClose,
}: {
  client: { id: string; name: string } | null;
  onClose: () => void;
}) {
  const save = useSave();
  const router = useRouter();
  // Flips to the "Invited" confirmation immediately; a failed invite shows
  // the save-error popup, and dismissing it flips back.
  const [inviteSent, setInviteSent] = useState(false);

  const handleClose = () => {
    onClose();
    setInviteSent(false);
  };

  const handleInviteNow = () => {
    if (!client) return;
    setInviteSent(true);
    void save(() => inviteClient(client.id), {
      key: `client-invite:${client.id}`,
      label: `Portal invite for ${client.name}`,
      rollback: () => {
      // An invite can fail AFTER the account was created (e.g. the email
      // didn't send), so refetch rather than assume nothing changed.
        setInviteSent(false);
        router.refresh();
      },
    });
  };

  return (
    <Modal open={client !== null} onClose={handleClose} title={inviteSent ? "Invited" : "Invite to Portal"}>
      {client && (
        <div className={styles.form}>
          {inviteSent ? (
            <>
              <p className={styles.description}>{client.name} has been invited to the Client Portal.</p>
              <div className={styles.actions}>
                <button type="button" className={styles.secondaryButton} onClick={handleClose}>
                  Done
                </button>
              </div>
            </>
          ) : (
            <>
              <p className={styles.description}>
                {client.name} was added as a client. Invite them to the Client Portal now? You can
                always invite them later.
              </p>
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={handleInviteNow}
                >
                  Invite Now
                </button>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={handleClose}
                >
                  Invite Later
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
