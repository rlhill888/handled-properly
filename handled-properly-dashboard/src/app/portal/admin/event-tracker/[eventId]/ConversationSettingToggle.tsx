"use client";

import { useState } from "react";
import { setStaffCanStartConversations } from "../actions";
import { useSave } from "@/components/portal/save/useSave";
import styles from "@/styles/admin-shared.module.css";

export default function ConversationSettingToggle({
  eventId,
  initialAllowed,
  disabled,
}: {
  eventId: string;
  initialAllowed: boolean;
  disabled: boolean;
}) {
  const save = useSave();
  const [allowed, setAllowed] = useState(initialAllowed);

  const handleChange = (checked: boolean) => {
    setAllowed(checked);
    void save(() => setStaffCanStartConversations(eventId, checked), {
      key: `staff-conversations:${eventId}`,
      label: "Staff conversation setting",
      rollback: () => setAllowed(!checked),
    });
  };

  return (
    <label className={styles.checkboxRow}>
      <input
        type="checkbox"
        checked={allowed}
        disabled={disabled}
        onChange={(e) => handleChange(e.target.checked)}
      />
      Staff can start conversations for this event
    </label>
  );
}
