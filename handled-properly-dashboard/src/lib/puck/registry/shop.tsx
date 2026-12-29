import type { Config, Fields } from "@puckeditor/core";
import { ShopCategories, ShopItems, type ShopCategoriesFields, type ShopItemsFields } from "../blocks/shop";
import type { ShopMeta } from "@/lib/shop/types";
import { commonDefaults, commonFields, number, onOff, radio, resolveCommon, select, text, type D } from "./common";

// Puck config for the two shop blocks, in their own "Shop" group of the
// component list (config.tsx).
//
// The category and item pickers are selects whose options come from
// Website › Shop. resolveFields fills them from the editor's `metadata`
// (src/lib/shop/metadata.ts), so the panel always lists the current
// categories and items.

export type ShopComponents = {
  ShopCategories: D<ShopCategoriesFields>;
  ShopItems: D<ShopItemsFields>;
};

const COLS = [
  [2, "2"],
  [3, "3"],
  [4, "4"],
] as const;

const shopOf = (metadata: unknown) => ((metadata ?? {}) as ShopMeta).shop ?? { categories: [], items: [] };

export const SHOP_CATEGORIES: D<ShopCategoriesFields> = {
  style: "tiles",
  which: "all",
  picks: [],
  columns: 4,
  count: "on",
  allOption: "on",
  empty: "hide",
  action: "filter",
  ...commonDefaults,
};

export const SHOP_ITEMS: D<ShopItemsFields> = {
  source: "follow",
  category: "",
  picks: [],
  sort: "admin",
  limit: 0,
  style: "grid",
  columns: 3,
  title: "on",
  showPrice: "on",
  showCategory: "on",
  showDescription: "on",
  buttonLabel: "Add to cart",
  emptyText: "Nothing here yet. Check back soon.",
  ...commonDefaults,
};

export const shopConfigs: Config<ShopComponents>["components"] = {
  ShopCategories: {
    label: "Shop categories",
    fields: {
      style: radio("Style", [
        ["tiles", "Photo tiles"],
        ["buttons", "Buttons"],
        ["list", "List"],
      ]),
      action: radio("When a visitor clicks one", [
        ["filter", "Show only its items (in a “Shop items” block set to follow it)"],
        ["jump", "Scroll to its own “Shop items” block"],
      ]),
      which: radio("Which categories", [
        ["all", "All, in the order set in Website › Shop"],
        ["pick", "Choose"],
      ]),
      picks: {
        type: "array",
        label: "Categories to show",
        arrayFields: { category: select("Category", []) },
        defaultItemProps: { category: "" },
      },
      columns: radio("Tiles per row (desktop)", COLS),
      count: onOff("Number of items"),
      allOption: onOff("“All” first"),
      empty: radio("Categories with no items to show", [
        ["hide", "Hide"],
        ["show", "Show"],
      ]),
      ...commonFields,
    },
    defaultProps: SHOP_CATEGORIES,
    resolveFields: (data, params) => {
      const fields = resolveCommon(data, params) as Fields<D<ShopCategoriesFields>>;
      const { categories } = shopOf(params.metadata);
      const name = (id: string) => categories.find((c) => c.id === id)?.name;
      const p = data.props;
      const picks = fields.picks as Extract<Fields<D<ShopCategoriesFields>>["picks"], { type: "array" }>;
      return {
        ...fields,
        picks: {
          ...picks,
          visible: p.which === "pick",
          getItemSummary: (item: { category: string }, i?: number) => name(item.category) ?? `Category ${(i ?? 0) + 1}`,
          arrayFields: {
            category: select("Category", [["", "Choose…"], ...categories.map((c) => [c.id, c.name] as [string, string])]),
          },
        },
        columns: { ...fields.columns, visible: p.style === "tiles" },
        allOption: { ...fields.allOption, visible: p.style !== "tiles" && p.action === "filter" },
      } as typeof fields;
    },
    render: (p) => <ShopCategories {...p} />,
  },

  ShopItems: {
    label: "Shop items",
    fields: {
      source: radio("Which items", [
        ["follow", "Follow the category a visitor clicks (all until they pick one)"],
        ["all", "All items"],
        ["category", "One category"],
        ["pick", "Pick items"],
      ]),
      category: select("Category", []),
      picks: {
        type: "array",
        label: "Items to show",
        arrayFields: { item: select("Item", []) },
        defaultItemProps: { item: "" },
      },
      style: radio("Style", [
        ["grid", "Grid"],
        ["list", "List"],
        ["carousel", "Carousel"],
        ["spotlight", "Spotlight (large)"],
      ]),
      columns: radio("Per row (desktop)", COLS),
      sort: select("Order", [
        ["admin", "As in Website › Shop"],
        ["price-asc", "Price, low to high"],
        ["price-desc", "Price, high to low"],
        ["name", "Name, A to Z"],
      ]),
      limit: number("Most to show (0 = no limit)", 0, 48),
      title: onOff("Title above (the category name, or “All items”)"),
      showPrice: onOff("Price"),
      showCategory: onOff("Category name on each item"),
      showDescription: onOff("Description"),
      buttonLabel: text("“Add to cart” button text (leave empty for no button)"),
      emptyText: text("When there are no items, say"),
      ...commonFields,
    },
    defaultProps: SHOP_ITEMS,
    resolveFields: (data, params) => {
      const fields = resolveCommon(data, params) as Fields<D<ShopItemsFields>>;
      const { categories, items } = shopOf(params.metadata);
      const p = data.props;
      const catName = (id: string | null) => categories.find((c) => c.id === id)?.name;
      const itemLabel = (id: string) => {
        const it = items.find((x) => x.id === id);
        if (!it) return undefined;
        const tags = [catName(it.categoryId), !it.visible && "hidden", it.soldOut && "sold out"].filter(Boolean).join(", ");
        return tags ? `${it.name} (${tags})` : it.name;
      };
      const picks = fields.picks as Extract<Fields<D<ShopItemsFields>>["picks"], { type: "array" }>;
      return {
        ...fields,
        category: {
          ...select("Category", [["", "Choose…"], ...categories.map((c) => [c.id, c.name] as [string, string])]),
          visible: p.source === "category",
        },
        picks: {
          ...picks,
          visible: p.source === "pick",
          getItemSummary: (item: { item: string }, i?: number) => itemLabel(item.item) ?? `Item ${(i ?? 0) + 1}`,
          arrayFields: {
            item: select("Item", [["", "Choose…"], ...items.map((it) => [it.id, itemLabel(it.id) ?? it.name] as [string, string])]),
          },
        },
        sort: { ...fields.sort, visible: p.source !== "pick" },
        limit: { ...fields.limit, visible: p.source !== "pick" },
        columns: { ...fields.columns, visible: p.style === "grid" || p.style === "carousel" },
        title: { ...fields.title, visible: p.source !== "pick" },
      } as typeof fields;
    },
    render: (p) => <ShopItems {...p} />,
  },
};
