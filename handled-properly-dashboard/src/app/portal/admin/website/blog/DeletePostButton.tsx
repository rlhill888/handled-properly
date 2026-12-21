"use client";

import { createContext, useContext, useState } from "react";
import { deleteBlogPost } from "./actions";
import { useSave } from "@/components/portal/save/useSave";
import styles from "@/styles/admin-shared.module.css";

// The card hides the moment Delete is confirmed; a failed delete brings it
// back if the save-error popup is dismissed. The card is the client
// boundary so a server-rendered row can disappear optimistically.
const HideCardContext = createContext<((hidden: boolean) => void) | null>(null);

export function DeletablePostCard({ className, children }: { className?: string; children: React.ReactNode }) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <HideCardContext.Provider value={setHidden}>
      <div className={className}>{children}</div>
    </HideCardContext.Provider>
  );
}

export default function DeletePostButton({ postId, title }: { postId: string; title: string }) {
  const save = useSave();
  const setHidden = useContext(HideCardContext);

  const handleDelete = () => {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    setHidden?.(true);
    void save(() => deleteBlogPost(postId), {
      key: `blog-post-delete:${postId}`,
      label: `Deleting "${title}"`,
      rollback: () => setHidden?.(false),
    });
  };

  return (
    <button type="button" className={styles.dangerButton} onClick={handleDelete}>
      Delete
    </button>
  );
}
