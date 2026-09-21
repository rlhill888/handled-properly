"use client";

import { useEffect, useRef, useState } from "react";
import ContactRow, { type ContactRowData } from "./ContactRow";
import { loadMoreContacts } from "./actions";
import styles from "@/styles/admin-shared.module.css";

// Infinite scroll: page.tsx fetches and renders the first page server-side;
// this watches a sentinel div at the bottom of the list and fetches
// subsequent pages as it scrolls into view. Filters (search, category) are
// stable for this component's lifetime -- page.tsx remounts it (via a
// `key` derived from those filters) whenever they change, so there's no
// need to react to prop changes mid-render.
export default function ContactsList({
  initialContacts,
  totalCount,
  allCategories,
  category,
  q,
}: {
  initialContacts: ContactRowData[];
  totalCount: number;
  allCategories: { id: string; name: string }[];
  category?: string;
  q?: string;
}) {
  const [rows, setRows] = useState(initialContacts);
  const [hasMore, setHasMore] = useState(initialContacts.length < totalCount);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const nextPageRef = useRef(2);
  const hasMoreRef = useRef(hasMore);
  const loadingRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    hasMoreRef.current = hasMore;
  }, [hasMore]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        if (!hasMoreRef.current || loadingRef.current) return;

        loadingRef.current = true;
        setIsLoading(true);
        setLoadError(null);

        loadMoreContacts({ category, q, page: nextPageRef.current })
          .then((result) => {
            if ("error" in result) {
              setLoadError(result.error);
              return;
            }
            setRows((prev) => [...prev, ...result.rows]);
            nextPageRef.current += 1;
            setHasMore(result.hasMore);
          })
          .catch(() => setLoadError("Failed to load more contacts."))
          .finally(() => {
            loadingRef.current = false;
            setIsLoading(false);
          });
      },
      { rootMargin: "600px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- category/q are fixed for this instance's lifetime (see remount-via-key note above)
  }, []);

  if (rows.length === 0) {
    return <p className={styles.emptyState}>No contacts match.</p>;
  }

  return (
    <div>
      <div className={styles.accordionList}>
        {rows.map((contact) => (
          <ContactRow key={contact.id} contact={contact} allCategories={allCategories} />
        ))}
      </div>

      <div ref={sentinelRef} aria-hidden="true" />

      {isLoading && (
        <div className={styles.infiniteScrollStatus}>
          <span className={styles.spinner} aria-hidden="true" />
          Loading more contacts…
        </div>
      )}

      {loadError && (
        <p className={styles.error} style={{ textAlign: "center" }}>
          {loadError}
        </p>
      )}
    </div>
  );
}
