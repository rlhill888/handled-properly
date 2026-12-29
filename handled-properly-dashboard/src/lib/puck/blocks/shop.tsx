import type { CSSProperties } from "react";
import ArrowIcon from "@/components/icons/ArrowIcon";
import { imageSrc } from "@/lib/puck/sections/shared";
import { formatPrice, type ShopCategory, type ShopItem, type ShopMeta } from "@/lib/shop/types";
import { cx, editorSafe, frame, type Common, type WithPuck } from "./shared";
import { AddToCartButton, ItemDetails, SoldOut, type ModalItem } from "./ShopClient";
import styles from "./shop.module.css";

// The shop's two blocks, "Shop categories" and "Shop items". They store
// only how to show things (style, which categories/items, columns); the
// categories and items themselves come from Website › Shop, handed in as
// Puck `metadata` by the page (src/lib/shop/metadata.ts). So an item edited
// in the admin changes on the live page straight away, with no re-publish.
// See docs/adr/0037-shop-catalog-in-tables-layout-in-puck.md.
//
// Server-safe like every block: no hooks, no client code. Category links
// are plain <a href="?category=…">, so filtering works without JavaScript.

/** No photo: a plain bag outline on a soft panel, not a broken image. */
function NoPhoto() {
  return (
    <span className={styles.photoEmpty} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4.5 8.5h15l-1 11.5h-13z" />
        <path d="M9 8.5V6.5a3 3 0 0 1 6 0v2" />
      </svg>
    </span>
  );
}

const meta = (puck: WithPuck<object>["puck"]) => (puck.metadata ?? {}) as ShopMeta;

/** /shop?category=party-kits#shop-items, or /shop#shop-items for "All". */
function categoryHref(m: ShopMeta, slug: string | null) {
  const path = m.shopPath ?? "";
  const query = slug ? `?category=${encodeURIComponent(slug)}` : path ? "" : "?";
  return `${path}${query}#shop-items`;
}

const visibleItems = (m: ShopMeta) => (m.shop?.items ?? []).filter((i) => i.visible);
const countIn = (m: ShopMeta, id: string) => visibleItems(m).filter((i) => i.categoryId === id).length;
const plural = (n: number) => `${n} ${n === 1 ? "item" : "items"}`;

// ======================================================== Shop categories

export type ShopCategoriesFields = {
  style: "tiles" | "buttons" | "list";
  which: "all" | "pick";
  picks: { category: string }[];
  columns: 2 | 3 | 4;
  count: "on" | "off";
  allOption: "on" | "off";
  /** Categories with no items in the shop (none yet, or all hidden). */
  empty?: "hide" | "show";
  /** filter: open ?category= (a "Shop items" block set to follow it
   *  narrows down). jump: scroll to that category's own items block. */
  action: "filter" | "jump";
} & Common;

