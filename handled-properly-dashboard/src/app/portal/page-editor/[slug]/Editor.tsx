"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ActionBar, FieldLabel, Puck, createUsePuck, type Overrides } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import { config, type PageData } from "@/lib/puck/config";
import { postConfig, type PostData } from "@/lib/puck/post-config";
import { publishPage, savePageDraft } from "@/app/portal/admin/website/pages/actions";
import { publishPost, savePostDraft } from "@/app/portal/admin/website/blog/actions";
import { LabelledImageField } from "@/lib/puck/fields/ImageUploadField";
import type { ImageFieldDef } from "@/lib/puck/field-types";
import { stableStringify } from "@/lib/puck/stable-json";
import styles from "./editor.module.css";

// The drag-and-drop page editor (Puck). See
// docs/adr/0036-site-pages-built-with-puck.md.
//
// Draft vs published: every change autosaves to the draft (the portal
// already autosaves everywhere, see components/portal/save/), and
// Puck's Publish button copies the draft to the published copy, which is
// what /[slug] renders. Both go through server actions that check the
// admin role and clean the document before storing it (lib/puck/validate.ts).
//
// The same editor opens Events Blog posts (kind="post", from
// /portal/page-editor/events/[slug]): same blocks, but the side panel holds
// the post's details (post-config.tsx), it saves to the post, and its
// links point at /events/[slug] and the Events Blog screen.

const usePuck = createUsePuck();

type SaveState = { kind: "idle" | "saving" | "saved" | "published" | "error"; message?: string };

