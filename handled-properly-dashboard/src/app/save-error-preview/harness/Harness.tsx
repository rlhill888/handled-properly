"use client";

// TEMPORARY — Playwright harness for the autosave + save-error popup, using
// the real components against a simulated server. Delete with the preview.
import { useState } from "react";
import SaveStatusProvider from "@/components/portal/save/SaveStatusProvider";
import AutosaveForm from "@/components/portal/save/AutosaveForm";
import { useSave } from "@/components/portal/save/useSave";
import MultiSelectField from "@/components/portal/MultiSelectField";
import styles from "@/styles/admin-shared.module.css";

type Record = { name: string; notes: string; size: string; featured: boolean; tags: string[] };

declare global {
  interface Window {
    __fail?: boolean;
    __calls?: Record[];
    __toggleCalls?: number;
  }
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Inner() {
  const [server, setServer] = useState<Record>({ name: "Jordan Ellis", notes: "", size: "m", featured: false, tags: [] });

  const action = async (_prev: null, fd: FormData) => {
    const sent: Record = {
      name: String(fd.get("name") ?? ""),
      notes: String(fd.get("notes") ?? ""),
      size: String(fd.get("size") ?? ""),
      featured: fd.get("featured") === "on",
      tags: fd.getAll("tags").map(String),
    };
    window.__calls = [...(window.__calls ?? []), sent];
    await delay(300);
    if (window.__fail) return { error: "Simulated server failure." };
    setServer(sent);
    return null;
  };

  // Instant-save pattern (useSave + local optimistic value + rollback).
  const save = useSave();
  const [storedToggle, setStoredToggle] = useState(false);
  const [shownToggle, setShownToggle] = useState<boolean | null>(null);
  const toggle = shownToggle ?? storedToggle;

  const flip = () => {
    const next = !toggle;
    setShownToggle(next);
    void save(
      async () => {
        window.__toggleCalls = (window.__toggleCalls ?? 0) + 1;
        await delay(300);
        if (window.__fail) return { error: "Simulated toggle failure." };
        setStoredToggle(next);
        setShownToggle(null);
        return null;
      },
      { key: "harness-toggle", label: "Harness toggle", rollback: () => setShownToggle(null) }
    );
  };

  return (
    <div className={styles.page}>
      <AutosaveForm action={action} saveKey="harness" label="Harness record" className={styles.form}>
        <input data-testid="name" name="name" required defaultValue={server.name} className={styles.input} />
        <textarea data-testid="notes" name="notes" defaultValue={server.notes} className={styles.textarea} />
        <select data-testid="size" name="size" defaultValue={server.size} className={styles.select}>
          <option value="s">S</option>
          <option value="m">M</option>
          <option value="l">L</option>
        </select>
        <label>
          <input data-testid="featured" type="checkbox" name="featured" defaultChecked={server.featured} /> Featured
        </label>
        <MultiSelectField
          name="tags"
          label="Tags"
          placeholder="Add tag"
          initialSelectedIds={server.tags}
          options={[
            { id: "a", label: "Alpha" },
            { id: "b", label: "Beta" },
          ]}
        />
      </AutosaveForm>

      <button type="button" data-testid="toggle" onClick={flip} className={styles.secondaryButton}>
        Toggle: {toggle ? "on" : "off"}
      </button>

      <pre data-testid="server">{JSON.stringify({ ...server, toggle: storedToggle })}</pre>
    </div>
  );
}

export default function Harness() {
  return (
    <SaveStatusProvider>
      <Inner />
    </SaveStatusProvider>
  );
}
