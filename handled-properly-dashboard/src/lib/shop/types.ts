// Shapes shared by the shop's Puck blocks (server), the page editor
// (client), the admin Shop screen (client) and the cart. Plain data only,
// so every side can import it. See
// docs/adr/0037-shop-catalog-in-tables-layout-in-puck.md.

export type ShopCategory = {
  id: string;
  name: string;
  /** URL form of the name, used in ?category=… links. */
  slug: string;
  description: string;
  /** A site-images storage path, or a bundled /public file. */
  image: string | null;
};

export type ShopItem = {
  id: string;
  name: string;
  /** Whole cents. */
  priceCents: number;
  categoryId: string | null;
  /** One line, shown on the item's card. */
  description: string;
  /** The longer explanation in the item's modal. Blank line = new paragraph. */
  details: string;
  image: string | null;
  /** "Show in shop". Hidden items stay in the admin but never render. */
  visible: boolean;
  soldOut: boolean;
};

export type ShopData = { categories: ShopCategory[]; items: ShopItem[] };

/** What a page hands Puck as `metadata`, read by the shop blocks
 *  (puck.metadata) and by their resolveFields (the category and item
 *  pickers). See src/lib/shop/metadata.ts. */
export type ShopMeta = {
  shop?: ShopData;
  /** The category slug from ?category=, when a visitor picked one. */
  shopCategory?: string | null;
  /** The page the category links point at (the page the blocks are on). */
  shopPath?: string;
};

export const SHOP_BLOCK_TYPES = ["ShopCategories", "ShopItems"] as const;

/** $29, $12.50 */
export function formatPrice(cents: number) {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100);
}

/** 2900 → "29", 1250 → "12.50", for the admin's price input. */
export function centsToInput(cents: number) {
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}

export function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 70)
      .replace(/-+$/g, "") || "category"
  );
}
