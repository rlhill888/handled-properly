"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { markEventCompleted } from "../actions";
import { useSave } from "@/components/portal/save/useSave";
import styles from "@/styles/admin-shared.module.css";

export default function MarkCompletedButton({ eventId }: { eventId: string }) {
  const router = useRouter();
  const save = useSave();
  const [isPending, setIsPending] = useState(false);

  const handleClick = async () => {
    if (!confirm("Mark this event Completed? It will move to History and lock.")) return;
    setIsPending(true);
    const ok = await save(
      async () => {
        const result = await markEventCompleted(eventId);
        if (!result?.error) router.refresh();
        return result;
      },
      {
        key: `event-completed:${eventId}`,
        label: "Marking the event Completed",
        hint: "Closing leaves the event active.",
      }
    );
    // On success the refreshed page drops this button (the event is locked).
    if (!ok) setIsPending(false);
  };

  return (
    <button
      type="button"
      className={styles.primaryButton}
      onClick={handleClick}
      disabled={isPending}
    >
      {isPending ? "Marking Completed…" : "Mark Completed"}
    </button>
  );
}
