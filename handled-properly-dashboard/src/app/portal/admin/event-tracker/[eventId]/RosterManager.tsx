"use client";

import { useRef, useState } from "react";
import { addToRoster, removeFromRoster, setRosterTitle } from "../actions";
import SelectDropdown from "@/components/portal/SelectDropdown";
import Modal from "@/components/portal/Modal";
import NewStaffForm from "@/app/portal/admin/staff/NewStaffForm";
import { useRouter } from "next/navigation";
import { useSave } from "@/components/portal/save/useSave";
import styles from "@/styles/admin-shared.module.css";

export type StaffOption = { id: string; name: string; email: string };
export type RosterMemberData = StaffOption & { title: string | null };

// The admin's free-text title for this Staff member on this Event (e.g.
// "Modeling Director") — saves on blur/Enter rather than needing its own
// Save button, since it's a single field in an already-dense table row.
// Visible to the Client too (see ClientStaffList) — no separate RLS policy
// needed, roster_entries' existing SELECT policies already expose it.
function RosterTitleCell({
  eventId,
  eventStaffId,
  initialTitle,
  disabled,
}: {
  eventId: string;
  eventStaffId: string;
  initialTitle: string | null;
  disabled: boolean;
}) {
  const save = useSave();
  const [value, setValue] = useState(initialTitle ?? "");
  const lastSaved = useRef(initialTitle ?? "");

  const handleSave = () => {
    const trimmed = value.trim();
    if (trimmed === lastSaved.current) return;
    void save(
      async () => {
        const result = await setRosterTitle(eventId, eventStaffId, trimmed || null);
        if (!result?.error) lastSaved.current = trimmed;
        return result;
      },
      {
        key: `roster-title:${eventId}:${eventStaffId}`,
        label: "Roster title",
        rollback: () => setValue(lastSaved.current),
      }
    );
  };

  return (
    <input
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={handleSave}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          (e.target as HTMLInputElement).blur();
        }
      }}
      placeholder="e.g. Modeling Director"
      disabled={disabled}
      className={styles.input}
    />
  );
}

export default function RosterManager({
  eventId,
  rosterMembers,
  availableStaff,
  isLocked,
}: {
  eventId: string;
  rosterMembers: RosterMemberData[];
  availableStaff: StaffOption[];
  isLocked: boolean;
}) {
  const router = useRouter();
  const save = useSave();
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  // Adds/removes shown before the server confirms them. Each entry goes
  // inert by itself once the refreshed roster agrees with it (an add that's
  // now in the list, a remove that's now gone), and is dropped on Dismiss.
  const [pendingAdds, setPendingAdds] = useState<RosterMemberData[]>([]);
  const [pendingRemoves, setPendingRemoves] = useState<string[]>([]);

  const shownMembers = [
    ...rosterMembers.filter((m) => !pendingRemoves.includes(m.id)),
    ...pendingAdds.filter((a) => !rosterMembers.some((m) => m.id === a.id)),
  ];
  const shownAvailable = availableStaff.filter((s) => !shownMembers.some((m) => m.id === s.id));

  const handleAdd = () => {
    const staff = availableStaff.find((s) => s.id === selectedStaffId);
    if (!staff) return;
    setSelectedStaffId("");
    setPendingRemoves((current) => current.filter((id) => id !== staff.id));
    setPendingAdds((current) => [...current.filter((a) => a.id !== staff.id), { ...staff, title: null }]);
    void save(() => addToRoster(eventId, staff.id), {
      key: `roster-add:${eventId}:${staff.id}`,
      label: `Adding ${staff.name} to the roster`,
      rollback: () => setPendingAdds((current) => current.filter((a) => a.id !== staff.id)),
    });
  };

  const handleRemove = (member: RosterMemberData) => {
    setPendingAdds((current) => current.filter((a) => a.id !== member.id));
    setPendingRemoves((current) => [...current.filter((id) => id !== member.id), member.id]);
    void save(() => removeFromRoster(eventId, member.id), {
      key: `roster-remove:${eventId}:${member.id}`,
      label: `Removing ${member.name} from the roster`,
      rollback: () => setPendingRemoves((current) => current.filter((id) => id !== member.id)),
    });
  };

  return (
    <div className={styles.form}>
      {shownMembers.length === 0 ? (
        <p className={styles.emptyState}>No staff on this event&apos;s roster yet.</p>
      ) : (
        <table className={`${styles.table} ${styles.cardRows}`}>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Title</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {shownMembers.map((member) => (
              <tr key={member.id}>
                <td data-label="Name" className={styles.cardPrimaryCell}>
                  {member.name}
                </td>
                <td data-label="Email">{member.email}</td>
                <td data-label="Title">
                  <RosterTitleCell
                    eventId={eventId}
                    eventStaffId={member.id}
                    initialTitle={member.title}
                    disabled={isLocked}
                  />
                </td>
                <td className={styles.cardActionCell}>
                  {!isLocked && (
                    <button
                      type="button"
                      className={styles.dangerButton}
                      onClick={() => handleRemove(member)}
                    >
                      Remove
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {!isLocked && (
        <div className={styles.formRow}>
          <SelectDropdown
            options={shownAvailable.map((staff) => ({
              id: staff.id,
              label: `${staff.name} (${staff.email})`,
            }))}
            value={selectedStaffId}
            onChange={setSelectedStaffId}
            placeholder="Add staff to roster…"
            searchable
            searchPlaceholder="Search staff…"
            createLabel="Invite New Staff"
            onCreate={() => setInviteOpen(true)}
          />
          <button
            type="button"
            className={styles.secondaryButton}
            disabled={!selectedStaffId}
            onClick={handleAdd}
          >
            Add
          </button>
        </div>
      )}

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite Staff">
        <NewStaffForm
          onCreated={() => {
            setInviteOpen(false);
            router.refresh();
          }}
        />
      </Modal>
    </div>
  );
}
