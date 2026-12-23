import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import type { PagerState } from "@/lib/use-paged";

// Paging for every list and table of Construction: a page of rows, and under it the way to the next and the one before.
// The rows per page are the person's own choice (lib/page-size.ts): ten at a desk, three on a phone by default.

/** The strip under a page of rows: which rows are shown and the two buttons. It shows nothing when everything fits on one page. */
export function Pager({ page, pages, total, from, to, onPage }: PagerState) {
  const { t } = useTranslation("common");
  if (pages <= 1) return null;
  return (
    <nav aria-label={t("pager.label")} className="flex flex-wrap items-center justify-between gap-3 pt-3">
      <p className="text-base text-muted-foreground tabular-nums" aria-live="polite">
        {t("pager.range", { from, to, total })}
      </p>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" className="size-[var(--control-h)]" aria-label={t("pager.previous")} disabled={page === 0} onClick={() => onPage(page - 1)}>
          <ChevronLeft aria-hidden="true" />
        </Button>
        <span className="min-w-20 text-center text-base font-medium tabular-nums">{t("pager.page", { page: page + 1, pages })}</span>
        <Button variant="outline" size="icon" className="size-[var(--control-h)]" aria-label={t("pager.next")} disabled={page >= pages - 1} onClick={() => onPage(page + 1)}>
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
