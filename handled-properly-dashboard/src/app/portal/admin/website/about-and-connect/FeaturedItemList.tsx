"use client";

import { useState } from "react";
import { useOptimisticList } from "../useOptimisticList";
import { deleteFeaturedItem, moveFeaturedItem } from "./actions";
import Modal from "@/components/portal/Modal";
import EditFeaturedItemForm from "./EditFeaturedItemForm";
import styles from "@/styles/admin-shared.module.css";
import type { FeaturedItem } from "@/lib/data/site-content";

export default function FeaturedItemList({ items }: { items: FeaturedItem[] }) {
  const { shown, remove, move } = useOptimisticList(items);
  // Look the open item up in fresh props (not a snapshot from when the modal
  // opened) so the editor shows saved changes, e.g. a newly uploaded image.
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = items.find((x) => x.id === editingId) ?? null;

  const handleDelete = (item: FeaturedItem) => {
    if (!confirm(`Remove "${item.title}"?`)) return;
    remove(item.id, () => deleteFeaturedItem(item.id), {
      key: `featured-item-delete:${item.id}`,
      label: `Removing "${item.title}"`,
    });
  };

  const handleMove = (item: FeaturedItem, direction: "up" | "down") => {
    move(item.id, direction, () => moveFeaturedItem(item.id, direction), {
      key: `featured-item-move:${item.id}`,
      label: "Reordering",
    });
  };

  if (shown.length === 0) {
    return <p className={styles.emptyState}>No featured items yet.</p>;
  }

  return (
    <>
      <div className={styles.itemGrid}>
        {shown.map((item, index) => (
          <div key={item.id} className={styles.itemCard}>
            <div className={styles.itemCardHeader}>
              <span className={styles.itemCardMedia}>
                {item.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.imageUrl} alt="" />
                ) : (
                  "No image"
                )}
              </span>
              <div className={styles.itemCardBody}>
                <p className={styles.itemCardTitle}>{item.title}</p>
                <p className={styles.itemCardSubtitle}>{item.linkUrl ?? "No link"}</p>
              </div>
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
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => setEditingId(item.id)}
              >
                Edit
              </button>
              <button
                type="button"
                className={styles.dangerButton}
                onClick={() => handleDelete(item)}
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={editing !== null} onClose={() => setEditingId(null)} title="Edit Featured Item">
        {editing && <EditFeaturedItemForm item={editing} />}
      </Modal>
    </>
  );
}
