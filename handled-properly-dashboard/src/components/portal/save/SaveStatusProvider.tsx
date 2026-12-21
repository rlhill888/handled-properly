"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import SaveErrorToasts from "./SaveErrorToasts";

// Every change in the portal saves itself — there are no Save buttons. This
// provider is the one place a failed save surfaces: a card pinned to the top
// of the screen naming what didn't save, with Retry (save again) and ×
// (give up and put the screen back to what's actually stored). It also counts saves in
// flight so leaving the page mid-save asks first.

export type SaveError = {
  // Saves from the same source replace each other's error instead of
  // stacking — e.g. a form that keeps failing while you type shows one
  // popup, not one per keystroke.
  key: string;
  label: string;
  message: string;
  // Replaces the card's default "Closing undoes this change." line, for
  // saves where closing has nothing to undo (e.g. a one-time submission).
  hint?: string;
  retry: () => void;
  dismiss: () => void;
};

type SaveStatusContextValue = {
  reportError: (error: SaveError) => void;
  clearError: (key: string) => void;
  beginSave: () => () => void;
};

const SaveStatusContext = createContext<SaveStatusContextValue | null>(null);

export function useSaveStatus(): SaveStatusContextValue {
  const ctx = useContext(SaveStatusContext);
  if (!ctx) throw new Error("useSaveStatus must be used inside <SaveStatusProvider>.");
  return ctx;
}

export default function SaveStatusProvider({ children }: { children: React.ReactNode }) {
  const [errors, setErrors] = useState<SaveError[]>([]);
  const pendingCount = useRef(0);

  const reportError = useCallback((error: SaveError) => {
    setErrors((current) => {
      const index = current.findIndex((e) => e.key === error.key);
      if (index === -1) return [...current, error];
      const next = current.slice();
      next[index] = error;
      return next;
    });
  }, []);

  const clearError = useCallback((key: string) => {
    setErrors((current) => current.filter((e) => e.key !== key));
  }, []);

  const beginSave = useCallback(() => {
    pendingCount.current += 1;
    let ended = false;
    return () => {
      if (ended) return;
      ended = true;
      pendingCount.current -= 1;
    };
  }, []);

  // Closing the tab or reloading while a save is still on its way would
  // silently drop it — ask first. In-app navigation doesn't need this:
  // pending saves keep running after the component that started them
  // unmounts.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (pendingCount.current > 0) e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  const value = useMemo(() => ({ reportError, clearError, beginSave }), [reportError, clearError, beginSave]);

  return (
    <SaveStatusContext.Provider value={value}>
      {children}
      <SaveErrorToasts
        errors={errors}
        onRetry={(error) => {
          clearError(error.key);
          error.retry();
        }}
        onDismiss={(error) => {
          clearError(error.key);
          error.dismiss();
        }}
      />
    </SaveStatusContext.Provider>
  );
}
