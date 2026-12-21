"use client";

import { useCallback } from "react";
import { useSaveStatus } from "./SaveStatusProvider";

// The result shape every portal server action already returns: `{ error }`
// on failure, anything else (null, undefined, a payload) on success.
type ActionResult = unknown;

export type SaveOptions = {
  // Identifies the thing being saved, so repeated failures from it replace
  // one popup instead of stacking. Use something stable and specific, e.g.
  // `assignment-status:${id}`.
  key: string;
  // Shown on the error card under "Couldn't save" — name what
  // the user just changed, e.g. "Assignment status".
  label: string;
  // Called if the user closes the error (×): put the screen back to what's
  // actually stored. Optimistic state from useOptimistic rolls itself back
  // when its transition ends, so callers using that can omit this.
  rollback?: () => void;
  // Overrides the card's "Closing undoes this change." line.
  hint?: string;
  // Replaces the default Retry (re-run `fn` as-is). For callers that must
  // re-read their latest values and keep their own save ordering, e.g.
  // AutosaveForm.
  retry?: () => void;
};

export function errorMessageFrom(result: ActionResult): string | null {
  if (result && typeof result === "object" && "error" in result) {
    const error = (result as { error: unknown }).error;
    if (error) return String(error);
  }
  return null;
}

const NETWORK_MESSAGE = "We couldn't reach the server. Check your connection, then try again.";

// Runs a save and routes any failure into the shared error popup.
// Resolves true on success, false on failure (the popup is already up).
export function useSave() {
  const { reportError, clearError, beginSave } = useSaveStatus();

  return useCallback(
    function save(fn: () => Promise<ActionResult>, options: SaveOptions): Promise<boolean> {
      const attempt = async (): Promise<boolean> => {
        const end = beginSave();
        let message: string | null;
        try {
          message = errorMessageFrom(await fn());
        } catch (err) {
          console.error(err);
          message = NETWORK_MESSAGE;
        } finally {
          end();
        }
        if (message === null) {
          clearError(options.key);
          return true;
        }
        reportError({
          key: options.key,
          label: options.label,
          message,
          hint: options.hint,
          retry: options.retry ?? (() => void attempt()),
          dismiss: () => options.rollback?.(),
        });
        return false;
      };
      return attempt();
    },
    [beginSave, clearError, reportError]
  );
}
