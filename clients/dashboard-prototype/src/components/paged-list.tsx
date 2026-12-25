import { Fragment, type ReactNode } from "react";
import { Pager } from "@/components/pager";
import { usePaged } from "@/lib/use-paged";

/**
 * A short list inside a page (the orders of a site, the files of a project) cut into pages of the person's size, with the
 * pager under it. `render` returns the `li` of one item. Lists of a page of their own use `DataList`, which pages itself.
 */
export function PagedList<T extends { id: string }>({ items, render, className = "space-y-1" }: { items: readonly T[]; render: (item: T) => ReactNode; className?: string }) {
  const { rows, pager } = usePaged(items);
  return (
    <>
      <ul className={className}>
        {rows.map((x) => (
          <Fragment key={x.id}>{render(x)}</Fragment>
        ))}
      </ul>
      <Pager {...pager} />
    </>
  );
}
