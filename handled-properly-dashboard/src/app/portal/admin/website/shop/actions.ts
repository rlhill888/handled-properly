"use server";

import { revalidatePath } from "next/cache";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentActor } from "@/lib/auth/get-current-actor";
import { sanitizeStorageFilename } from "@/lib/storage-filename";
import { slugify } from "@/lib/shop/types";

// Website › Shop: Shop Categories and Shop Items (shop_categories,
// shop_items). Every action checks the admin role, then writes through the
// signed-in session, so RLS (is_admin()) applies too. Photos go to the
// public site-images bucket under shop/. See
// docs/adr/0037-shop-catalog-in-tables-layout-in-puck.md.

/** Create forms close their modal on { ok: true }; edit forms autosave and
 *  treat anything but { error } as saved. */
export type ActionState = { error: string } | { ok: true } | null;
type Result = { error?: string };

type Supabase = Awaited<ReturnType<typeof createSupabaseServerClient>>;

async function requireAdmin() {
  const actor = await getCurrentActor();
  return actor?.role === "admin";
}

function refresh() {
  revalidatePath("/portal/admin/website/shop");
  revalidatePath("/portal/admin/website");
  revalidatePath("/shop");
}

const str = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);

// ------------------------------------------------------------- photos

async function uploadShopImage(file: File): Promise<{ path: string } | { error: string }> {
  if (!file.type.startsWith("image/")) return { error: "The photo must be an image file." };
  const path = `shop/${crypto.randomUUID()}-${sanitizeStorageFilename(file.name)}`;
  const { error } = await createAdminClient()
    .storage.from("site-images")
    .upload(path, file, { contentType: file.type || undefined });
  if (error) return { error: error.message };
  return { path };
}

/** Deletes an uploaded photo. Bundled /public files (the sample data's
 *  photos) aren't in storage, so they're left alone. */
async function removeImage(path: string | null | undefined) {
  if (path && !path.startsWith("/")) await createAdminClient().storage.from("site-images").remove([path]);
}

/** The photo a form asks for: a new upload, none ("Remove current
 *  photo"), or the one already there. */
async function photoFrom(f: FormData, current: string | null): Promise<{ path: string | null; uploaded: boolean } | { error: string }> {
  const file = f.get("image");
  if (file instanceof File && file.size > 0) {
    const up = await uploadShopImage(file);
    return "error" in up ? up : { path: up.path, uploaded: true };
  }
  if (f.get("remove_image") === "on") return { path: null, uploaded: false };
  return { path: current, uploaded: false };
}

// ------------------------------------------------------------ ordering

/** Puts `rows` (one list, in its current order) back as 0..n-1 after
 *  moving one row up or down, writing only the rows whose position changed.
 *  Renumbering, rather than swapping two values, also untangles ties. */
async function reorder(
  rows: { id: string; sort_order: number }[],
  id: string,
  direction: "up" | "down",
  write: (id: string, sortOrder: number) => PromiseLike<{ error: { message: string } | null }>,
): Promise<Result> {
  const i = rows.findIndex((r) => r.id === id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i === -1 || j < 0 || j >= rows.length) return {};
  const next = rows.slice();
  [next[i], next[j]] = [next[j], next[i]];
  const results = await Promise.all(next.map((r, n) => (r.sort_order === n ? null : write(r.id, n))));
  const failed = results.find((r) => r?.error);
  return failed?.error ? { error: failed.error.message } : {};
}

async function nextCategoryOrder(supabase: Supabase) {
  const { data } = await supabase.from("shop_categories").select("sort_order").order("sort_order", { ascending: false }).limit(1);
  return (data?.[0]?.sort_order ?? -1) + 1;
}

async function nextItemOrder(supabase: Supabase, categoryId: string | null) {
  const query = supabase.from("shop_items").select("sort_order").order("sort_order", { ascending: false }).limit(1);
  const { data } = await (categoryId ? query.eq("category_id", categoryId) : query.is("category_id", null));
  return (data?.[0]?.sort_order ?? -1) + 1;
}

