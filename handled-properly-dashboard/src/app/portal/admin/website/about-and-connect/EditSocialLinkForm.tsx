"use client";

import { useEffect, useState } from "react";
import { updateSocialLink } from "./actions";
import AutosaveForm from "@/components/portal/save/AutosaveForm";
import styles from "@/styles/admin-shared.module.css";
import type { SocialLink } from "@/lib/data/site-content";

export default function EditSocialLinkForm({ link }: { link: SocialLink }) {
  return (
    <AutosaveForm
      action={updateSocialLink.bind(null, link.id)}
      saveKey={`social-link:${link.id}`}
      label="Social link"
      className={styles.form}
    >
      <EditSocialLinkFormFields link={link} />
    </AutosaveForm>
  );
}

// Inside the form so a dismissed save error (which remounts the form)
// also resets this local state.
function EditSocialLinkFormFields({ link }: { link: SocialLink }) {
  // Instant local preview of the picked icon file -- see the equivalent
  // comment in AboutForm.tsx for why an object URL rather than waiting on
  // the upload/save round-trip.
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  };

  const displayUrl = previewUrl ?? link.iconUrl;

  return (
    <>
      {displayUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={displayUrl} alt="" style={{ height: 40, width: 40, objectFit: "contain" }} />
      )}

      <div className={styles.field}>
        <label className={styles.label} htmlFor="social-icon-edit">
          Replace icon <span className={styles.optional}>(optional)</span>
        </label>
        <input
          id="social-icon-edit"
          name="icon"
          type="file"
          accept="image/*"
          className={styles.input}
          onChange={handleFileChange}
        />
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="social-url-edit">
          Link
        </label>
        <input
          id="social-url-edit"
          name="url"
          type="url"
          required
          defaultValue={link.url}
          className={styles.input}
        />
      </div>

    </>
  );
}
