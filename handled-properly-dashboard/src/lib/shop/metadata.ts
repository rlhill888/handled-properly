import "server-only";
import { getPublicShop, getShopForAdmin } from "@/lib/data/shop";
import { SHOP_BLOCK_TYPES, type ShopMeta } from "./types";

// The Puck `metadata` a page hands its shop blocks: the catalog, and the
// category a visitor picked. Public pages load the catalog only when their
// document has a shop block; the editor always does, because the admin can
// drop one in at any moment and its pickers need the list.

const SHOP_TYPES = new Set<string>(SHOP_BLOCK_TYPES);
const MAX_DEPTH = 40;

/** Whether a Puck document has a "Shop categories" or "Shop items" block
 *  anywhere, including inside containers (slots) and legacy zones. */
export function usesShopBlocks(doc: unknown, depth = 0): boolean {
  if (depth > MAX_DEPTH || !doc || typeof doc !== "object") return false;
  if (Array.isArray(doc)) return doc.some((v) => usesShopBlocks(v, depth + 1));
  const o = doc as Record<string, unknown>;
  if (typeof o.type === "string" && SHOP_TYPES.has(o.type)) return true;
  return Object.values(o).some((v) => usesShopBlocks(v, depth + 1));
}

/** ?category=planning-guides → "planning-guides"; anything else → null. */
function categoryParam(value: string | string[] | undefined) {
  const v = Array.isArray(value) ? value[0] : value;
  return v && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v) && v.length <= 80 ? v : null;
}

/** For a public Site Page at `path`. Undefined when it has no shop blocks. */
export async function publicShopMetadata(
  doc: unknown,
  path: string,
  category: string | string[] | undefined,
): Promise<ShopMeta | undefined> {
  if (!usesShopBlocks(doc)) return undefined;
  return { shop: await getPublicShop(), shopCategory: categoryParam(category), shopPath: path };
}

/** For the page editor: everything, hidden items included (they're labelled
 *  "hidden" in the pickers; the blocks still leave them out). */
export async function editorShopMetadata(path: string): Promise<ShopMeta> {
  return { shop: await getShopForAdmin(), shopCategory: null, shopPath: path };
}
