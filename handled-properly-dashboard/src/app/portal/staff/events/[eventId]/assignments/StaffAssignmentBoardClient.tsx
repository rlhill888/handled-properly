"use client";

import { useCallback, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { staffSetStatus } from "./actions";
import StaffAssignmentCard, { isRestrictedForStaff, type StaffAssignmentData } from "./StaffAssignmentCard";
import Modal from "@/components/portal/Modal";
import { errorMessageFrom, useSave } from "@/components/portal/save/useSave";
import LockIcon from "@/components/portal/LockIcon";
import boardStyles from "@/styles/assignments-board.module.css";

// Mirrors AssignmentBoardClient.tsx's admin board exactly — same dependency
// gate for "blocked," same pointer-driven drag mechanics. The one staff-only
// difference: only assignments actually assigned to the viewer can be
// dragged (they see every assignment on the event for context, per the
// page's own copy, but dragging someone else's work would be surprising).
function isBlocked(assignment: StaffAssignmentData): boolean {
  return assignment.dependsOn.some((dep) => dep.status !== "done");
}

const COLUMNS: { status: StaffAssignmentData["status"]; label: string }[] = [
  { status: "not_started", label: "Not Started" },
  { status: "in_progress", label: "In Progress" },
  { status: "blocked", label: "Blocked" },
  { status: "done", label: "Done" },
];

const DRAG_THRESHOLD_PX = 8;

export default function StaffAssignmentBoardClient({
  eventId,
  assignments,
  currentStaffId,
  isLocked,
}: {
  eventId: string;
  assignments: StaffAssignmentData[];
  currentStaffId: string | null;
  isLocked: boolean;
}) {
  const router = useRouter();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number } | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<StaffAssignmentData["status"] | null>(null);
  const [openAssignmentId, setOpenAssignmentId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const save = useSave();
  // A dropped card stays in its new column while it saves (and through a
  // failure, until the popup's Dismiss puts it back). Not useOptimistic:
  // that would snap the card back the moment the save fails, before the
  // user has chosen Retry or Dismiss. `version` stops an older drop's
  // settle/dismiss from clearing a newer drop of the same card.
  const [statusOverrides, setStatusOverrides] = useState<
    Record<string, { status: StaffAssignmentData["status"]; version: number }>
  >({});
  const overrideVersion = useRef(0);
  const optimisticAssignments = assignments.map((a) =>
    statusOverrides[a.id] ? { ...a, status: statusOverrides[a.id].status } : a
  );

  const columnRefs = useRef(new Map<string, HTMLDivElement>());
  const pointerState = useRef<{
    assignmentId: string;
    pointerId: number;
    startX: number;
    startY: number;
    dragging: boolean;
  } | null>(null);

  const openAssignment = assignments.find((a) => a.id === openAssignmentId) ?? null;
  const isModalOpen = openAssignmentId !== null && openAssignment !== null;

  const isMine = useCallback(
    (assignment: StaffAssignmentData) =>
      Boolean(currentStaffId && assignment.assigneeIds.includes(currentStaffId)),
    [currentStaffId]
  );
  const isDraggable = useCallback(
    (assignment: StaffAssignmentData) => !isLocked && !isBlocked(assignment) && isMine(assignment),
    [isLocked, isMine]
  );

  const statusAtPoint = useCallback((x: number, y: number): StaffAssignmentData["status"] | null => {
    for (const [status, el] of columnRefs.current) {
      const rect = el.getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        return status as StaffAssignmentData["status"];
      }
    }
    return null;
  }, []);

  const commitDrop = (id: string, status: StaffAssignmentData["status"]) => {
    const assignment = optimisticAssignments.find((a) => a.id === id);
    if (!assignment || assignment.status === status) return;
    const version = ++overrideVersion.current;
    const clear = () =>
      setStatusOverrides((current) => {
        if (current[id]?.version !== version) return current;
        const next = { ...current };
        delete next[id];
        return next;
      });
    setStatusOverrides((current) => ({ ...current, [id]: { status, version } }));
    void save(
      async () => {
        const result = await staffSetStatus(eventId, id, status);
        if (errorMessageFrom(result) === null) {
          // Refresh and drop the override together, so the card goes
          // straight from optimistic to stored without a flicker.
          startTransition(() => {
            router.refresh();
            clear();
          });
        }
        return result;
      },
      { key: `staff-assignment-status:${id}`, label: `Status of "${assignment.title}"`, rollback: clear }
    );
  };

  const handlePointerDown = (assignmentId: string) => (e: React.PointerEvent<HTMLDivElement>) => {
    const assignment = optimisticAssignments.find((a) => a.id === assignmentId);
    if (!assignment || !isDraggable(assignment)) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pointerState.current = {
      assignmentId,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      dragging: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = pointerState.current;
    if (!state || state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;

    if (!state.dragging) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
      state.dragging = true;
      setDraggingId(state.assignmentId);
      e.currentTarget.setPointerCapture(e.pointerId);
    }

    e.preventDefault();
    setDragOffset({ x: dx, y: dy });
    setDragOverStatus(statusAtPoint(e.clientX, e.clientY));
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = pointerState.current;
    pointerState.current = null;
    if (!state || state.pointerId !== e.pointerId) return;

    if (state.dragging) {
      const status = statusAtPoint(e.clientX, e.clientY);
      if (status) commitDrop(state.assignmentId, status);
    }
    setDraggingId(null);
    setDragOffset(null);
    setDragOverStatus(null);
  };

  return (
    <>
      <div className={boardStyles.board}>
        {COLUMNS.map((column) => (
          <div
            key={column.status}
            ref={(el) => {
              if (el) columnRefs.current.set(column.status, el);
              else columnRefs.current.delete(column.status);
            }}
            className={`${boardStyles.column} ${
              dragOverStatus === column.status ? boardStyles.columnDragOver : ""
            }`}
          >
            <div className={boardStyles.columnHeader}>
              <span>{column.label}</span>
              <span>{optimisticAssignments.filter((a) => a.status === column.status).length}</span>
            </div>

            {optimisticAssignments
              .filter((a) => a.status === column.status)
              .map((assignment) => (
                <div
                  key={assignment.id}
                  className={`${boardStyles.titleCard} ${
                    draggingId === assignment.id ? boardStyles.titleCardDragging : ""
                  } ${isBlocked(assignment) ? boardStyles.titleCardBlocked : ""} ${
                    !isDraggable(assignment) ? boardStyles.titleCardStatic : ""
                  } ${isRestrictedForStaff(assignment, currentStaffId) ? boardStyles.cardRestricted : ""}`}
                  style={
                    draggingId === assignment.id && dragOffset
                      ? { transform: `translate(${dragOffset.x}px, ${dragOffset.y}px)` }
                      : undefined
                  }
                  onPointerDown={handlePointerDown(assignment.id)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                >
                  <span className={boardStyles.titleCardText}>
                    {isMine(assignment) && (
                      <span className={boardStyles.titleCardMineBadge}>Assigned to You</span>
                    )}
                    {isBlocked(assignment) && (
                      <span className={boardStyles.titleCardBlockedIcon} aria-label="Blocked">
                        <LockIcon size={12} />
                      </span>
                    )}
                    {assignment.title}
                  </span>
                  <button
                    type="button"
                    className={boardStyles.titleCardToggle}
                    aria-label={`View details for ${assignment.title}`}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => setOpenAssignmentId(assignment.id)}
                  >
                    ▾
                  </button>
                </div>
              ))}
          </div>
        ))}
      </div>

      <Modal open={isModalOpen} onClose={() => setOpenAssignmentId(null)} title="Assignment">
        {openAssignment && (
          <StaffAssignmentCard
            eventId={eventId}
            assignment={openAssignment}
            currentStaffId={currentStaffId}
            isLocked={isLocked}
          />
        )}
      </Modal>
    </>
  );
}
