import "server-only";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import type { ShopCategory, ShopData, ShopItem } from "@/lib/shop/types";

// Reads for the Shop (shop_categories, shop_items). See
// docs/adr/0037-shop-catalog-in-tables-layout-in-puck.md.
//
// Public reads go through the service-role client like every other site_*
// read (site-content.ts): anon has no grants. They return visible items
// only, so a hidden item never reaches a public page's HTML. Admin reads go
// through the signed-in session, so RLS (admin_all, is_admin()) applies on
// top of the admin layout's role check, and include hidden items.

const CATEGORY_COLUMNS = "id, name, slug, description, image_path, sort_order";
const ITEM_COLUMNS = "id, category_id, name, price_cents, description, details, image_path, is_visible, is_sold_out, sort_order";

type CategoryRow = { id: string; name: string; slug: string; description: string; image_path: string | null; sort_order: number };
type ItemRow = {
  id: string;
  category_id: string | null;
  name: string;
  price_cents: number;
  description: string;
  details: string;
  image_path: string | null;
  is_visible: boolean;
  is_sold_out: boolean;
  sort_order: number;
};

/** Categories in their admin order; items grouped by that order (items with
 *  no category last), then in their own order within it. That's the order
 *  "All items" shows them in, and the order of the admin's list. */
function assemble(categoryRows: CategoryRow[], itemRows: ItemRow[]): ShopData {
  const categories: ShopCategory[] = categoryRows.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    image: c.image_path,
  }));
  const rank = new Map(categories.map((c, i) => [c.id, i]));
  const rankOf = (row: ItemRow) => (row.category_id !== null ? (rank.get(row.category_id) ?? categories.length) : categories.length);
  const items: ShopItem[] = [...itemRows]
    .sort((a, b) => rankOf(a) - rankOf(b) || a.sort_order - b.sort_order || a.name.localeCompare(b.name))
    .map((i) => ({
      id: i.id,
      name: i.name,
      priceCents: i.price_cents,
      categoryId: i.category_id,
      description: i.description,
      details: i.details,
      image: i.image_path,
      visible: i.is_visible,
      soldOut: i.is_sold_out,
    }));
  return { categories, items };
}

/** Public: the catalog as visitors see it (visible items only). */
export const getPublicShop = cache(async (): Promise<ShopData> => {
  const supabase = createAdminClient();
  const [cats, items] = await Promise.all([
    supabase.from("shop_categories").select(CATEGORY_COLUMNS).order("sort_order").order("name"),
    supabase.from("shop_items").select(ITEM_COLUMNS).eq("is_visible", true),
  ]);
  return assemble(cats.data ?? [], items.data ?? []);
});

/** Admin: everything, hidden items included. */
export async function getShopForAdmin(): Promise<ShopData> {
  const supabase = await createSupabaseServerClient();
  const [cats, items] = await Promise.all([
    supabase.from("shop_categories").select(CATEGORY_COLUMNS).order("sort_order").order("name"),
    supabase.from("shop_items").select(ITEM_COLUMNS),
  ]);
  return assemble(cats.data ?? [], items.data ?? []);
}
