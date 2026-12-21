"use client";

import { useState } from "react";
import { useOptimisticList } from "../useOptimisticList";
import { deleteValue, moveValue } from "./actions";
import Modal from "@/components/portal/Modal";
import EditValueForm from "./EditValueForm";
import styles from "@/styles/admin-shared.module.css";
import type { AboutValue } from "@/lib/data/site-content";

export default function ValueList({ items }: { items: AboutValue[] }) {
  const { shown, remove, move } = useOptimisticList(items);
  // Look the open item up in fresh props (not a snapshot from when the modal
  // opened) so the editor shows saved changes, e.g. a newly uploaded image.
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = items.find((x) => x.id === editingId) ?? null;

  const handleDelete = (item: AboutValue) => {
    if (!confirm(`Remove "${item.title}"?`)) return;
    remove(item.id, () => deleteValue(item.id), {
      key: `about-value-delete:${item.id}`,
      label: `Removing "${item.title}"`,
    });
  };

  const handleMove = (item: AboutValue, direction: "up" | "down") => {
    move(item.id, direction, () => moveValue(item.id, direction), {
      key: `about-value-move:${item.id}`,
      label: "Reordering",
    });
  };

  if (shown.length === 0) {
    return <p className={styles.emptyState}>No values yet.</p>;
  }

  return (
    <>
      <div className={styles.itemGrid}>
        {shown.map((item, index) => (
          <div key={item.id} className={styles.itemCard}>
            <div className={styles.itemCardBody}>
              <p className={styles.itemCardTitle}>{item.title}</p>
              {item.description && <p className={styles.itemCardDescription}>{item.description}</p>}
            </div>
            <div className={styles.itemCardActions}>
              <div className={styles.itemCardReorder}>
                <button
                  type="button"
                  className={styles.iconButton}
                  onClick={() => handleMove(item, "up")}
                  disabled={index === 0}
                  aria-label="Move up"
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={styles.iconButton}
                  onClick={() => handleMove(item, "down")}
                  disabled={index === shown.length - 1}
                  aria-label="Move down"
                >
                  ↓
                </button>
              </div>
              <button type="button" className={styles.secondaryButton} onClick={() => setEditingId(item.id)}>
                Edit
              </button>
              <button type="button" className={styles.dangerButton} onClick={() => handleDelete(item)}>
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={editing !== null} onClose={() => setEditingId(null)} title="Edit Value">
        {editing && <EditValueForm item={editing} />}
      </Modal>
    </>
  );
}
