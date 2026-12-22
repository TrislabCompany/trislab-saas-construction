import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button, cn } from "@trislabcompany/framework-ui";
import { PERIODS, shiftPeriod, titleOf, type Period } from "@/lib/periods";
import { today } from "@/mocks/util";

// The year / quarter / month / week switch with the arrows and the name of the span, for every page that looks at a span
// of time (income and expense, hours). The state lives in the page, so a page can also keep it in its address.
export function PeriodBar({ period, anchor, onPeriod, onAnchor, periods = PERIODS }: { period: Period; anchor: string; onPeriod: (p: Period) => void; onAnchor: (a: string) => void; periods?: Period[] }) {
  const { t, i18n } = useTranslation("common");
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div role="group" aria-label={t("period.label")} className="flex gap-1">
        {periods.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={period === p}
            onClick={() => onPeriod(p)}
            className={cn(
              "min-h-[var(--control-h)] rounded-md border px-3 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              period === p ? "border-primary bg-primary text-primary-foreground" : "border-border-strong bg-card hover:bg-accent",
            )}
          >
            {t(`period.${p}`)}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" className="size-[var(--control-h)]" aria-label={t("period.previous")} onClick={() => onAnchor(shiftPeriod(period, anchor, -1))}>
          <ChevronLeft aria-hidden="true" />
        </Button>
        <h2 className="min-w-40 text-center font-display text-xl font-semibold capitalize" aria-live="polite">
          {titleOf(period, anchor, i18n.language)}
        </h2>
        <Button variant="outline" size="icon" className="size-[var(--control-h)]" aria-label={t("period.next")} onClick={() => onAnchor(shiftPeriod(period, anchor, 1))}>
          <ChevronRight aria-hidden="true" />
        </Button>
        <Button variant="ghost" className="min-h-[var(--control-h)]" onClick={() => onAnchor(today())}>
          {t("period.today")}
        </Button>
      </div>
    </div>
  );
}
