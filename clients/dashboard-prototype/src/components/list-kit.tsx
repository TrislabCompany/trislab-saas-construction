import { Children, useId, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Search } from "lucide-react";
import { Button, cn, Input } from "@trislabcompany/framework-ui";
import { useCanOpen } from "@/hooks/use-can-open";
import { Pager } from "@/components/pager";
import { NativeSelect } from "@/components/controls";
import { Sign, type SignKind } from "@/components/sign";
import { usePaged } from "@/lib/use-paged";

// The list of every Construction screen: projects, the price list, the diary, clients, employees and invoices are made
// of these parts, so they look and behave alike. The sizes come from the tokens (styles/theme.css), so the person's
// density and text size change every list with no code in a page. A page decides what a row says, never how it looks.

type Option = { id: string; label: string };

/**
 * One choice of a few: the filter of a list, the span of a chart. On a phone more than three choices are a select, which
 * opens the phone's own large picker instead of a row that has to be pushed sideways.
 */
export function ChoiceBar({ value, onChange, label, options }: { value: string; onChange: (value: string) => void; label: string; options: Option[] }) {
  const id = useId();
  const asSelect = options.length > 3;
  return (
    <>
      {asSelect && (
        <div className="sm:hidden">
          <label htmlFor={id} className="sr-only">
            {label}
          </label>
          <NativeSelect id={id} value={value} onChange={(event) => onChange(event.target.value)}>
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
        </div>
      )}
      <div role="group" aria-label={label} className={cn("flex-wrap gap-x-1 gap-y-1", asSelect ? "hidden sm:flex" : "flex")}>
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={value === option.id}
            onClick={() => onChange(option.id)}
            className={cn(
              "min-h-[var(--control-h)] rounded-[var(--radius)] px-4 text-base font-semibold",
              value === option.id ? "bg-foreground text-background" : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </>
  );
}

/** The search box and the filter above a list, with room for the page's own controls (sort, import, export). */
export function ListToolbar({
  search,
  filter,
  children,
}: {
  search: { value: string; onChange: (value: string) => void; label: string; placeholder: string };
  filter?: { value: string; onChange: (value: string) => void; label: string; options: Option[] };
  children?: ReactNode;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[min(15rem,100%)] max-w-xl flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            enterKeyHint="search"
            value={search.value}
            onChange={(event) => search.onChange(event.target.value)}
            aria-label={search.label}
            placeholder={search.placeholder}
            className="pl-11"
          />
        </div>
        {children}
      </div>
      {filter && <ChoiceBar {...filter} />}
    </div>
  );
}

/**
 * The list itself: rows between hairlines, a page of them at a time (the person's rows per page, src/lib/page-size.ts)
 * with the pager under it. `all` shows every row: only for a list that has its own paging (the event log).
 */
export function DataList({ children, all }: { children: ReactNode; all?: boolean }) {
  const rows = Children.toArray(children);
  const { rows: page, pager } = usePaged(rows);
  return (
    <div>
      <ul className="zebra divide-y divide-border border-y border-border">{all ? rows : page}</ul>
      {!all && <Pager {...pager} />}
    </div>
  );
}

/**
 * One row. `to` makes the whole row a link (and shows the chevron); without it the row is plain and its `actions`
 * (icon buttons) sit at the end. `body` is the free part under the title for a row with more to say (a diary entry);
 * `aside` is the figure (a total, a price): at the end of the row, under the text on a narrow phone. `sign` is the safety
 * sign before the title, and `marked` is short for the yellow triangle; the row's words always say why.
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
  sign,
}: {
  to?: string;
  title: ReactNode;
  badge?: ReactNode;
  meta?: ReactNode;
  aside?: ReactNode;
  actions?: ReactNode;
  body?: ReactNode;
  marked?: boolean;
  sign?: SignKind;
}) {
  // A row that leads to a page the person may not open is a plain row: no link, no chevron.
  const canOpen = useCanOpen();
  const linked = to !== undefined && canOpen(to);
  const shown = sign ?? (marked ? "watch" : undefined);
  const content = (
    <div className="flex min-w-0 flex-1 flex-col gap-x-6 gap-y-1.5 [overflow-wrap:anywhere] sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="flex min-w-0 items-start gap-2 text-[length:var(--type-row)] font-bold leading-snug [overflow-wrap:anywhere]">
            {shown && <Sign kind={shown} className="mt-0.5" />}
            <span className="min-w-0">{title}</span>
          </span>
          {badge}
        </div>
        {meta && <p className="text-sm text-muted-foreground">{meta}</p>}
        {body}
      </div>
      {aside && <div className="shrink-0 text-base font-semibold tabular-nums sm:text-right">{aside}</div>}
    </div>
  );
  // No side padding: a row's text starts on the same line as the page's heading (the hover wash reaches out, components.css).
  const rowClass = "flex items-center gap-3 py-[var(--list-row-py)]";

  return (
    <li>
      {linked ? (
        <Link to={to} className={cn(rowClass, "group focus-visible:-outline-offset-2")}>
          {content}
          <ChevronRight className="size-5 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
        </Link>
      ) : (
        <div className={rowClass}>
          {content}
          {actions && <div className="flex max-w-[50%] shrink-0 flex-wrap justify-end [&>button]:shrink [&>button]:whitespace-normal">{actions}</div>}
        </div>
      )}
    </li>
  );
}

/** The empty list and the list with nothing left after a search: what happened, and the one thing to do. */
export function EmptyState({ title, hint, action }: { title: string; hint: string; action?: ReactNode }) {
  return (
    <div className="border-y border-border py-10">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      <p className="mt-1 max-w-prose text-base text-muted-foreground">{hint}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** An icon button at the end of a row (edit, delete): the same size on every list. */
export function RowAction({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <Button variant="ghost" size="icon" aria-label={label} title={label} onClick={onClick}>
      {children}
    </Button>
  );
}
