import { Children, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Search } from "lucide-react";
import { Button, cn, Input } from "@trislabcompany/framework-ui";
import { useCanOpen } from "@/hooks/use-can-open";
import { Pager } from "@/components/pager";
import { usePaged } from "@/lib/use-paged";

// The list of every Construction screen: projects, the price list, the diary and the lists to come (clients, quotes,
// employees, invoices) are made of these parts, so they look and behave alike. Three things follow the person's
// choices in Settings, Appearance, with no code in a page: density (`--list-row-py`, `--control-h`, set on the root
// by the theme and tightened by `.density-compact`), the light or dark scheme, and the language (the labels are the
// caller's). A page decides what a row says, never how a row looks.

/** The search box and the filter chips above a list, with room for the page's own controls (sort, import, export). */
export function ListToolbar({
  search,
  filter,
  children,
}: {
  search: { value: string; onChange: (value: string) => void; label: string; placeholder: string };
  filter?: { value: string; onChange: (value: string) => void; label: string; options: { id: string; label: string }[] };
  children?: ReactNode;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-64 max-w-xl flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            value={search.value}
            onChange={(event) => search.onChange(event.target.value)}
            aria-label={search.label}
            placeholder={search.placeholder}
            className="h-[calc(var(--control-h)+0.25rem)] pl-10 text-base"
          />
        </div>
        {children}
      </div>
      {filter && (
        <div role="group" aria-label={filter.label} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
          {filter.options.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={filter.value === option.id}
              onClick={() => filter.onChange(option.id)}
              className={cn(
                "min-h-[var(--control-h)] shrink-0 rounded-md border px-4 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                filter.value === option.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border-strong bg-card text-foreground hover:bg-accent",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * The list itself: rows between hairlines, a page of them at a time (the person's rows per page, ten at a desk and three on
 * a phone until they choose; src/lib/page-size.ts) with the pager under it. `all` shows every row: a list that is a
 * short part of a bigger page, or one that is its own paging (the event log).
 */
export function DataList({ children, all }: { children: ReactNode; all?: boolean }) {
  const rows = Children.toArray(children);
  const { rows: page, pager } = usePaged(rows);
  return (
    <>
      <ul className="zebra divide-y divide-border border-y border-border">{all ? rows : page}</ul>
      {!all && <Pager {...pager} />}
    </>
  );
}

/**
 * One row. `to` makes the whole row a link (and shows the chevron); without it the row is plain and its `actions`
 * (icon buttons) sit at the end. `body` is the free part under the title for a row with more to say (a diary entry);
 * `aside` is the figure at the end (a total, a price). `marked` is the yellow highlighter: a row to look at.
 */
export function DataRow({
  to,
  title,
  badge,
  meta,
  aside,
  actions,
  body,
  marked,
}: {
  to?: string;
  title: ReactNode;
  badge?: ReactNode;
  meta?: ReactNode;
  aside?: ReactNode;
  actions?: ReactNode;
  body?: ReactNode;
  marked?: boolean;
}) {
  // A row that leads to a page the person may not open is a plain row: no link, no chevron.
  const canOpen = useCanOpen();
  const linked = to !== undefined && canOpen(to);
  const content = (
    <>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-display text-xl font-semibold leading-tight">{title}</span>
          {badge}
        </div>
        {meta && <p className="text-base text-muted-foreground">{meta}</p>}
        {body}
      </div>
      {aside && <div className="shrink-0 text-right tabular-nums">{aside}</div>}
    </>
  );
  const rowClass = cn("flex items-center gap-4 px-1 py-[var(--list-row-py)] lg:px-3", marked && "mark-stroke");

  return (
    <li>
      {linked ? (
        <Link to={to} className={cn(rowClass, "group hover:bg-surface-4/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring")}>
          {content}
          <ChevronRight className="size-5 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
        </Link>
      ) : (
        <div className={rowClass}>
          {content}
          {actions && <div className="flex shrink-0">{actions}</div>}
        </div>
      )}
    </li>
  );
}

/** The empty list and the list with nothing left after a search: what happened, and the one thing to do. */
export function EmptyState({ title, hint, action }: { title: string; hint: string; action?: ReactNode }) {
  return (
    <div className="rounded-md border border-dashed border-border-strong px-6 py-12 text-center">
      <h2 className="font-display text-2xl font-semibold">{title}</h2>
      <p className="mt-1 text-muted-foreground">{hint}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** An icon button at the end of a row (edit, delete): the same size on every list. */
export function RowAction({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <Button variant="ghost" size="icon" className="size-[var(--control-h)]" aria-label={label} onClick={onClick}>
      {children}
    </Button>
  );
}
