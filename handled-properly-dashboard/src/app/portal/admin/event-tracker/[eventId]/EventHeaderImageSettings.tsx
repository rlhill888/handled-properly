"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { setEventHeaderImage, removeEventHeaderImage } from "../actions";
import { useSave } from "@/components/portal/save/useSave";
import styles from "@/styles/admin-shared.module.css";

export default function EventHeaderImageSettings({
  eventId,
  hasImage,
}: {
  eventId: string;
  hasImage: boolean;
}) {
  const router = useRouter();
  const save = useSave();
  // A local preview of the picked file, shown while it uploads and cleared
  // once the upload settles (the page header then shows the stored image).
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const showImage = (hasImage && !removed) || previewUrl !== null;

  const handleUpload = (file: File) => {
    setRemoved(false);
    setPreviewUrl(URL.createObjectURL(file));
    const formData = new FormData();
    formData.append("header_image", file);
    void save(
      async () => {
        const result = await setEventHeaderImage(eventId, null, formData);
        if (!result?.error) {
          setPreviewUrl(null);
          router.refresh();
        }
        return result;
      },
      {
        key: `event-header-image:${eventId}`,
        label: "Event header image",
        rollback: () => setPreviewUrl(null),
      }
    );
  };

  const handleRemove = () => {
    if (!confirm("Remove this event's header image?")) return;
    setRemoved(true);
    setPreviewUrl(null);
    void save(
      async () => {
        const result = await removeEventHeaderImage(eventId);
        if (!result?.error) router.refresh();
        return result;
      },
      {
        key: `event-header-image:${eventId}`,
        label: "Removing the event header image",
        rollback: () => setRemoved(false),
      }
    );
  };

  return (
    <div className={styles.field}>
      <span className={styles.label}>Header image</span>
      {previewUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={previewUrl} alt="" className={styles.eventHeaderImage} />
      )}
      <div className={styles.eventHeaderImageControls}>
        <label className={styles.secondaryButton}>
          {previewUrl ? "Uploading…" : showImage ? "Change image" : "Add header image"}
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) handleUpload(file);
            }}
          />
        </label>
        {showImage && !previewUrl && (
          <button type="button" className={styles.dangerButton} onClick={handleRemove}>
            Remove
          </button>
        )}
      </div>
    </div>
  );
}
