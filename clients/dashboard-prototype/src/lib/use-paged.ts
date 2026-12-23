import { useState } from "react";
import { usePageSize } from "@/lib/page-size";

/** Cuts `items` into the pages of the person's size. The page goes back to the first when the list changes under it (a search, a filter: `resetKey`). */
export function usePaged<T>(items: readonly T[], resetKey: string | number = items.length) {
  const size = usePageSize();
  const token = `${resetKey}|${size}`;
  const [at, setAt] = useState({ token, page: 0 });
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = at.token === token ? Math.min(at.page, pages - 1) : 0;
  const from = page * size;
  return {
    rows: items.slice(from, from + size),
    pager: { page, pages, total: items.length, from: items.length === 0 ? 0 : from + 1, to: Math.min(items.length, from + size), onPage: (next: number) => setAt({ token, page: next }) },
    size,
  };
}

export type PagerState = ReturnType<typeof usePaged>["pager"];
