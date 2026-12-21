"use client";

import { useRef, useState } from "react";
import { setContactCategories } from "./actions";
import SelectDropdown from "@/components/portal/SelectDropdown";
import ContactMetadataButton from "./ContactMetadataButton";
import { useSave } from "@/components/portal/save/useSave";
import styles from "@/styles/admin-shared.module.css";

export type ContactRowData = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  metadata: Record<string, unknown> | null;
  isClient: boolean;
  isStaff: boolean;
  isVendor: boolean;
  categoryIds: string[];
  attendingEventNames: string[];
};

export default function ContactRow({
  contact,
  allCategories,
}: {
  contact: ContactRowData;
  allCategories: { id: string; name: string }[];
}) {
  const [expanded, setExpanded] = useState(false);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState(contact.categoryIds);
  const save = useSave();
  // What's actually stored — where a dismissed failure puts the pills back.
  const savedCategoryIds = useRef(contact.categoryIds);
  // Each save sends the whole list, so run them one after another: the last
  // click always lands last.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const saveCategories = (next: string[]) => {
    setSelectedCategoryIds(next);
    queue.current = queue.current.then(() =>
      save(() => setContactCategories(contact.id, next), {
        key: `contact-categories:${contact.id}`,
        label: `Categories for ${contact.name}`,
        rollback: () => setSelectedCategoryIds(savedCategoryIds.current),
      }).then((ok) => {
        if (ok) savedCategoryIds.current = next;
      })
    );
  };

  const addCategory = (categoryId: string) => {
    if (!categoryId || selectedCategoryIds.includes(categoryId)) return;
    saveCategories([...selectedCategoryIds, categoryId]);
  };

  const removeCategory = (categoryId: string) => {
    saveCategories(selectedCategoryIds.filter((id) => id !== categoryId));
  };

  return (
    <div className={styles.accordionItem}>
      <button
        type="button"
        className={styles.accordionHeader}
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
      >
        <span className={styles.accordionTitle}>{contact.name}</span>
        <div className={styles.metaRow} style={{ marginLeft: "auto", marginRight: 8 }}>
          {contact.isStaff && <span className={styles.badge}>Staff</span>}
          {contact.isClient && <span className={styles.badgeMuted}>Client</span>}
          {contact.isVendor && <span className={styles.badgeMuted}>Vendor</span>}
        </div>
        <span
          className={`${styles.accordionChevron} ${expanded ? styles.accordionChevronOpen : ""}`}
          aria-hidden="true"
        >
          ▾
        </span>
      </button>

      {expanded && (
        <div className={styles.accordionBody}>

          <table className={`${styles.table} ${styles.keyValueTable}`}>
            <tbody>
              <tr>
                <td>Email</td>
                <td>{contact.email}</td>
              </tr>
              <tr>
                <td>Phone</td>
                <td>{contact.phone || "—"}</td>
              </tr>
            </tbody>
          </table>

          <ContactMetadataButton name={contact.name} metadata={contact.metadata} />

          {(contact.isClient || contact.isStaff || contact.isVendor) && (
            <div className={styles.metaRow}>
              {contact.isClient && <span className={styles.badge}>Client</span>}
              {contact.isStaff && <span className={styles.badge}>Staff</span>}
              {contact.isVendor && <span className={styles.badge}>Vendor</span>}
            </div>
          )}

          <div>
            <span className={styles.label}>Categories</span>
            {selectedCategoryIds.length > 0 && (
              <div className={styles.metaRow} style={{ marginTop: 8 }}>
                {selectedCategoryIds.map((categoryId) => {
                  const category = allCategories.find((c) => c.id === categoryId);
                  return category ? (
                    <span key={category.id} className={styles.pill}>
                      {category.name}
                      <button
                        type="button"
                        className={styles.pillDelete}
                        aria-label={`Remove ${category.name}`}
                        onClick={() => removeCategory(category.id)}
                      >
                        ×
                      </button>
                    </span>
                  ) : null;
                })}
              </div>
            )}
            {allCategories.length === 0 ? (
              <p className={styles.emptyState} style={{ marginTop: 8 }}>
                No categories yet — add one above.
              </p>
            ) : (
              <div style={{ marginTop: 8 }}>
                <SelectDropdown
                  options={allCategories
                    .filter((c) => !selectedCategoryIds.includes(c.id))
                    .map((c) => ({ id: c.id, label: c.name }))}
                  value=""
                  onChange={addCategory}
                  placeholder="Add a category…"
                  searchable
                  searchPlaceholder="Search categories…"
                />
              </div>
            )}
          </div>

          {contact.attendingEventNames.length > 0 && (
            <div>
              <span className={styles.label}>Event attendance</span>
              <div className={styles.metaRow} style={{ marginTop: 8 }}>
                {contact.attendingEventNames.map((name) => (
                  <span key={name} className={styles.pill}>
                    {name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
