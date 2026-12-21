"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { checkOffRequest } from "../../actions";
import { errorMessageFrom, useSave } from "@/components/portal/save/useSave";
import styles from "@/styles/admin-shared.module.css";
import detailStyles from "./RequestDetail.module.css";

// Shows as checked the moment it's clicked, while the save runs. A failure
// opens the shared save-error popup; Dismiss brings the button back.
export default function RequestCheckOffButton({ requestId }: { requestId: string }) {
  const router = useRouter();
  const save = useSave();
  const [, startTransition] = useTransition();
  const [checked, setChecked] = useState(false);

  const handleClick = () => {
    setChecked(true);
    void save(
      async () => {
        const result = await checkOffRequest(requestId);
        // The page swaps this button for the stored "Checked …" line.
        if (errorMessageFrom(result) === null) startTransition(() => router.refresh());
        return result;
      },
      { key: `request-check-off:${requestId}`, label: "Marking this request as done", rollback: () => setChecked(false) }
    );
  };

  if (checked) {
    return <p className={detailStyles.sectionText}>Checked just now — waiting on admin confirmation.</p>;
  }

  return (
    <div className={styles.actions}>
      <button type="button" className={styles.primaryButton} onClick={handleClick}>
        Mark as done
      </button>
    </div>
  );
}
