"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import Modal from "@/components/portal/Modal";
import SubmitButton from "@/components/portal/SubmitButton";
import AutosaveForm from "@/components/portal/save/AutosaveForm";
import { imageSrc } from "@/lib/puck/sections/shared";
import { centsToInput, formatPrice, type ShopCategory, type ShopItem } from "@/lib/shop/types";
import shared from "@/styles/admin-shared.module.css";
import site from "../website.module.css";
import { TrashIcon } from "../icons";
import { useOptimisticList } from "../useOptimisticList";
import {
  createCategory,
  createItem,
  deleteCategory,
  deleteItem,
  moveCategory,
  moveItem,
  updateCategory,
  updateItem,
  type ActionState,
} from "./actions";
import styles from "./shop.module.css";

// The two lists on Website › Shop. Moves and deletes change the list at
// once and save behind it (useOptimisticList); a failure opens the
// portal's save-error popup. Edit forms save as you type (AutosaveForm).

// ================================================================ shared

function Thumb({ src }: { src: string | null }) {
  return (
    <span className={styles.thumb} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" /> : "No photo"}
    </span>
  );
}

function RowActions({
  label,
  first,
  last,
  onMove,
  onEdit,
  confirming,
  onBin,
}: {
  label: string;
  first: boolean;
  last: boolean;
  onMove: (dir: "up" | "down") => void;
  onEdit: () => void;
  confirming: boolean;
  onBin: () => void;
}) {
  return (
    <div className={styles.actions}>
      <button type="button" className={shared.iconButton} disabled={first} onClick={() => onMove("up")} aria-label={`Move ${label} up`}>
        ↑
      </button>
      <button type="button" className={shared.iconButton} disabled={last} onClick={() => onMove("down")} aria-label={`Move ${label} down`}>
        ↓
      </button>
      <button type="button" className={shared.secondaryButton} onClick={onEdit}>
        Edit
      </button>
      <button
        type="button"
        className={`${shared.secondaryButton} ${styles.bin}`}
        aria-label={`Delete ${label}`}
        aria-expanded={confirming}
        title="Delete"
        onClick={onBin}
      >
        <TrashIcon />
      </button>
    </div>
  );
}

/** "Delete …?" inside the row, instead of a browser confirm box. */
function ConfirmDelete({ title, text, button, onCancel, onDelete }: { title: string; text: string; button: string; onCancel: () => void; onDelete: () => void }) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => cancelRef.current?.focus(), []);
  return (
    <div className={styles.confirm} role="group" aria-labelledby={id} onKeyDown={(e) => e.key === "Escape" && onCancel()}>
      <div>
        <p id={id} className={styles.confirmTitle}>
          {title}
        </p>
        <p className={styles.confirmText}>{text}</p>
      </div>
      <div className={styles.confirmButtons}>
        <button ref={cancelRef} type="button" className={shared.secondaryButton} onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className={`${shared.primaryButton} ${styles.danger}`} onClick={onDelete}>
          <TrashIcon />
          {button}
        </button>
      </div>
    </div>
  );
}

/**
 * Photo upload with an instant preview of the picked file. In an edit form
 * the file uploads on pick (AutosaveForm), and "Remove current photo"
 * (name="remove_image") clears it. When the saved photo changes, the
 * preview gives way to it.
 */
function PhotoField({ id, current }: { id: string; current: string | null }) {
  const [preview, setPreview] = useState<string | null>(null);
  const [savedPath, setSavedPath] = useState(current);
  if (savedPath !== current) {
    setSavedPath(current);
    setPreview(null);
  }
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  return (
    <div className={shared.field}>
      <label className={shared.label} htmlFor={id}>
        {current ? "Replace photo" : "Photo"} <span className={shared.optional}>(optional)</span>
      </label>
      <div className={styles.photoRow}>
        <Thumb src={preview ?? imageSrc(current)} />
        <input
          id={id}
          name="image"
          type="file"
          accept="image/*"
          className={shared.input}
          onChange={(e) => {
            const file = e.target.files?.[0];
            setPreview(file ? URL.createObjectURL(file) : null);
          }}
        />
      </div>
      {current && !preview && (
        <label className={shared.checkboxRow}>
          <input type="checkbox" name="remove_image" />
          Remove current photo
        </label>
      )}
    </div>
  );
}

