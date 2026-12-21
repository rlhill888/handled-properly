"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { staffSetStatus, staffPickupAssignment } from "./actions";
import { errorMessageFrom, useSave } from "@/components/portal/save/useSave";
import type { StaffAssignmentData } from "./StaffAssignmentCard";

// Staff's two saves on an assignment — Status and Pick Up — shared by the
// board modal's StaffAssignmentCard, the standalone StaffAssignmentDetail
// page, and both of their Subtask rows. Each change shows at once (the
// returned `assignment` has it applied) while it saves. On success the
// override is dropped in the same transition as the refresh, so the screen
// goes straight from the optimistic value to the stored one without a
// flicker. On failure the shared popup opens; Dismiss drops the override,
// putting the stored value back.
export function useStaffAssignmentSaves(
  eventId: string,
  stored: StaffAssignmentData,
  currentStaffId: string | null
) {
  const save = useSave();
  const router = useRouter();
  const [, startTransition] = useTransition();
  // `version` ties each override to the change that set it, so an older
  // save settling (or being dismissed) can't wipe out a newer change.
  const [status, setStatusOverride] = useState<{ value: StaffAssignmentData["status"]; version: number } | null>(
    null
  );
  const [pickedUpVersion, setPickedUpVersion] = useState<number | null>(null);
  const version = useRef(0);

  const setStatus = (next: StaffAssignmentData["status"]) => {
    const v = ++version.current;
    const clear = () => setStatusOverride((c) => (c?.version === v ? null : c));
    setStatusOverride({ value: next, version: v });
    void save(
      async () => {
        const result = await staffSetStatus(eventId, stored.id, next);
        if (errorMessageFrom(result) === null) {
          startTransition(() => {
            router.refresh();
            clear();
          });
        }
        return result;
      },
      { key: `staff-assignment-status:${stored.id}`, label: `Status of "${stored.title}"`, rollback: clear }
    );
  };

  const pickUp = () => {
    const v = ++version.current;
    const clear = () => setPickedUpVersion((c) => (c === v ? null : c));
    setPickedUpVersion(v);
    void save(
      async () => {
        const result = await staffPickupAssignment(eventId, stored.id);
        if (errorMessageFrom(result) === null) {
          startTransition(() => {
            router.refresh();
            clear();
          });
        }
        return result;
      },
      { key: `staff-assignment-pickup:${stored.id}`, label: `Picking up "${stored.title}"`, rollback: clear }
    );
  };

  let assignment = stored;
  if (status) assignment = { ...assignment, status: status.value };
  if (pickedUpVersion !== null && currentStaffId && !assignment.assigneeIds.includes(currentStaffId)) {
    assignment = {
      ...assignment,
      assigneeIds: [...assignment.assigneeIds, currentStaffId],
      assigneeNames: [...assignment.assigneeNames, "You"],
    };
  }

  return { assignment, setStatus, pickUp };
}