// ----------------------------------------------------------- categories

/** The name as a URL, made unique: "gift-cards", then "gift-cards-2". */
async function uniqueSlug(supabase: Supabase, name: string, ownId?: string) {
  const base = slugify(name);
  const { data } = await supabase.from("shop_categories").select("id, slug").like("slug", `${base}%`);
  const taken = new Set((data ?? []).filter((r) => r.id !== ownId).map((r) => r.slug));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

function readCategory(f: FormData): { error: string } | { name: string; description: string } {
  const name = str(f, "name", 80);
  if (!name) return { error: "Give the category a name." };
  return { name, description: str(f, "description", 500) };
}

export async function createCategory(_: ActionState, f: FormData): Promise<ActionState> {
  if (!(await requireAdmin())) return { error: "Not authorized." };
  const c = readCategory(f);
  if ("error" in c) return c;

  const photo = await photoFrom(f, null);
  if ("error" in photo) return photo;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("shop_categories").insert({
    ...c,
    slug: await uniqueSlug(supabase, c.name),
    image_path: photo.path,
    sort_order: await nextCategoryOrder(supabase),
  });
  if (error) {
    if (photo.uploaded) await removeImage(photo.path);
    return { error: error.code === "23505" ? "There's already a category with that name." : error.message };
  }

  refresh();
  return { ok: true };
}

export async function updateCategory(id: string, _: null, f: FormData): Promise<ActionState> {
  if (!(await requireAdmin())) return { error: "Not authorized." };
  const c = readCategory(f);
  if ("error" in c) return c;

  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase.from("shop_categories").select("name, slug, image_path").eq("id", id).maybeSingle();
  if (!existing) return { error: "That category was deleted." };

  const photo = await photoFrom(f, existing.image_path);
  if ("error" in photo) return photo;

  // The slug follows the name, so a renamed category gets a matching link.
  const slug = c.name === existing.name ? existing.slug : await uniqueSlug(supabase, c.name, id);
  const { error } = await supabase
    .from("shop_categories")
    .update({ ...c, slug, image_path: photo.path, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) {
    if (photo.uploaded) await removeImage(photo.path);
    return { error: error.code === "23505" ? "There's already a category with that name." : error.message };
  }
  if (existing.image_path !== photo.path) await removeImage(existing.image_path);

  refresh();
  return null;
}

/** Its items stay in the shop, with no category (the foreign key's
 *  ON DELETE SET NULL). */
export async function deleteCategory(id: string): Promise<Result> {
  if (!(await requireAdmin())) return { error: "Not authorized." };
  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase.from("shop_categories").select("image_path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("shop_categories").delete().eq("id", id);
  if (error) return { error: error.message };
  await removeImage(existing?.image_path);
  refresh();
  return {};
}

export async function moveCategory(id: string, direction: "up" | "down"): Promise<Result> {
  if (!(await requireAdmin())) return { error: "Not authorized." };
  const supabase = await createSupabaseServerClient();
  const { data: rows, error } = await supabase.from("shop_categories").select("id, sort_order").order("sort_order").order("name");
  if (error) return { error: error.message };
  const result = await reorder(rows ?? [], id, direction, (rowId, sort_order) =>
    supabase.from("shop_categories").update({ sort_order }).eq("id", rowId),
  );
  refresh();
  return result;
}

// ---------------------------------------------------------------- items

/** "29", "$12.50", "1,200" → cents. Null if it isn't a price. */
function parsePrice(raw: string): number | null {
  const m = raw.replace(/[$,\s]/g, "").match(/^(\d{1,6})(?:\.(\d{1,2}))?$/);
  if (!m) return null;
  const cents = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return cents <= 10_000_000 ? cents : null;
}

type ItemInput = {
  name: string;
  price_cents: number;
  category_id: string | null;
  description: string;
  details: string;
  is_visible: boolean;
  is_sold_out: boolean;
};

async function readItem(supabase: Supabase, f: FormData): Promise<ItemInput | { error: string }> {
  const name = str(f, "name", 200);
  if (!name) return { error: "Give the item a name." };
  const price = parsePrice(str(f, "price", 20));
  if (price === null) return { error: "Price must be an amount in dollars, like 25 or 12.50 (up to $100,000)." };

  let categoryId: string | null = str(f, "categoryId", 40) || null;
  if (categoryId) {
    const { data } = await supabase.from("shop_categories").select("id").eq("id", categoryId).maybeSingle();
    if (!data) categoryId = null;
  }

  return {
    name,
    price_cents: price,
    category_id: categoryId,
    description: str(f, "description", 300),
    // Paragraph breaks matter here, so only the ends are trimmed.
    details: String(f.get("details") ?? "").slice(0, 5000).trim(),
    is_visible: f.get("visible") === "on",
    is_sold_out: f.get("soldOut") === "on",
  };
}

export async function createItem(_: ActionState, f: FormData): Promise<ActionState> {
  if (!(await requireAdmin())) return { error: "Not authorized." };
  const supabase = await createSupabaseServerClient();
  const it = await readItem(supabase, f);
  if ("error" in it) return it;

  const photo = await photoFrom(f, null);
  if ("error" in photo) return photo;

  const { error } = await supabase.from("shop_items").insert({
    ...it,
    image_path: photo.path,
    sort_order: await nextItemOrder(supabase, it.category_id),
  });
  if (error) {
    if (photo.uploaded) await removeImage(photo.path);
    return { error: error.message };
  }

  refresh();
  return { ok: true };
}

export async function updateItem(id: string, _: null, f: FormData): Promise<ActionState> {
  if (!(await requireAdmin())) return { error: "Not authorized." };
  const supabase = await createSupabaseServerClient();
  const it = await readItem(supabase, f);
  if ("error" in it) return it;

  const { data: existing } = await supabase.from("shop_items").select("category_id, image_path").eq("id", id).maybeSingle();
  if (!existing) return { error: "That item was deleted." };

  const photo = await photoFrom(f, existing.image_path);
  if ("error" in photo) return photo;

  // Moved to another category: it goes to the end of that one.
  const moved = existing.category_id !== it.category_id;
  const { error } = await supabase
    .from("shop_items")
    .update({
      ...it,
      image_path: photo.path,
      ...(moved ? { sort_order: await nextItemOrder(supabase, it.category_id) } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) {
    if (photo.uploaded) await removeImage(photo.path);
    return { error: error.message };
  }
  if (existing.image_path !== photo.path) await removeImage(existing.image_path);

  refresh();
  return null;
}

export async function deleteItem(id: string): Promise<Result> {
  if (!(await requireAdmin())) return { error: "Not authorized." };
  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase.from("shop_items").select("image_path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("shop_items").delete().eq("id", id);
  if (error) return { error: error.message };
  await removeImage(existing?.image_path);
  refresh();
  return {};
}

/** Moves within its own category, which is how the list is grouped. */
export async function moveItem(id: string, direction: "up" | "down"): Promise<Result> {
  if (!(await requireAdmin())) return { error: "Not authorized." };
  const supabase = await createSupabaseServerClient();
  const { data: item } = await supabase.from("shop_items").select("category_id").eq("id", id).maybeSingle();
  if (!item) return { error: "That item was deleted." };

  const query = supabase.from("shop_items").select("id, sort_order").order("sort_order").order("name");
  const { data: rows, error } = await (item.category_id ? query.eq("category_id", item.category_id) : query.is("category_id", null));
  if (error) return { error: error.message };
  const result = await reorder(rows ?? [], id, direction, (rowId, sort_order) =>
    supabase.from("shop_items").update({ sort_order }).eq("id", rowId),
  );
  refresh();
  return result;
}
