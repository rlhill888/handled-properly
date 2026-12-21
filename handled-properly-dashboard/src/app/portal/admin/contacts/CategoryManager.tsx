"use client";

import { useState } from "react";
import { deleteCategory } from "./actions";
import { useSave } from "@/components/portal/save/useSave";
import styles from "@/styles/admin-shared.module.css";

export default function CategoryManager({
  categories,
}: {
  categories: { id: string; name: string }[];
}) {
  const save = useSave();
  // Hidden immediately on delete; reappears only if the delete fails and the
  // error is dismissed. Ids for categories that are gone from props anyway
  // are harmless.
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const visible = categories.filter((c) => !deletedIds.includes(c.id));

  const handleDelete = (categoryId: string, name: string) => {
    if (!confirm(`Delete "${name}"? It will be removed from any contacts tagged with it.`))
      return;
    setDeletedIds((ids) => [...ids, categoryId]);
    void save(() => deleteCategory(categoryId), {
      key: `category-delete:${categoryId}`,
      label: `Deleting the "${name}" category`,
      rollback: () => setDeletedIds((ids) => ids.filter((id) => id !== categoryId)),
    });
  };

  if (visible.length === 0) {
    return <p className={styles.emptyState}>No categories yet.</p>;
  }

  return (
    <div className={styles.metaRow}>
      {visible.map((category) => (
        <span key={category.id} className={styles.pill}>
          {category.name}
          <button
            type="button"
            className={styles.pillDelete}
            onClick={() => handleDelete(category.id, category.name)}
            aria-label={`Delete ${category.name}`}
          >
            ×
          </button>
        </span>
      ))}
    </div>
  );
}
