"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSave } from "./useSave";
import styles from "./AutosaveForm.module.css";

// A <form> that saves itself. Drop-in for the old
// `<form action={formAction}>…<SubmitButton>Save</SubmitButton></form>`
// pattern: the same server action (prevState, FormData) runs with the whole
// form's current values whenever anything in it changes.
//
// - Typing saves after a short pause; selects, checkboxes, radios, dates
//   and file pickers save at once; leaving a field (blur) flushes.
// - Inputs stay uncontrolled, so what you type is on screen immediately
//   while the save runs in the background.
// - Saves never overlap: a change made mid-save queues one follow-up save
//   with the latest values.
// - Required fields left empty skip the save (and say so) instead of
//   raising the error popup on every keystroke.
// - A failure opens the shared popup. Retry re-sends the latest values;
//   Closing it (×) remounts the form from its props, i.e. from what's stored.
// - Closing/unmounting the form (a modal closing, navigating away) flushes
//   any pending save first.
//
// Controls that write hidden inputs from React state (MultiSelectField,
// SingleSelectField, BlockEditor) call useAutosaveNotify() so the form
// knows they changed — hidden inputs don't fire DOM input events.

type Action = (prevState: null, formData: FormData) => Promise<unknown>;

type Status = "idle" | "pending" | "saving" | "saved" | "invalid";

const TYPING_DELAY_MS = 800;

const AutosaveContext = createContext<((delay?: "now" | "typing") => void) | null>(null);

// For custom controls: call the returned function after the control's
// hidden inputs have updated (i.e. from an effect, not an event handler).
// Outside an AutosaveForm it's a no-op, so shared controls stay usable in
// plain create forms.
export function useAutosaveNotify(): (delay?: "now" | "typing") => void {
  const notify = useContext(AutosaveContext);
  return notify ?? noop;
}

function noop() {}

// Same contents → same snapshot, so a notify that didn't actually change
// anything (or an edit that was typed and then undone) doesn't save.
// Third element marks entries that came from a file input.
function snapshotEntries(form: HTMLFormElement): [string, string, boolean][] {
  const entries: [string, string, boolean][] = [];
  new FormData(form).forEach((value, key) => {
    if (typeof value === "string") entries.push([key, value, false]);
    else entries.push([key, value.size > 0 ? `file:${value.name}:${value.size}:${value.lastModified}` : "", true]);
  });
  return entries;
}

function snapshot(form: HTMLFormElement): string {
  return JSON.stringify(snapshotEntries(form).map(([k, v, isFile]) => [k, isFile ? "" : v]));
}

