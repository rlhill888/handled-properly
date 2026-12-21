"use client";

import { useCallback, useState } from "react";

// Shows a just-changed value right away while its save runs, without
// React's useOptimistic (which drops the change the moment the save fails —
// before the user has chosen Retry or Dismiss in the error popup).
//
// The override remembers which server value it was made against (`from`),
// so it goes inert by itself as soon as the refreshed prop differs from
// that — i.e. the server caught up — and `clear` is only needed on Dismiss.
export function useOptimisticValue<T>(actual: T): [T, (next: T) => void, () => void] {
  const [override, setOverride] = useState<{ from: T; to: T } | null>(null);
  const shown = override && Object.is(override.from, actual) ? override.to : actual;
  const set = useCallback((next: T) => setOverride({ from: actual, to: next }), [actual]);
  const clear = useCallback(() => setOverride(null), []);
  return [shown, set, clear];
}
