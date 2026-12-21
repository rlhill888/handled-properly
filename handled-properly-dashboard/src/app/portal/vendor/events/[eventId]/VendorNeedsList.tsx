"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addVendorNeed, removeVendorNeed } from "./actions";
import type { VendorNeed } from "./data";
import { errorMessageFrom, useSave } from "@/components/portal/save/useSave";
import styles from "@/styles/admin-shared.module.css";

type DisplayNeed = VendorNeed & { pending?: boolean };

let tempIdCounter = 0;
function nextTempId(): string {
  tempIdCounter += 1;
  return `pending-${tempIdCounter}`;
}

export default function VendorNeedsList({
  eventId,
  needs,
  canAdd = true,
}: {
  eventId: string;
  needs: VendorNeed[];
  // False once the admin's optional item-request deadline has passed —
  // existing items still show and can still be removed, just no new ones.
  canAdd?: boolean;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const save = useSave();
  // Adds show at once (faded until saved) and removals vanish at once. Both
  // stay that way through a failure, until the shared popup's Dismiss puts
  // things back — not useOptimistic, which would revert before the vendor
  // could pick Retry.
  const [pendingAdds, setPendingAdds] = useState<DisplayNeed[]>([]);
  const [pendingRemovals, setPendingRemovals] = useState<string[]>([]);
  const optimisticNeeds: DisplayNeed[] = [
    ...needs.filter((n) => !pendingRemovals.includes(n.id)),
    ...pendingAdds,
  ];
  const inputRef = useRef<HTMLInputElement>(null);
  const [item, setItem] = useState("");

  // Refresh and drop the pending entry in one transition, so the list goes
  // straight from optimistic to stored without a flicker.
  const settle = (clear: () => void) =>
    startTransition(() => {
      router.refresh();
      clear();
    });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = item.trim();
    if (!value) return;

    // Cleared immediately (not on server confirmation) so the vendor can
    // start typing the next item while this one is still in flight.
    setItem("");
    inputRef.current?.focus();

    const tempId = nextTempId();
    const clear = () => setPendingAdds((current) => current.filter((n) => n.id !== tempId));
    setPendingAdds((current) => [...current, { id: tempId, item: value, pending: true }]);
    void save(
      async () => {
        const result = await addVendorNeed(eventId, value);
        if (errorMessageFrom(result) === null) settle(clear);
        return result;
      },
      {
        key: `vendor-need-add:${tempId}`,
        label: `Adding "${value}"`,
        rollback: () => {
          clear();
          // Hand the text back so it isn't lost, unless they've already
          // started typing something else.
          setItem((current) => (current.trim() ? current : value));
        },
      }
    );
  };

  const handleRemove = (need: DisplayNeed) => {
    const clear = () => setPendingRemovals((current) => current.filter((id) => id !== need.id));
    setPendingRemovals((current) => [...current, need.id]);
    void save(
      async () => {
        const result = await removeVendorNeed(need.id, eventId);
        if (errorMessageFrom(result) === null) settle(clear);
        return result;
      },
      { key: `vendor-need-remove:${need.id}`, label: `Removing "${need.item}"`, rollback: clear }
    );
  };

  return (
    <div className={styles.form}>
      {optimisticNeeds.length === 0 ? (
        <p className={styles.emptyState}>You haven&apos;t requested anything yet.</p>
      ) : (
        <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
          {optimisticNeeds.map((need) => (
            <li
              key={need.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                padding: "8px 0",
                borderBottom: "1px solid var(--border)",
                fontSize: 13,
                opacity: need.pending ? 0.6 : 1,
              }}
            >
              <span>{need.item}</span>
              <button
                type="button"
                className={styles.pillDelete}
                aria-label={`Remove ${need.item}`}
                onClick={() => handleRemove(need)}
                disabled={Boolean(need.pending)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      {canAdd && (
        <div>
          <form onSubmit={handleSubmit} className={styles.formRow} style={{ alignItems: "flex-end" }}>
            <div className={styles.field} style={{ flex: 1 }}>
              <label className={styles.label} htmlFor="vendor-need-item">
                Item request
              </label>
              <input
                ref={inputRef}
                id="vendor-need-item"
                name="item"
                required
                className={styles.input}
                placeholder="e.g. 2 six-foot tables"
                value={item}
                onChange={(e) => setItem(e.target.value)}
              />
            </div>
            <div style={{ flex: "0 0 auto" }}>
              <button type="submit" className={styles.primaryButton} disabled={!item.trim()}>
                + Add item
              </button>
            </div>
          </form>
          <p className={styles.description} style={{ margin: 0, marginTop: 6 }}>
            Include the quantity and any important details.
          </p>
        </div>
      )}
    </div>
  );
}
