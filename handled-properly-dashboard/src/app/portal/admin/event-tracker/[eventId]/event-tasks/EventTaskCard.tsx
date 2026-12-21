"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  addEventTaskUpdate,
  setEventTaskStatus,
  syncEventTaskDependencies,
  syncEventTaskAssignments,
} from "./actions";
import MultiSelectField from "@/components/portal/MultiSelectField";
import { useSave } from "@/components/portal/save/useSave";
import { useOptimisticValue } from "../useOptimisticValue";
import styles from "@/styles/admin-shared.module.css";
import commentStyles from "@/components/portal/CommentsSection.module.css";
import type { EventTaskData, RequestOption, AssignmentOption } from "./EventTasksBoardClient";

const STATUS_OPTIONS: { value: EventTaskData["status"]; label: string }[] = [
  { value: "not_started", label: "Not Started" },
  { value: "in_progress", label: "In Progress" },
  { value: "blocked", label: "Blocked" },
  { value: "done", label: "Done" },
];

// The modal opened from a board card — mirrors AssignmentCard's role for
// the Assignments board. Status can still be changed here (a select,
// exactly like Assignment's edit form keeps one alongside its own board
// drag), as a non-drag fallback.
export default function EventTaskCard({
  eventId,
  task,
  requestOptions,
  assignmentOptions,
  isLocked,
}: {
  eventId: string;
  task: EventTaskData;
  requestOptions: RequestOption[];
  assignmentOptions: AssignmentOption[];
  isLocked: boolean;
}) {
  const router = useRouter();
  const save = useSave();
  const [status, setShownStatus, clearShownStatus] = useOptimisticValue(task.status);
  const [draft, setDraft] = useState("");
  // Updates shown in the list the moment they're posted. Each one is hidden
  // once its save succeeded AND the refreshed `task.updates` has arrived
  // (a new array), so it never blinks out before the real one shows up.
  const [pendingUpdates, setPendingUpdates] = useState<
    { id: number; body: string; from: EventTaskData["updates"]; saved: boolean }[]
  >([]);
  const nextPendingId = useRef(0);
  // Bumped on Dismiss to remount the multi-selects from what's stored.
  const [selectsRevision, setSelectsRevision] = useState(0);

  const handleStatusChange = (next: EventTaskData["status"]) => {
    setShownStatus(next);
    void save(
      async () => {
        const result = await setEventTaskStatus(task.id, eventId, next);
        if (!result?.error) router.refresh();
        return result;
      },
      { key: `event-task-status:${task.id}`, label: "Event task status", rollback: clearShownStatus }
    );
  };

  const handlePostUpdate = () => {
    const body = draft.trim();
    if (!body) return;
    const id = nextPendingId.current++;
    setPendingUpdates((current) => [...current, { id, body, from: task.updates, saved: false }]);
    setDraft("");
    void save(
      async () => {
        const result = await addEventTaskUpdate(task.id, eventId, body);
        if (!result?.error) {
          setPendingUpdates((current) => current.map((u) => (u.id === id ? { ...u, saved: true } : u)));
          router.refresh();
        }
        return result;
      },
      {
        key: `event-task-update:${task.id}:${id}`,
        label: "Event task update",
        // Give the text back so nothing typed is lost.
        rollback: () => {
          setPendingUpdates((current) => current.filter((u) => u.id !== id));
          setDraft((current) => (current.trim() ? `${body}\n\n${current}` : body));
        },
      }
    );
  };

  const syncSelection = (fn: () => Promise<unknown>, key: string, label: string) => {
    void save(
      async () => {
        const result = await fn();
        router.refresh();
        return result;
      },
      {
        key,
        label,
        rollback: () => {
          router.refresh();
          setSelectsRevision((r) => r + 1);
        },
      }
    );
  };

  const handleDependenciesChange = (requestIds: string[]) =>
    syncSelection(
      () => syncEventTaskDependencies(task.id, eventId, requestIds),
      `event-task-deps:${task.id}`,
      "Blocking requests"
    );

  const handleAssignmentsChange = (assignmentIds: string[]) =>
    syncSelection(
      () => syncEventTaskAssignments(task.id, eventId, assignmentIds),
      `event-task-assignments:${task.id}`,
      "Associated assignments"
    );

  const shownPending = pendingUpdates.filter((u) => !u.saved || u.from === task.updates);

  return (
    <div className={styles.form}>
      {task.description && <p>{task.description}</p>}

      <div className={styles.field}>
        <label className={styles.label} htmlFor={`status-${task.id}`}>
          Status
        </label>
        <select
          id={`status-${task.id}`}
          className={styles.select}
          value={status}
          disabled={isLocked}
          onChange={(e) => handleStatusChange(e.target.value as EventTaskData["status"])}
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <h2 className={styles.cardTitle}>Updates</h2>
        <p className={styles.description}>Write updates the client can read.</p>
        <div className={commentStyles.list}>
          {task.updates.length === 0 && shownPending.length === 0 && <p className={styles.emptyState}>No updates yet.</p>}
          {task.updates.map((update) => (
            <div key={update.id} className={commentStyles.comment}>
              <div className={commentStyles.commentMeta}>
                <span className={commentStyles.commentTime}>{new Date(update.createdAt).toLocaleString()}</span>
              </div>
              <p className={commentStyles.commentBody}>{update.body}</p>
            </div>
          ))}
          {shownPending.map((update) => (
            <div key={`pending-${update.id}`} className={commentStyles.comment}>
              <div className={commentStyles.commentMeta}>
                <span className={commentStyles.commentTime}>Posting…</span>
              </div>
              <p className={commentStyles.commentBody}>{update.body}</p>
            </div>
          ))}
        </div>
        <div className={commentStyles.composer}>
          <textarea
            className={styles.textarea}
            rows={2}
            placeholder="Post an update…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button
            type="button"
            className={styles.primaryButton}
            disabled={!draft.trim()}
            onClick={handlePostUpdate}
          >
            Post
          </button>
        </div>
      </div>

      <MultiSelectField
        key={`request_ids-${selectsRevision}`}
        name="request_ids"
        label="Set a request to block this event task"
        options={requestOptions}
        initialSelectedIds={task.blockingRequests.map((r) => r.id)}
        placeholder="Add a blocking request…"
        searchPlaceholder="Search requests…"
        onSelectionChange={isLocked ? undefined : handleDependenciesChange}
      />

      <MultiSelectField
        key={`assignment_ids-${selectsRevision}`}
        name="assignment_ids"
        label="Associated assignments"
        helperText="the staff-side work behind this event task — visible to staff"
        options={assignmentOptions}
        initialSelectedIds={task.linkedAssignments.map((a) => a.id)}
        placeholder="Add an assignment…"
        searchPlaceholder="Search assignments…"
        onSelectionChange={isLocked ? undefined : handleAssignmentsChange}
      />
    </div>
  );
}