/** An on/off setting: a switch with what it does written next to it. */
function Switch({ name, label, hint, defaultChecked }: { name: string; label: string; hint: string; defaultChecked: boolean }) {
  return (
    <label className={styles.switchRow}>
      <input type="checkbox" role="switch" name={name} defaultChecked={defaultChecked} className={styles.switchInput} />
      <span className={styles.switchTrack} aria-hidden="true" />
      <span>
        <span className={styles.switchLabel}>{label}</span>
        <span className={styles.switchHint}>{hint}</span>
      </span>
    </label>
  );
}

/** A form for something new: closes its modal once the save worked. */
function useCreate(action: (s: ActionState, f: FormData) => Promise<ActionState>, onDone: () => void) {
  const [state, formAction] = useActionState(action, null);
  useEffect(() => {
    if (state && "ok" in state) onDone();
  }, [state, onDone]);
  return { error: state && "error" in state ? state.error : null, formAction };
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// ============================================================ categories

function CategoryFields({ c }: { c?: ShopCategory }) {
  const key = c?.id ?? "new";
  return (
    <>
      <div className={shared.field}>
        <label className={shared.label} htmlFor={`cat-name-${key}`}>
          Name
        </label>
        <input id={`cat-name-${key}`} name="name" required maxLength={80} defaultValue={c?.name} className={shared.input} placeholder="e.g. Gift cards" />
      </div>
      <div className={shared.field}>
        <label className={shared.label} htmlFor={`cat-desc-${key}`}>
          Short description <span className={shared.optional}>(optional, shown under the name in some styles)</span>
        </label>
        <textarea id={`cat-desc-${key}`} name="description" rows={2} maxLength={500} defaultValue={c?.description} className={shared.input} />
      </div>
      <PhotoField id={`cat-photo-${key}`} current={c?.image ?? null} />
    </>
  );
}

function NewCategoryForm({ onDone }: { onDone: () => void }) {
  const { error, formAction } = useCreate(createCategory, onDone);
  return (
    <form action={formAction} className={shared.form}>
      {error && <p className={shared.error}>{error}</p>}
      <CategoryFields />
      <div className={shared.actions}>
        <SubmitButton pendingLabel="Adding…">Add category</SubmitButton>
      </div>
    </form>
  );
}

export function CategoryList({ categories, items }: { categories: ShopCategory[]; items: ShopItem[] }) {
  const { shown, remove, move } = useOptimisticList(categories);
  const [adding, setAdding] = useState(false);
  // Looked up in fresh props, so the open form shows what was just saved.
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const editing = categories.find((c) => c.id === editingId) ?? null;

  return (
    <>
      <div className={shared.sectionHeaderRow}>
        <div>
          <h2 id="categories-heading" className={shared.sectionHeading} style={{ marginBottom: 4 }}>
            Categories
          </h2>
          <p className={styles.sectionText}>The groups your items are sorted into. Visitors can click one to see just its items.</p>
        </div>
        <button type="button" className={`${shared.primaryButton} ${styles.newButton}`} onClick={() => setAdding(true)}>
          <span aria-hidden="true">+</span> New category
        </button>
      </div>

      {shown.length === 0 ? (
        <p className={shared.emptyState}>No categories yet.</p>
      ) : (
        <ul className={styles.list}>
          {shown.map((c, i) => {
            const mine = items.filter((it) => it.categoryId === c.id);
            const hidden = mine.filter((it) => !it.visible).length;
            return (
              <li key={c.id} className={styles.row}>
                <div className={styles.rowMain}>
                  <Thumb src={imageSrc(c.image)} />
                  <div className={styles.info}>
                    <p className={styles.name}>{c.name}</p>
                    <p className={styles.sub}>
                      {plural(mine.length, "item")}
                      {hidden > 0 && ` · ${hidden} hidden`}
                    </p>
                  </div>
                  <RowActions
                    label={c.name}
                    first={i === 0}
                    last={i === shown.length - 1}
                    onMove={(dir) =>
                      move(c.id, dir, () => moveCategory(c.id, dir), { key: `shop-category-move:${c.id}`, label: "Reordering categories" })
                    }
                    onEdit={() => setEditingId(c.id)}
                    confirming={confirmId === c.id}
                    onBin={() => setConfirmId(confirmId === c.id ? null : c.id)}
                  />
                </div>
                {confirmId === c.id && (
                  <ConfirmDelete
                    title={`Delete “${c.name}”?`}
                    text={
                      mine.length
                        ? `Its ${plural(mine.length, "item")} stay in the shop, under “No category”. This can't be undone.`
                        : "It has no items. This can't be undone."
                    }
                    button="Delete category"
                    onCancel={() => setConfirmId(null)}
                    onDelete={() => {
                      setConfirmId(null);
                      remove(c.id, () => deleteCategory(c.id), { key: `shop-category-delete:${c.id}`, label: `Deleting “${c.name}”` });
                    }}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Modal open={adding} onClose={() => setAdding(false)} title="New category">
        {adding && <NewCategoryForm onDone={() => setAdding(false)} />}
      </Modal>
      <Modal open={editing !== null} onClose={() => setEditingId(null)} title="Edit category">
        {editing && (
          <AutosaveForm action={updateCategory.bind(null, editing.id)} saveKey={`shop-category:${editing.id}`} label={`Category “${editing.name}”`} className={shared.form}>
            <CategoryFields c={editing} />
            <p className={styles.savesNote}>Changes save as you type.</p>
          </AutosaveForm>
        )}
      </Modal>
    </>
  );
}

// ================================================================= items

function ItemFields({ it, categories, categoryId }: { it?: ShopItem; categories: ShopCategory[]; categoryId?: string | null }) {
  const key = it?.id ?? "new";
  return (
    <>
      <div className={shared.field}>
        <label className={shared.label} htmlFor={`item-name-${key}`}>
          Name
        </label>
        <input id={`item-name-${key}`} name="name" required maxLength={200} defaultValue={it?.name} className={shared.input} placeholder="e.g. Gift card · $50" />
      </div>
      <div className={shared.formRow}>
        <div className={shared.field}>
          <label className={shared.label} htmlFor={`item-price-${key}`}>
            Price ($)
          </label>
          <input
            id={`item-price-${key}`}
            name="price"
            type="number"
            min={0}
            max={100000}
            step="0.01"
            required
            defaultValue={it ? centsToInput(it.priceCents) : undefined}
            className={shared.input}
            placeholder="25"
          />
        </div>
        <div className={shared.field}>
          <label className={shared.label} htmlFor={`item-cat-${key}`}>
            Category
          </label>
          <select id={`item-cat-${key}`} name="categoryId" defaultValue={it ? (it.categoryId ?? "") : (categoryId ?? categories[0]?.id ?? "")} className={shared.select}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            <option value="">No category</option>
          </select>
        </div>
      </div>
      <div className={shared.field}>
        <label className={shared.label} htmlFor={`item-desc-${key}`}>
          Short description <span className={shared.optional}>(optional, one line shown on the item)</span>
        </label>
        <input id={`item-desc-${key}`} name="description" maxLength={300} defaultValue={it?.description} className={shared.input} />
      </div>
      <div className={shared.field}>
        <label className={shared.label} htmlFor={`item-details-${key}`}>
          Details <span className={shared.optional}>(optional, shown when a visitor opens the item; leave a blank line between paragraphs)</span>
        </label>
        <textarea id={`item-details-${key}`} name="details" rows={6} maxLength={5000} defaultValue={it?.details} className={shared.input} />
      </div>
      <PhotoField id={`item-photo-${key}`} current={it?.image ?? null} />
      <Switch name="visible" label="Show in shop" hint="Off hides it from the site. It stays here so you can turn it back on." defaultChecked={it?.visible ?? true} />
      <Switch name="soldOut" label="Sold out" hint="Still shown, marked Sold out, and can't be added to the cart." defaultChecked={it?.soldOut ?? false} />
    </>
  );
}

function NewItemForm({ categories, categoryId, onDone }: { categories: ShopCategory[]; categoryId: string | null; onDone: () => void }) {
  const { error, formAction } = useCreate(createItem, onDone);
  return (
    <form action={formAction} className={shared.form}>
      {error && <p className={shared.error}>{error}</p>}
      <ItemFields categories={categories} categoryId={categoryId} />
      <div className={shared.actions}>
        <SubmitButton pendingLabel="Adding…">Add item</SubmitButton>
      </div>
    </form>
  );
}

function ItemStatus({ it }: { it: ShopItem }) {
  const [label, tone] = !it.visible ? ["Hidden", site.dotMuted] : it.soldOut ? ["Sold out", site.dotWarn] : ["In shop", site.dotOk];
  return (
    <span className={`${site.status} ${styles.status}`}>
      <span className={`${site.dot} ${tone}`} />
      {label}
    </span>
  );
}

export function ItemList({ categories, items }: { categories: ShopCategory[]; items: ShopItem[] }) {
  // Items arrive grouped by category, so neighbours in this flat list are
  // neighbours in their group, and a move swaps within the group.
  const { shown, remove, move } = useOptimisticList(items);
  const [adding, setAdding] = useState<{ categoryId: string | null } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const editing = items.find((x) => x.id === editingId) ?? null;

  const groups = [
    ...categories.map((c) => ({ id: c.id as string | null, name: c.name, items: shown.filter((it) => it.categoryId === c.id) })),
    { id: null, name: "No category", items: shown.filter((it) => !it.categoryId) },
  ].filter((g) => g.id !== null || g.items.length > 0);

  return (
    <>
      <div className={shared.sectionHeaderRow}>
        <div>
          <h2 id="items-heading" className={shared.sectionHeading} style={{ marginBottom: 4 }}>
            Items
          </h2>
          <p className={styles.sectionText}>Everything you sell, grouped by category. The order here is the order on the site.</p>
        </div>
        <button type="button" className={`${shared.primaryButton} ${styles.newButton}`} onClick={() => setAdding({ categoryId: null })}>
          <span aria-hidden="true">+</span> New item
        </button>
      </div>

      {groups.length === 0 && <p className={shared.emptyState}>No items yet.</p>}

      {groups.map((g) => (
        <div key={g.id ?? "none"} className={styles.group}>
          <div className={styles.groupHead}>
            <h3 className={styles.groupTitle}>
              {g.name} <span className={styles.groupCount}>{g.items.length}</span>
            </h3>
            {g.id && (
              <button type="button" className={styles.addHere} onClick={() => setAdding({ categoryId: g.id })}>
                + Add an item here
              </button>
            )}
          </div>
          {g.items.length === 0 ? (
            <p className={styles.groupEmpty}>No items in this category yet.</p>
          ) : (
            <ul className={styles.list}>
              {g.items.map((it, i) => (
                <li key={it.id} className={`${styles.row} ${!it.visible ? styles.rowHidden : ""}`}>
                  <div className={styles.rowMain}>
                    <Thumb src={imageSrc(it.image)} />
                    <div className={styles.info}>
                      <p className={styles.name}>{it.name}</p>
                      <p className={styles.sub}>{it.description || "No description"}</p>
                    </div>
                    <span className={styles.price}>{formatPrice(it.priceCents)}</span>
                    <ItemStatus it={it} />
                    <RowActions
                      label={it.name}
                      first={i === 0}
                      last={i === g.items.length - 1}
                      onMove={(dir) => move(it.id, dir, () => moveItem(it.id, dir), { key: `shop-item-move:${it.id}`, label: "Reordering items" })}
                      onEdit={() => setEditingId(it.id)}
                      confirming={confirmId === it.id}
                      onBin={() => setConfirmId(confirmId === it.id ? null : it.id)}
                    />
                  </div>
                  {confirmId === it.id && (
                    <ConfirmDelete
                      title={`Delete “${it.name}”?`}
                      text="It disappears from the shop. To take it off the site for a while instead, turn off “Show in shop”."
                      button="Delete item"
                      onCancel={() => setConfirmId(null)}
                      onDelete={() => {
                        setConfirmId(null);
                        remove(it.id, () => deleteItem(it.id), { key: `shop-item-delete:${it.id}`, label: `Deleting “${it.name}”` });
                      }}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}

      <Modal open={adding !== null} onClose={() => setAdding(null)} title="New item">
        {adding && <NewItemForm categories={categories} categoryId={adding.categoryId} onDone={() => setAdding(null)} />}
      </Modal>
      <Modal open={editing !== null} onClose={() => setEditingId(null)} title="Edit item">
        {editing && (
          <AutosaveForm action={updateItem.bind(null, editing.id)} saveKey={`shop-item:${editing.id}`} label={`Item “${editing.name}”`} className={shared.form}>
            <ItemFields it={editing} categories={categories} />
            <p className={styles.savesNote}>Changes save as you type.</p>
          </AutosaveForm>
        )}
      </Modal>
    </>
  );
}
