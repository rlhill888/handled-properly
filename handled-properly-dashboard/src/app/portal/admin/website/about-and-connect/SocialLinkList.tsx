"use client";

import { useState } from "react";
import { useOptimisticList } from "../useOptimisticList";
import { deleteSocialLink, moveSocialLink } from "./actions";
import Modal from "@/components/portal/Modal";
import EditSocialLinkForm from "./EditSocialLinkForm";
import styles from "@/styles/admin-shared.module.css";
import type { SocialLink } from "@/lib/data/site-content";

export default function SocialLinkList({ links }: { links: SocialLink[] }) {
  const { shown, remove, move } = useOptimisticList(links);
  // Look the open item up in fresh props (not a snapshot from when the modal
  // opened) so the editor shows saved changes, e.g. a newly uploaded image.
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = links.find((x) => x.id === editingId) ?? null;

  const handleDelete = (link: SocialLink) => {
    if (!confirm("Remove this social link?")) return;
    remove(link.id, () => deleteSocialLink(link.id), {
      key: `social-link-delete:${link.id}`,
      label: "Removing a social link",
    });
  };

  const handleMove = (link: SocialLink, direction: "up" | "down") => {
    move(link.id, direction, () => moveSocialLink(link.id, direction), {
      key: `social-link-move:${link.id}`,
      label: "Reordering",
    });
  };

  if (shown.length === 0) {
    return <p className={styles.emptyState}>No social links yet.</p>;
  }

  return (
    <>
      <div className={styles.itemGrid}>
        {shown.map((link, index) => (
          <div key={link.id} className={styles.itemCard}>
            <div className={styles.itemCardHeader}>
              <span className={`${styles.itemCardMedia} ${styles.itemCardMediaContain}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={link.iconUrl} alt="" />
              </span>
              <div className={styles.itemCardBody}>
                <p className={styles.itemCardTitle}>{link.url}</p>
              </div>
            </div>
            <div className={styles.itemCardActions}>
              <div className={styles.itemCardReorder}>
                <button
                  type="button"
                  className={styles.iconButton}
                  onClick={() => handleMove(link, "up")}
                  disabled={index === 0}
                  aria-label="Move up"
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={styles.iconButton}
                  onClick={() => handleMove(link, "down")}
                  disabled={index === shown.length - 1}
                  aria-label="Move down"
                >
                  ↓
                </button>
              </div>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => setEditingId(link.id)}
              >
                Edit
              </button>
              <button
                type="button"
                className={styles.dangerButton}
                onClick={() => handleDelete(link)}
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={editing !== null} onClose={() => setEditingId(null)} title="Edit Social Link">
        {editing && <EditSocialLinkForm link={editing} />}
      </Modal>
    </>
  );
}
