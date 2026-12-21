"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import styles from "@/styles/admin-shared.module.css";

// Search now runs server-side (contacts can number in the tens of
// thousands after a bulk import, so filtering client-side over an
// already-fetched full list no longer holds up) -- typing here debounces
// into a `q` URL param that the server component re-queries on, the same
// way the category filter already works via plain links.
export default function ContactsSearchBox({ initialQuery }: { initialQuery: string }) {
  const [value, setValue] = useState(initialQuery);
  // Keeps the input in sync when initialQuery changes for a reason other
  // than this component's own debounce (e.g. a category link resets `q`,
  // or the back button lands on a different URL) -- adjusted during render
  // rather than in an effect, per https://react.dev/learn/you-might-not-need-an-effect.
  const [syncedQuery, setSyncedQuery] = useState(initialQuery);
  if (initialQuery !== syncedQuery) {
    setSyncedQuery(initialQuery);
    setValue(initialQuery);
  }

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const handleChange = (text: string) => {
    setValue(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (text.trim()) {
        params.set("q", text.trim());
      } else {
        params.delete("q");
      }
      const queryString = params.toString();
      router.push(queryString ? `${pathname}?${queryString}` : pathname);
    }, 300);
  };

  return (
    <div className={styles.searchField}>
      <input
        type="search"
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="Search contacts by name or email…"
        className={styles.searchInput}
        aria-label="Search contacts"
      />
    </div>
  );
}
