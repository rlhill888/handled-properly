"use client";

import { useState } from "react";
import { useOptimisticList } from "../useOptimisticList";
import { deleteTrustedPartner } from "./actions";
import Modal from "@/components/portal/Modal";
import EditTrustedPartnerForm from "./EditTrustedPartnerForm";
import styles from "@/styles/admin-shared.module.css";
import type { TrustedPartner } from "@/lib/data/site-content";

export default function TrustedPartnerList({ partners }: { partners: TrustedPartner[] }) {
  const { shown, remove } = useOptimisticList(partners);
  // Look the open item up in fresh props (not a snapshot from when the modal
  // opened) so the editor shows saved changes, e.g. a newly uploaded image.
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = partners.find((x) => x.id === editingId) ?? null;

  const handleDelete = (partner: TrustedPartner) => {
    if (!confirm(`Remove "${partner.name}" from the Trusted By list?`)) return;
    remove(partner.id, () => deleteTrustedPartner(partner.id), {
      key: `trusted-partner-delete:${partner.id}`,
      label: `Removing "${partner.name}"`,
    });
  };

  if (shown.length === 0) {
    return <p className={styles.emptyState}>No trusted partners yet.</p>;
  }

  return (
    <>
      <div className={styles.itemGrid}>
        {shown.map((partner) => (
          <div key={partner.id} className={styles.itemCard}>
            <div className={styles.itemCardHeader}>
              <span className={`${styles.itemCardMedia} ${styles.itemCardMediaContain}`}>
                {partner.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={partner.logoUrl} alt="" />
                ) : (
                  "No logo"
                )}
              </span>
              <div className={styles.itemCardBody}>
                <p className={styles.itemCardTitle}>{partner.name}</p>
              </div>
            </div>
            <div className={styles.itemCardActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => setEditingId(partner.id)}
              >
                Edit
              </button>
              <button
                type="button"
                className={styles.dangerButton}
                onClick={() => handleDelete(partner)}
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={editing !== null} onClose={() => setEditingId(null)} title="Edit Trusted Partner">
        {editing && <EditTrustedPartnerForm partner={editing} />}
      </Modal>
    </>
  );
}
