import Link from "next/link";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import CategoryManager from "./CategoryManager";
import NewCategoryForm from "./NewCategoryForm";
import NewContactForm from "./NewContactForm";
import ContactsList from "./ContactsList";
import ContactsSearchBox from "./ContactsSearchBox";
import { fetchContactsPage } from "./data";
import AddModalButton from "@/components/portal/AddModalButton";
import styles from "@/styles/admin-shared.module.css";

function hrefFor(params: { category?: string; q?: string }) {
  const search = new URLSearchParams();
  if (params.category) search.set("category", params.category);
  if (params.q) search.set("q", params.q);
  const qs = search.toString();
  return qs ? `/portal/admin/contacts?${qs}` : "/portal/admin/contacts";
}

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const { category: categoryFilter, q: rawQuery } = await searchParams;
  const q = (rawQuery ?? "").trim();

  const supabase = await createSupabaseServerClient();

  const [{ data: categories }, pageResult] = await Promise.all([
    supabase.from("categories").select("id, name").order("name", { ascending: true }),
    fetchContactsPage(supabase, { category: categoryFilter, q, page: 1 }),
  ]);
  const categoryOptions = categories ?? [];

  const loadError = "error" in pageResult ? pageResult.error : null;
  const rows = "error" in pageResult ? [] : pageResult.rows;
  const totalCount = "error" in pageResult ? 0 : pageResult.totalCount;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>Admin</span>
          <div className={styles.titleRow}>
            <h1 className={styles.title}>Contacts</h1>
            <AddModalButton label="Add Contact" modalTitle="Add Contact">
              <NewContactForm />
            </AddModalButton>
          </div>
          <p className={styles.description}>
            Every Client and Event Staff member automatically appears here. Add anyone else — and
            tag categories or event attendance — manually.
          </p>
        </div>
      </div>

      {loadError && <p className={styles.error}>Could not load contacts: {loadError}</p>}

      <div className={styles.card}>
        <div className={styles.cardHeaderRow}>
          <h2 className={styles.cardTitle} style={{ marginBottom: 0 }}>
            Categories
          </h2>
          <AddModalButton label="Add Category" modalTitle="Add Category">
            <NewCategoryForm />
          </AddModalButton>
        </div>
        <p className={styles.description}>Labels you can put on any contact.</p>
        <CategoryManager categories={categoryOptions} />
      </div>

      <div className={styles.card}>
        <div className={styles.header} style={{ marginBottom: 0 }}>
          <h2 className={styles.cardTitle}>All Contacts ({totalCount})</h2>
          <div className={styles.metaRow}>
            <Link
              href={hrefFor({ q })}
              className={!categoryFilter ? styles.badge : styles.badgeMuted}
            >
              All
            </Link>
            {categoryOptions.map((category) => (
              <Link
                key={category.id}
                href={hrefFor({ category: category.id, q })}
                className={categoryFilter === category.id ? styles.badge : styles.badgeMuted}
              >
                {category.name}
              </Link>
            ))}
          </div>
        </div>
        <p className={styles.description}>Everyone in the system. Filter by category.</p>

        <ContactsSearchBox initialQuery={q} />

        <ContactsList
          key={`${categoryFilter ?? "all"}:${q}`}
          initialContacts={rows}
          totalCount={totalCount}
          allCategories={categoryOptions}
          category={categoryFilter}
          q={q}
        />
      </div>
    </div>
  );
}
