"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateStaffNotes } from "./actions";
import type { StaffMemberData } from "./data";
import Modal from "@/components/portal/Modal";
import AutosaveForm from "@/components/portal/save/AutosaveForm";
import styles from "@/styles/admin-shared.module.css";

export default function StaffList({ staff }: { staff: StaffMemberData[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const editingMember = staff.find((m) => m.id === editingId) ?? null;

  const openEdit = (member: StaffMemberData) => {
    setEditingId(member.id);
  };

  const q = query.trim().toLowerCase();
  const matches = (member: StaffMemberData) => {
    if (!q) return true;
    return member.name.toLowerCase().includes(q) || member.email.toLowerCase().includes(q);
  };

  const activeStaff = staff.filter((m) => m.isActive && matches(m));
  const pastStaff = staff.filter((m) => !m.isActive && matches(m));

  const renderTable = (members: StaffMemberData[], emptyLabel: string) =>
    members.length === 0 ? (
      <p className={styles.emptyState}>{emptyLabel}</p>
    ) : (
      <table className={`${styles.table} ${styles.cardRows}`}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {members.map((member) => (
            <tr key={member.id}>
              <td data-label="Name" className={styles.cardPrimaryCell}>
                {member.name}
              </td>
              <td data-label="Email">{member.email}</td>
              <td data-label="Phone">{member.phone || "—"}</td>
              <td data-label="Status">
                <span className={member.inviteStatus === "active" ? styles.badge : styles.badgeMuted}>
                  {member.inviteStatus}
                </span>
              </td>
              <td className={styles.cardActionCell}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => openEdit(member)}
                >
                  Notes
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );

  return (
    <div className={styles.form}>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="staff-search">
          Search
        </label>
        <input
          id="staff-search"
          type="search"
          className={styles.input}
          placeholder="Search by name or email…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Active ({activeStaff.length})</h2>
        <p className={styles.description}>Staff working an event right now.</p>
        {renderTable(activeStaff, "No staff currently on an active event.")}
      </div>

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Past ({pastStaff.length})</h2>
        <p className={styles.description}>Staff not working any event right now.</p>
        {renderTable(pastStaff, "No past staff.")}
      </div>

      <Modal
        open={editingId !== null}
        onClose={() => setEditingId(null)}
        title={editingMember ? `Notes — ${editingMember.name}` : "Notes"}
      >
        {editingMember && (
          // Autosaves as you type; closing the modal flushes a pending save.
          <AutosaveForm
            action={(_prev, formData) => updateStaffNotes(editingMember.id, String(formData.get("notes") ?? ""))}
            saveKey={`staff-notes:${editingMember.id}`}
            label={`Notes for ${editingMember.name}`}
            className={styles.form}
            onSaved={() => router.refresh()}
          >
            <div className={styles.field}>
              <label className={styles.label} htmlFor="staff-notes">
                Notes
              </label>
              <textarea
                id="staff-notes"
                name="notes"
                className={styles.textarea}
                rows={4}
                defaultValue={editingMember.notes ?? ""}
              />
            </div>
          </AutosaveForm>
        )}
      </Modal>
    </div>
  );
}
