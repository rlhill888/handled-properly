---
status: accepted
---

# The Shop's catalog lives in tables; its page layout lives in Puck, and the blocks read the catalog when the page renders

The admin wants a Shop: a "Shop" item in the site navbar, categories and items they manage in the admin, and a `/shop` page they can lay out in the page editor like `/about` ([`0036`](./0036-site-pages-built-with-puck.md)), with one block that shows the categories and one that shows items.

**Shop Categories** and **Shop Items** are rows in `shop_categories` and `shop_items`, managed at Website › Shop (`/portal/admin/website/shop`), not content inside a page document. `/shop` is a second `system` Site Page (it always exists, and can't be deleted or renamed, because the navbar links to it). Its two blocks, "Shop categories" and "Shop items", store only *how* to show things: style (photo tiles, buttons or list; grid, list, carousel or spotlight), columns, which categories or items, sort order, button text. When a page is rendered, `src/lib/shop/metadata.ts` loads the catalog and hands it to Puck as `metadata`. The blocks read it from `puck.metadata`, and the editor's pickers fill their options from it through `resolveFields`.

- **An edit in the admin shows on the site straight away.** Price, photo, sold out or hidden all take effect without republishing the page, because the page document never holds a copy of the catalog. A deleted item or category just drops out of every block that showed it.
- **Any Site Page can use the shop blocks, not only `/shop`.** Public pages load the catalog only if their document contains a shop block. The editor always loads it, since the admin can add one at any time. Blog Posts don't get the Shop group, because the post routes don't load the catalog.
- **Hidden items never reach a public page.** The public read returns visible items only. The editor gets everything, with hidden items labelled in the pickers, and the blocks still leave them out of the preview.
- **Category filtering is plain links.** "Shop categories" links to `?category=<slug>#shop-items`. A "Shop items" block set to follow the visitor's choice narrows to that category on the server, so filtering works without JavaScript and each category has its own URL. A category's slug follows its name.
- **Prices are whole cents** (`price_cents int`), so totals add up exactly.
- **The cart is the visitor's browser only** (`src/lib/shop/cart.ts`, localStorage). The navbar's cart icon appears once something is in it. Lines keep a copy of name, price and photo for display only.
- **Checkout is not built.** The cart's Checkout button says online checkout isn't open yet and points to `/contact`. Taking payment needs a decision on a payment provider (for example Stripe Checkout), and then orders, tax and shipping. That checkout must re-read every price, and whether each item is still for sale, on the server, never trusting the cart's copy.

**Considered and rejected:** keeping items as an array inside the `/shop` document (every price change would need a re-publish, and the items couldn't appear on other pages without copying); reusing Linktree's Featured Items (those are links out to promote things, with no price, category, sold-out state or cart; whether the two should share data is left open).