export default function AutosaveForm({
  action,
  saveKey,
  label,
  className,
  children,
  onSaved,
}: {
  action: Action;
  // Stable id for this record, e.g. `client:${id}` — one error popup per record.
  saveKey: string;
  // What the popup calls this form, e.g. "Client details".
  label: string;
  className?: string;
  children: React.ReactNode;
  onSaved?: () => void;
}) {
  const save = useSave();
  const router = useRouter();
  const [revision, setRevision] = useState(0);
  const [status, setStatus] = useState<Status>("idle");
  const [retryTick, setRetryTick] = useState(0);

  const formRef = useRef<HTMLFormElement | null>(null);
  const lastSaved = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false);
  const queued = useRef(false);
  // Bumped when a failed save is closed (rolled back): any save queued from
  // before that point holds the edits that were just undone, so it must not
  // run — it would write them back, or fail and re-open the card.
  const generation = useRef(0);
  const mounted = useRef(true);

  // Keep the latest props reachable from callbacks without re-subscribing.
  const latest = useRef({ action, saveKey, label, onSaved });
  useEffect(() => {
    latest.current = { action, saveKey, label, onSaved };
  });

  const setStatusIfMounted = (next: Status) => {
    if (mounted.current) setStatus(next);
  };

  // One save round: send the form's current values unless nothing changed
  // or a required field is empty. Resolves once the save has settled.
  const saveOnce = useCallback(
    async (form: HTMLFormElement) => {
      const sent = snapshotEntries(form);
      // Picked files count as a change here (their entry is "file:…").
      const current = JSON.stringify(sent.map(([k, v]) => [k, v]));
      if (current === lastSaved.current) {
        setStatusIfMounted(lastSaved.current === null ? "idle" : "saved");
        return;
      }
      if (!form.checkValidity()) {
        setStatusIfMounted("invalid");
        return;
      }

      setStatusIfMounted("saving");
      const { action: act, saveKey: key, label: lbl } = latest.current;

      const formData = new FormData(form);
      const ok = await save(() => act(null, formData), {
        // Retry goes back through the save loop with the form's CURRENT
        // values — never re-sending this stale FormData over edits made
        // since (which, for blog posts, would delete images added since) —
        // and keeps saves ordered.
        retry: () => {
          if (mounted.current) setRetryTick((n) => n + 1);
          // Form already gone (modal closed): its detached values are final.
          else void save(() => act(null, new FormData(form)), { key, label: lbl });
        },
        key,
        label: lbl,
        rollback: () => {
          // Back to what's stored: drop anything still queued from the undone
          // edits, refetch, then remount the inputs so their defaultValues
          // (from props) take over again.
          generation.current += 1;
          queued.current = false;
          if (timer.current) {
            clearTimeout(timer.current);
            timer.current = null;
          }
          lastSaved.current = null;
          router.refresh();
          if (mounted.current) {
            setRevision((r) => r + 1);
            setStatus("idle");
          }
        },
      });

      if (!ok) {
        setStatusIfMounted("idle");
        return;
      }
      // A picked file has now been uploaded — clear it so the next save
      // (e.g. from typing in another field) doesn't upload it again. The
      // baseline is what was SENT (with files now empty), not a fresh read,
      // so anything typed while this save was running still counts as a
      // change.
      form.querySelectorAll<HTMLInputElement>('input[type="file"]').forEach((input) => {
        if (input.files && input.files.length > 0) input.value = "";
      });
      // Same for "Remove current image" boxes (name="remove_…"): that removal
      // has happened. Left ticked, the next save would also remove an image
      // picked since, deleting the new upload.
      form.querySelectorAll<HTMLInputElement>('input[type="checkbox"][name^="remove_"]').forEach((input) => {
        input.checked = false;
      });
      lastSaved.current = JSON.stringify(
        sent.filter(([k]) => !k.startsWith("remove_")).map(([k, v, isFile]) => [k, isFile ? "" : v])
      );
      latest.current.onSaved?.();
      setStatusIfMounted("saved");
    },
    [router, save]
  );

  // Saves never overlap: a request during a save sets `queued`, and the loop
  // runs one more round with the latest values once the current one ends.
  const runSave = useCallback(
    async (form: HTMLFormElement) => {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
      if (inFlight.current) {
        queued.current = true;
        return;
      }
      inFlight.current = true;
      const startedIn = generation.current;
      try {
        do {
          queued.current = false;
          if (generation.current !== startedIn) break;
          await saveOnce(form);
        } while (queued.current);
      } finally {
        inFlight.current = false;
      }
    },
    [saveOnce]
  );
  // A Retry from the popup bumps this; the effect re-runs the save loop.
  useEffect(() => {
    if (retryTick === 0 || !formRef.current) return;
    void runSave(formRef.current);
  }, [retryTick, runSave]);

  const schedule = useCallback(
    (delay: "now" | "typing" = "now") => {
      const form = formRef.current;
      if (!form) return;
      if (timer.current) clearTimeout(timer.current);
      setStatus("pending");
      timer.current = setTimeout(() => void runSave(form), delay === "now" ? 0 : TYPING_DELAY_MS);
    },
    [runSave]
  );

  // Baseline = what the form shows on mount (= what's stored), so the first
  // real edit is the first save.
  useEffect(() => {
    if (formRef.current) lastSaved.current = snapshot(formRef.current);
  }, [revision]);

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;

    const isTyping = (target: EventTarget | null) =>
      target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLInputElement &&
        ["text", "email", "tel", "url", "number", "search", "password", "range"].includes(target.type)) ||
      (target instanceof HTMLElement && target.isContentEditable);

    const onInput = (e: Event) => {
      if (isTyping(e.target)) schedule("typing");
      else schedule("now");
    };
    // "change" fires on blur for text fields (flush) and on pick for
    // selects/checkboxes/files/dates (save now).
    const onChange = () => schedule("now");
    const onFocusOut = (e: FocusEvent) => {
      if (timer.current) schedule("now");
      const target = e.target;
      if (
        (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) &&
        !target.checkValidity()
      ) {
        target.reportValidity();
      }
    };

    form.addEventListener("input", onInput);
    form.addEventListener("change", onChange);
    form.addEventListener("focusout", onFocusOut);
    return () => {
      form.removeEventListener("input", onInput);
      form.removeEventListener("change", onChange);
      form.removeEventListener("focusout", onFocusOut);
    };
  }, [schedule, revision]);

  // Unmount (modal closed, navigated away): send whatever's pending. The
  // detached form element still holds its values.
  useEffect(() => {
    mounted.current = true;
    const form = formRef.current;
    return () => {
      mounted.current = false;
      if (form && timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
        void runSave(form);
      }
    };
  }, [runSave, revision]);

  return (
    <AutosaveContext.Provider value={schedule}>
      <form
        key={revision}
        ref={formRef}
        className={className}
        onSubmit={(e) => {
          // Enter in a text field: save now instead of a page submit.
          e.preventDefault();
          if (formRef.current) void runSave(formRef.current);
        }}
      >
        {children}
        <AutosaveStatus status={status} />
      </form>
    </AutosaveContext.Provider>
  );
}

function AutosaveStatus({ status }: { status: Status }) {
  if (status === "idle") return null;
  const text =
    status === "invalid"
      ? "Not saved — fill in the required fields."
      : status === "saved"
        ? "All changes saved"
        : "Saving…";
  return (
    <p className={status === "invalid" ? styles.statusInvalid : styles.status} role="status" aria-live="polite">
      {text}
    </p>
  );
}
