"use client";

import { useRef, useState } from "react";
import { FieldLabel } from "@puckeditor/core";
import { uploadSiteImage } from "@/app/portal/admin/website/actions";
import { imageSrc } from "../sections/shared";
import styles from "./ImageUploadField.module.css";

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024 - 64 * 1024; // leave room for the form's own fields

// The config (lib/puck/config.tsx) is imported by Server Components too,
// and on the server `@puckeditor/core` resolves to its RSC build, which
// only exports Render/resolveAllData/migrate/transformProps/walkTree.
// Editor-only imports like FieldLabel must therefore live in "use client"
// files like this one, never in the shared config.
export function LabelledImageField(props: Parameters<typeof ImageUploadField>[0] & { label: string }) {
  return (
    <FieldLabel label={props.label} el="div" readOnly={props.readOnly}>
      <ImageUploadField {...props} />
    </FieldLabel>
  );
}

// The editor's widget for the "image" field type (field-types.ts). It
// uploads through uploadSiteImage() (admin-only, site-images bucket) and
// stores the returned storage path, never a URL, matching how
// hero_image_path and cover_image_path work.
export function ImageUploadField({
  value,
  onChange,
  readOnly,
  fallbackLabel,
}: {
  value: string | null | undefined;
  onChange: (value: string | null) => void;
  readOnly?: boolean;
  fallbackLabel?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setBusy(true);
    setError(null);
    // Server actions accept at most 4 MB (next.config.ts), so say so
    // up front rather than letting the request fail.
    if (file.size > MAX_UPLOAD_BYTES) {
      setBusy(false);
      setError("That image is over 4 MB. Choose a smaller one.");
      return;
    }
    const formData = new FormData();
    formData.set("image", file);
    try {
      const result = await uploadSiteImage(formData);
      if ("error" in result) setError(result.error);
      else onChange(result.path);
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.wrap}>
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageSrc(value) ?? ""} alt="" className={styles.preview} />
      ) : (
        <div className={styles.empty}>{fallbackLabel ?? "No image"}</div>
      )}
      <div className={styles.row}>
        <button
          type="button"
          className={styles.button}
          disabled={readOnly || busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? "Uploading…" : value ? "Replace" : "Upload"}
        </button>
        {value && (
          <button type="button" className={styles.buttonGhost} disabled={readOnly || busy} onClick={() => onChange(null)}>
            Remove
          </button>
        )}
      </div>
      {error && <p className={styles.error}>{error}</p>}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}