export function ShopCategories(props: WithPuck<ShopCategoriesFields>) {
  const { style, which, picks, columns, count, allOption, action, empty = "hide", puck } = props;
  const m = meta(puck);
  const all = m.shop?.categories ?? [];
  const chosen = (
    which === "pick"
      ? (picks ?? []).map((p) => all.find((c) => c.id === p.category)).filter((c): c is ShopCategory => Boolean(c))
      : all
  ).filter((c) => empty === "show" || countIn(m, c.id) > 0);
  const active = action === "filter" ? (m.shopCategory ?? null) : null;
  const onClick = editorSafe(puck.isEditing);
  const href = (slug: string | null) => (action === "jump" ? `#shop-${slug ?? "items"}` : categoryHref(m, slug));
  const withAll = allOption === "on" && style !== "tiles" && action === "filter";

  if (chosen.length === 0) {
    // Visitors see nothing rather than a gap; the editor says why.
    if (!puck.isEditing) return null;
    return (
      <div {...frame(props)}>
        <p className={styles.empty}>No categories to show. Add some in Website › Shop, or pick some on the right.</p>
      </div>
    );
  }

  if (style === "tiles") {
    return (
      <div {...frame(props)}>
        <ul className={styles.tiles} style={{ "--cols": columns } as CSSProperties}>
          {chosen.map((c) => {
            const src = imageSrc(c.image);
            const n = countIn(m, c.id);
            return (
              <li key={c.id}>
                <a href={href(c.slug)} onClick={onClick} className={cx(styles.tile, active === c.slug && styles.tileActive)} aria-current={active === c.slug ? "true" : undefined}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {src ? <img src={src} alt="" className={styles.tileImg} /> : <span className={styles.tileEmpty} />}
                  <span className={styles.tileShade} aria-hidden="true" />
                  <span className={styles.tileText}>
                    <span className={styles.tileName}>{c.name}</span>
                    {count === "on" && <span className={styles.tileCount}>{plural(n)}</span>}
                  </span>
                  <span className={styles.tileArrow} aria-hidden="true">
                    <ArrowIcon direction="up-right" />
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  if (style === "buttons") {
    return (
      <div {...frame(props)}>
        <ul className={styles.buttons}>
          {withAll && (
            <li>
              <a href={href(null)} onClick={onClick} className={cx(styles.chip, !active && styles.chipActive)} aria-current={!active ? "true" : undefined}>
                All
                {count === "on" && <span className={styles.chipCount}>{visibleItems(m).length}</span>}
              </a>
            </li>
          )}
          {chosen.map((c) => (
            <li key={c.id}>
              <a href={href(c.slug)} onClick={onClick} className={cx(styles.chip, active === c.slug && styles.chipActive)} aria-current={active === c.slug ? "true" : undefined}>
                {c.name}
                {count === "on" && <span className={styles.chipCount}>{countIn(m, c.id)}</span>}
              </a>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  // list
  return (
    <div {...frame(props)}>
      <ul className={styles.catList}>
        {withAll && (
          <li>
            <a href={href(null)} onClick={onClick} className={cx(styles.catRow, !active && styles.catRowActive)}>
              <span className={styles.catRowText}>
                <span className={styles.catRowName}>All items</span>
              </span>
              {count === "on" && <span className={styles.catRowCount}>{plural(visibleItems(m).length)}</span>}
              <ArrowIcon direction="right" />
            </a>
          </li>
        )}
        {chosen.map((c) => (
          <li key={c.id}>
            <a href={href(c.slug)} onClick={onClick} className={cx(styles.catRow, active === c.slug && styles.catRowActive)}>
              <span className={styles.catRowText}>
                <span className={styles.catRowName}>{c.name}</span>
                {c.description && <span className={styles.catRowDesc}>{c.description}</span>}
              </span>
              {count === "on" && <span className={styles.catRowCount}>{plural(countIn(m, c.id))}</span>}
              <ArrowIcon direction="right" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ============================================================= Shop items

export type ShopItemsFields = {
  source: "follow" | "all" | "category" | "pick";
  category: string;
  picks: { item: string }[];
  sort: "admin" | "price-asc" | "price-desc" | "name";
  limit: number;
  style: "grid" | "list" | "carousel" | "spotlight";
  columns: 2 | 3 | 4;
  title: "on" | "off";
  showPrice: "on" | "off";
  showCategory: "on" | "off";
  showDescription: "on" | "off";
  buttonLabel: string;
  emptyText: string;
} & Common;

function pickItems(p: ShopItemsFields, m: ShopMeta): { list: ShopItem[]; heading: ShopCategory | "all" | null; filtered: ShopCategory | null } {
  const cats = m.shop?.categories ?? [];
  const items = visibleItems(m);
  if (p.source === "pick") {
    const list = (p.picks ?? []).map((x) => items.find((i) => i.id === x.item)).filter((i): i is ShopItem => Boolean(i));
    return { list, heading: null, filtered: null };
  }
  let list = items;
  let heading: ShopCategory | "all" | null = "all";
  let filtered: ShopCategory | null = null;
  if (p.source === "category") {
    const c = cats.find((x) => x.id === p.category) ?? null;
    list = c ? items.filter((i) => i.categoryId === c.id) : [];
    heading = c;
  } else if (p.source === "follow") {
    const c = cats.find((x) => x.slug === m.shopCategory) ?? null;
    if (c) {
      list = items.filter((i) => i.categoryId === c.id);
      heading = c;
      filtered = c;
    }
  }
  const sorted = [...list];
  if (p.sort === "price-asc") sorted.sort((a, b) => a.priceCents - b.priceCents);
  if (p.sort === "price-desc") sorted.sort((a, b) => b.priceCents - a.priceCents);
  if (p.sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));
  return { list: p.limit > 0 ? sorted.slice(0, p.limit) : sorted, heading, filtered };
}

export function ShopItems(props: WithPuck<ShopItemsFields>) {
  const { style, columns, title, showPrice, showCategory, showDescription, buttonLabel, emptyText, source, puck } = props;
  const m = meta(puck);
  const { list, heading, filtered } = pickItems(props, m);
  const cats = m.shop?.categories ?? [];
  const catName = (id: string | null) => cats.find((c) => c.id === id)?.name ?? "";
  // Scroll target for category links: #shop-items for a block following
  // the filter, #shop-<slug> for a block showing one category.
  const anchor = source === "follow" ? "shop-items" : source === "category" && heading && heading !== "all" ? `shop-${heading.slug}` : undefined;

  const show = { price: showPrice === "on", category: showCategory === "on" && !(heading && heading !== "all"), description: showDescription === "on" };

  const head = title === "on" && heading && (
    <div className={styles.itemsHead}>
      <div>
        <h2 className={styles.itemsTitle}>{heading === "all" ? "All items" : heading.name}</h2>
        {heading !== "all" && heading.description && <p className={styles.itemsDesc}>{heading.description}</p>}
      </div>
      <div className={styles.itemsMeta}>
        <span>{plural(list.length)}</span>
        {filtered && (
          <a href={categoryHref(m, null)} onClick={editorSafe(puck.isEditing)} className={styles.clear}>
            Show all <span aria-hidden="true">×</span>
          </a>
        )}
      </div>
    </div>
  );

  const modalItem = (item: ShopItem): ModalItem => ({
    id: item.id,
    name: item.name,
    priceCents: item.priceCents,
    imageUrl: imageSrc(item.image),
    description: item.description,
    details: item.details,
    soldOut: item.soldOut,
    category: catName(item.categoryId),
  });

  // Add to cart (or Sold out). Sits above the card's click-to-open layer.
  const button = (item: ShopItem, size: "s" | "m" = "s") =>
    item.soldOut ? (
      <SoldOut />
    ) : buttonLabel ? (
      <AddToCartButton item={modalItem(item)} label={buttonLabel} size={size} look={size === "m" ? "solid" : "outline"} editing={puck.isEditing} />
    ) : null;

  // The name opens the item's details; its click area covers the card.
  const nameOf = (item: ShopItem, className: string) => (
    <ItemDetails item={modalItem(item)} headingClass={className} buttonLabel={buttonLabel} showPrice={show.price} editing={puck.isEditing} />
  );

  const photo = (item: ShopItem, className: string) => {
    const src = imageSrc(item.image);
    return (
      <div className={cx(styles.photo, className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src ? <img src={src} alt="" className={styles.photoImg} /> : <NoPhoto />}
        {item.soldOut && <span className={styles.badge}>Sold out</span>}
      </div>
    );
  };

  let body: React.ReactNode;
  if (list.length === 0) {
    body = (
      <p className={styles.empty}>
        {puck.isEditing && source === "pick" ? "Pick items on the right." : puck.isEditing && source === "category" && !heading ? "Choose a category on the right." : emptyText}
      </p>
    );
  } else if (style === "list") {
    body = (
      <ul className={styles.rows}>
        {list.map((item) => (
          <li key={item.id} className={cx(styles.row, styles.opens)}>
            {photo(item, styles.rowPhoto)}
            <div className={styles.rowText}>
              {show.category && <span className={styles.cat}>{catName(item.categoryId)}</span>}
              {nameOf(item, styles.name)}
              {show.description && item.description && <p className={styles.desc}>{item.description}</p>}
            </div>
            {show.price && <span className={styles.rowPrice}>{formatPrice(item.priceCents)}</span>}
            <div className={styles.rowButton}>{button(item)}</div>
          </li>
        ))}
      </ul>
    );
  } else if (style === "spotlight") {
    body = (
      <div className={styles.spots}>
        {list.map((item, i) => (
          <article key={item.id} className={cx(styles.spot, styles.opens, i % 2 === 1 && styles.spotFlip)}>
            {photo(item, styles.spotPhoto)}
            <div className={styles.spotText}>
              {show.category && <span className={styles.cat}>{catName(item.categoryId)}</span>}
              {nameOf(item, styles.spotName)}
              {show.description && item.description && <p className={styles.spotDesc}>{item.description}</p>}
              {show.price && <span className={styles.spotPrice}>{formatPrice(item.priceCents)}</span>}
              <div>{button(item, "m")}</div>
            </div>
          </article>
        ))}
      </div>
    );
  } else {
    // grid and carousel share the card
    body = (
      <ul className={style === "carousel" ? styles.carousel : styles.grid} style={{ "--cols": columns } as CSSProperties}>
        {list.map((item) => (
          <li key={item.id} className={cx(styles.card, styles.opens)}>
            {photo(item, styles.cardPhoto)}
            <div className={styles.cardBody}>
              {show.category && <span className={styles.cat}>{catName(item.categoryId)}</span>}
              {nameOf(item, styles.name)}
              {show.description && item.description && <p className={styles.desc}>{item.description}</p>}
              <div className={styles.cardFoot}>
                {show.price && <span className={styles.price}>{formatPrice(item.priceCents)}</span>}
                {button(item)}
              </div>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div {...frame(props)}>
      {anchor && <span id={anchor} className={styles.anchor} aria-hidden="true" />}
      {head}
      {body}
    </div>
  );
}
