import Link from "next/link";
import ArrowIcon from "@/components/icons/ArrowIcon";
import { getShopForAdmin } from "@/lib/data/shop";
import shared from "@/styles/admin-shared.module.css";
import site from "../website.module.css";
import pages from "../pages/pages.module.css";
import { CategoryList, ItemList } from "./ShopLists";
import styles from "./shop.module.css";

// Website › Shop: the Shop Categories and Shop Items that the shop blocks
// show (on /shop, and on any page with a shop block). Two plain lists, each
// with a labelled "New …" button; editing opens a form that saves as you
// type, like the rest of the portal. The page's layout itself is edited in
// the page editor. See docs/adr/0037-shop-catalog-in-tables-layout-in-puck.md.
export const dynamic = "force-dynamic";

export default async function ShopAdminPage() {
  const { categories, items } = await getShopForAdmin();

  return (
    <div className={`${shared.page} ${site.page}`}>
      <div className={site.header}>
        <div>
          <Link href="/portal/admin/website" className={pages.back}>
            <span aria-hidden="true">←</span> Website
          </Link>
          <h1 className={shared.title}>Shop</h1>
          <p className={site.lede}>Add and arrange what you sell. Changes show on the Shop page straight away, with no need to publish.</p>
        </div>
        <div className={styles.headerButtons}>
          <a href="/shop" target="_blank" rel="noreferrer" className={`${shared.secondaryButton} ${site.buttonWithIcon}`}>
            View shop <ArrowIcon direction="up-right" size={12} />
          </a>
          <Link href="/portal/page-editor/shop" className={shared.primaryButton}>
            Edit page layout
          </Link>
        </div>
      </div>

      <section className={shared.card} aria-labelledby="categories-heading">
        <CategoryList categories={categories} items={items} />
      </section>

      <section className={shared.card} aria-labelledby="items-heading">
        <ItemList categories={categories} items={items} />
      </section>
    </div>
  );
}
