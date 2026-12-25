import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@trislabcompany/framework-ui";
import { Pager } from "@/components/pager";
import { useIsPhone } from "@/lib/page-size";
import { usePaged } from "@/lib/use-paged";

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** A figure: right-aligned, and its digits line up. */
  numeric?: boolean;
  /** The figure the table is read for: bold, and beside the name on a phone. */
  strong?: boolean;
  /** Lets the person sort by this column, by the value it returns. */
  sortBy?: (row: T) => string | number;
};

/**
 * The table of every Construction screen. The first column names the row. From `sm` up it is a table whose headers sort;
 * on a phone it is the same list as everywhere else, each row with its name, its main figure and the other columns as
 * "name: value", because a table pushed sideways with a glove hides what the figures mean. Both have the same pager.
 */
export function DataTable<T>({ caption, columns, rows, rowKey, resetKey, footer }: { caption: string; columns: Column<T>[]; rows: readonly T[]; rowKey: (row: T) => string; resetKey?: string; footer?: ReactNode }) {
  const { t, i18n } = useTranslation("common");
  const phone = useIsPhone();
  const [sort, setSort] = useState<{ key: string; down: boolean } | null>(null);

  const sorted = useMemo(() => {
    const by = sort && columns.find((c) => c.key === sort.key)?.sortBy;
    if (!by) return rows;
    const collator = new Intl.Collator(i18n.language, { numeric: true });
    const compare = (a: T, b: T) => {
      const [x, y] = [by(a), by(b)];
      return typeof x === "number" && typeof y === "number" ? x - y : collator.compare(String(x), String(y));
    };
    return [...rows].sort((a, b) => (sort.down ? compare(b, a) : compare(a, b)));
  }, [rows, columns, sort, i18n.language]);

  const { rows: page, pager } = usePaged(sorted, `${resetKey ?? rows.length}|${sort?.key ?? ""}${sort?.down ?? ""}`);
  const [name, ...others] = columns;
  if (!name) return null;

  if (phone) {
    const strong = others.find((c) => c.strong);
    const rest = others.filter((c) => c !== strong);
    return (
      <div>
        <ul aria-label={caption} className="divide-y divide-border border-y border-border">
          {page.map((row) => (
            <li key={rowKey(row)} className="space-y-1.5 py-[var(--list-row-py)]">
              <div className="flex items-start justify-between gap-4 text-[length:var(--type-row)] font-bold leading-snug">
                <span className="min-w-0 [overflow-wrap:anywhere]">{name.cell(row)}</span>
                {strong && (
                  <span className="shrink-0 tabular-nums">
                    <span className="sr-only">{strong.header}: </span>
                    {strong.cell(row)}
                  </span>
                )}
              </div>
              <dl className="space-y-1 text-sm">
                {rest.map((c) => (
                  <div key={c.key} className="flex items-center justify-between gap-4">
                    <dt className="text-muted-foreground">{c.header}</dt>
                    <dd className="tabular-nums">{c.cell(row)}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
        {footer}
        <Pager {...pager} />
      </div>
    );
  }

  return (
    <div>
      {/* A scrolling region must be reachable by keyboard (axe: scrollable-region-focusable). */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="overflow-x-auto" role="region" aria-label={caption} tabIndex={0}>
        <table className="w-full text-left text-base">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-border-strong">
              {columns.map((c) => {
                const active = sort?.key === c.key;
                const Arrow = !active ? ChevronsUpDown : sort.down ? ArrowDown : ArrowUp;
                return (
                  <th key={c.key} scope="col" aria-sort={active ? (sort.down ? "descending" : "ascending") : undefined} className={cn("px-2 first:pl-0 last:pr-0", c.numeric && "text-right")}>
                    {c.sortBy ? (
                      <button
                        type="button"
                        onClick={() => setSort({ key: c.key, down: active ? !sort.down : false })}
                        title={t("table.sort", { column: c.header })}
                        className={cn("inline-flex min-h-[var(--control-h)] items-center gap-1.5 font-semibold hover:text-foreground", active && "text-foreground")}
                      >
                        {c.header}
                        <Arrow className="size-4 shrink-0" aria-hidden="true" />
                      </button>
                    ) : (
                      <span className="inline-flex min-h-[var(--control-h)] items-center">{c.header}</span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="zebra divide-y divide-border border-b border-border">
            {page.map((row) => (
              <tr key={rowKey(row)}>
                <th scope="row" className="py-[var(--list-row-py)] pr-2 text-left font-bold">
                  {name.cell(row)}
                </th>
                {others.map((c) => (
                  <td key={c.key} className={cn("px-2 py-[var(--list-row-py)] last:pr-0", c.numeric && "text-right tabular-nums", c.strong && "font-bold")}>
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {footer}
      <Pager {...pager} />
    </div>
  );
}
