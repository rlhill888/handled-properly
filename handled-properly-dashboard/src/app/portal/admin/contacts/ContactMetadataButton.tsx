"use client";

import ModalButton from "@/components/portal/ModalButton";
import styles from "@/styles/admin-shared.module.css";

// contacts.metadata holds whatever a bulk import brought in (see
// scripts/import_contacts.py) or an admin typed as free-form detail rows —
// an open-ended bag of string values, so this just lists whatever keys
// happen to be present rather than expecting any particular shape.
function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (Array.isArray(value)) return value.length > 0 ? value.map(formatValue).join(", ") : "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export default function ContactMetadataButton({
  name,
  metadata,
}: {
  name: string;
  metadata: Record<string, unknown> | null;
}) {
  const entries = Object.entries(metadata ?? {}).filter(
    ([, value]) => value !== null && value !== undefined && value !== ""
  );
  if (entries.length === 0) return null;

  return (
    <ModalButton label="Additional details" modalTitle={`${name} — Additional Details`} className={styles.secondaryButton}>
      <table className={`${styles.table} ${styles.keyValueTable}`}>
        <tbody>
          {entries.map(([key, value]) => (
            <tr key={key}>
              <td>{key}</td>
              <td>{formatValue(value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ModalButton>
  );
}
