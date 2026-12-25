import { Children, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { cn } from "@trislabcompany/framework-ui";
import { useCanOpen } from "@/hooks/use-can-open";
import { Pager } from "@/components/pager";
import { Sign, type SignKind } from "@/components/sign";
import { usePaged } from "@/lib/use-paged";

// The list of every Construction screen: projects, the price list, the diary, clients, employees and invoices are made
// of these parts, so they look and behave alike. The sizes come from the tokens (styles/theme.css), so the person's
// density and text size change every list with no code in a page. A page decides what a row says, never how it looks.
// The search, the filter, the empty list and the row's buttons are framework-ui-prototype's; the list and its row stay
// here, for Construction's zebra and safety signs.

export { ChoiceBar, EmptyState, ListToolbar, RowAction } from "@trislabcompany/framework-ui-prototype";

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
