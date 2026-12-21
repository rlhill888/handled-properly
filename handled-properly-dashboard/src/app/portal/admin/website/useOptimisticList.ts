"use client";

import { useRef, useState } from "react";
import { useSave, type SaveOptions } from "@/components/portal/save/useSave";

// Shared by the website's reorderable/deletable card lists (Trusted By,
// Values, Social Links, Featured Items): the list changes on screen the
// moment you click, and the server catches up behind it.
//
// The optimistic list only applies while `items` is still the props array
// it was built from — once a save's revalidation delivers fresh props, they
// win. Saves run one after another, since moves are relative ("up one") and
// must land in the order clicked. Dismissing a failed save drops every
// unconfirmed change and shows what's stored.
export function useOptimisticList<T extends { id: string }>(items: T[]) {
  const save = useSave();
  const [optimistic, setOptimistic] = useState<{ from: T[]; to: T[] } | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const shown = optimistic && optimistic.from === items ? optimistic.to : items;

  const apply = (next: T[], run: () => Promise<unknown>, options: Omit<SaveOptions, "rollback">) => {
    setOptimistic({ from: items, to: next });
    queue.current = queue.current.then(() =>
      save(run, { ...options, rollback: () => setOptimistic(null) })
    );
  };

  const remove = (id: string, run: () => Promise<unknown>, options: Omit<SaveOptions, "rollback">) =>
    apply(
      shown.filter((item) => item.id !== id),
      run,
      options
    );

  const move = (
    id: string,
    direction: "up" | "down",
    run: () => Promise<unknown>,
    options: Omit<SaveOptions, "rollback">
  ) => {
    const index = shown.findIndex((item) => item.id === id);
    const target = direction === "up" ? index - 1 : index + 1;
    if (index === -1 || target < 0 || target >= shown.length) return;
    const next = shown.slice();
    [next[index], next[target]] = [next[target], next[index]];
    apply(next, run, options);
  };

  return { shown, remove, move };
}