// The save status lives outside React state on purpose. If Editor held it
// in useState, every keystroke ("Saving…") and every autosave ("Saved")
// would re-render <Puck>, and anything Puck is handed that isn't stable
// (overrides, permissions) makes it re-mount the field widgets and the
// inline rich text editor, which throws the cursor out of the text box.
// Only <SaveBadge> subscribes, so only the badge re-renders.
function createSaveStore(initial: SaveState) {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set(next: SaveState) {
      state = next;
      listeners.forEach((l) => l());
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}
type SaveStore = ReturnType<typeof createSaveStore>;

export default function Editor({
  kind = "page",
  slug,
  title,
  initialData,
  hasUnpublishedChanges,
  metadata,
}: {
  kind?: "page" | "post";
  /** Handed to Puck: the shop blocks read the catalog from it
   *  (src/lib/shop/metadata.ts). Comes from the server, so it's stable
   *  across renders. */
  metadata?: Record<string, unknown>;
  slug: string;
  /** Header title for pages. Posts leave it out, so Puck shows the post's
   *  own title field and it updates as the admin types. */
  title?: string;
  initialData: PageData | PostData;
  hasUnpublishedChanges: boolean;
}) {
  const isPost = kind === "post";
  const liveHref = isPost ? `/events/${slug}` : `/${slug}`;
  const listHref = isPost ? "/portal/admin/website/blog" : "/portal/admin/website/pages";
  const listLabel = isPost ? "All posts" : "All pages";
  const [save] = useState(() => createSaveStore({ kind: hasUnpublishedChanges ? "saved" : "idle" }));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The document as last loaded or saved, to tell a real edit from a no-op.
  const baseline = useRef(stableStringify(initialData));
  // Whether the admin has done anything yet (pressed a key or the pointer
  // in the editor, or moved focus into the canvas, which blurs this window).
  const touched = useRef(false);
  // Every change gets a number. Saves run one after another (so the server
  // always stores them in order), and only the newest change's result sets
  // the badge: an older save finishing must not say "Draft saved" while a
  // newer edit is still waiting to go.
  const latest = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const enqueue = useCallback(<T,>(run: () => Promise<T>): Promise<T> => {
    const next = queue.current.then(run);
    queue.current = next.catch(() => undefined);
    return next;
  }, []);

  const onChange = useCallback(
    (data: PageData) => {
      // Only a real change is saved. Puck can also report a change on load,
      // when it fills in a block's missing defaults; that arrives before the
      // admin has touched anything, so it becomes the new baseline instead
      // of a save (which would mark an untouched page "not published").
      const json = stableStringify(data);
      if (json === baseline.current) return;
      baseline.current = json;
      if (!touched.current) return;
      if (timer.current) clearTimeout(timer.current);
      const mine = ++latest.current;
      save.set({ kind: "saving" });
      timer.current = setTimeout(async () => {
        timer.current = null;
        try {
          const result = await enqueue(() => (isPost ? savePostDraft(slug, data) : savePageDraft(slug, data)));
          if (mine !== latest.current) return;
          save.set("error" in result ? { kind: "error", message: result.error } : { kind: "saved" });
        } catch {
          if (mine === latest.current) save.set({ kind: "error", message: "Couldn't save. Check your connection." });
        }
      }, 700);
    },
    [slug, save, isPost, enqueue]
  );

  useEffect(() => {
    const mark = () => {
      touched.current = true;
    };
    window.addEventListener("pointerdown", mark, true);
    window.addEventListener("keydown", mark, true);
    window.addEventListener("blur", mark);
    return () => {
      window.removeEventListener("pointerdown", mark, true);
      window.removeEventListener("keydown", mark, true);
      window.removeEventListener("blur", mark);
    };
  }, []);

  // Leaving while a change is still being saved would lose it, so ask first.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (save.get().kind === "saving") e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [save]);

  const onPublish = useCallback(
    async (data: PageData) => {
      // Publish sends the whole current document, so a pending draft save
      // for an older version isn't needed any more.
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      const mine = ++latest.current;
      save.set({ kind: "saving" });
      try {
        const result = await enqueue(() => (isPost ? publishPost(slug, data) : publishPage(slug, data)));
        if (mine !== latest.current) return;
        save.set("error" in result ? { kind: "error", message: result.error } : { kind: "published" });
      } catch {
        if (mine === latest.current) save.set({ kind: "error", message: "Couldn't publish. Check your connection." });
      }
    },
    [slug, save, isPost, enqueue]
  );

  // Stable across renders (see createSaveStore): new override components
  // each render would re-mount Puck's fields and inline editors.
  const overrides = useMemo<Partial<Overrides>>(
    () => ({
      // The editor-only half of the "image" field type declared in the shared config.
      fieldTypes: {
        image: ({ field, name, value, onChange, readOnly }) => (
          <LabelledImageField
            label={field.label ?? name}
            fallbackLabel={(field as ImageFieldDef).emptyLabel}
            value={value}
            onChange={onChange}
            readOnly={readOnly}
          />
        ),
        // The editor-only half of the "date" field type (posts' event date).
        date: ({ field, name, value, onChange, readOnly }) => (
          <FieldLabel label={field.label ?? name} el="label" readOnly={readOnly}>
            <input
              type="date"
              className={styles.dateInput}
              value={(value as string | undefined) ?? ""}
              onChange={(e) => onChange(e.target.value)}
              readOnly={readOnly}
            />
          </FieldLabel>
        ),
      },
      // Puck's own Publish (children) is a <span>, so it is swapped for
      // PublishButton, a real <button> that runs the same onPublish.
      headerActions: () => (
        <>
          <SaveBadge store={save} />
          <a className={styles.headerLink} href={liveHref} target="_blank" rel="noreferrer">
            View live ↗
          </a>
          <a className={styles.headerLink} href={listHref}>
            {listLabel}
          </a>
          <PublishButton onPublish={onPublish} />
        </>
      ),
      // Puck's drag and drop has no keyboard support (puckeditor/puck#1953),
      // and ADR-0025 kept Move Up/Down because native drag had none
      // either. So each block's action bar keeps those two buttons.
      actionBar: ({ label, children, parentAction }) => (
        <ActionBar label={label}>
          <ActionBar.Group>{parentAction}</ActionBar.Group>
          <ActionBar.Group>
            <MoveButtons />
            {children}
          </ActionBar.Group>
        </ActionBar>
      ),
    }),
    [save, liveHref, listHref, listLabel, onPublish]
  );

  return (
    <div className={styles.shell}>
      <Puck
        // Same blocks either way; only the root (side panel + frame) differs.
        config={(isPost ? postConfig : config) as unknown as typeof config}
        data={initialData as PageData}
        onChange={onChange}
        onPublish={onPublish}
        headerTitle={isPost ? undefined : title}
        headerPath={liveHref}
        overrides={overrides}
        metadata={metadata}
      />
    </div>
  );
}

function MoveButtons() {
  const selectedItem = usePuck((s) => s.selectedItem);
  const getSelectorForId = usePuck((s) => s.getSelectorForId);
  const getItemBySelector = usePuck((s) => s.getItemBySelector);
  const dispatch = usePuck((s) => s.dispatch);

  const id = selectedItem?.props?.id as string | undefined;
  const selector = id ? getSelectorForId(id) : undefined;
  if (!selector) return null;

  const { index, zone } = selector;
  const hasNext = Boolean(getItemBySelector({ index: index + 1, zone }));

  const move = (to: number) => {
    dispatch({ type: "reorder", sourceIndex: index, destinationIndex: to, destinationZone: zone });
    dispatch({ type: "setUi", ui: { itemSelector: { index: to, zone } } });
  };

  return (
    <>
      <ActionBar.Action label="Move up" disabled={index === 0} onClick={() => move(index - 1)}>
        ↑
      </ActionBar.Action>
      <ActionBar.Action label="Move down" disabled={!hasNext} onClick={() => move(index + 1)}>
        ↓
      </ActionBar.Action>
    </>
  );
}

function PublishButton({ onPublish }: { onPublish: (data: PageData) => Promise<void> }) {
  const data = usePuck((s) => s.appState.data);
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={styles.publish}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await onPublish(data as PageData);
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? "Publishing…" : "Publish"}
    </button>
  );
}

function SaveBadge({ store }: { store: SaveStore }) {
  const state = useSyncExternalStore(store.subscribe, store.get, store.get);
  const text =
    state.kind === "saving"
      ? "Saving draft…"
      : state.kind === "saved"
        ? "Draft saved · not published"
        : state.kind === "published"
          ? "Published"
          : state.kind === "error"
            ? `Error: ${state.message}`
            : "Up to date";
  return <span className={`${styles.badge} ${styles[`badge_${state.kind}`]}`}>{text}</span>;
}
