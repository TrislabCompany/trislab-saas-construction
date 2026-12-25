import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { ChoiceBar } from "@/components/list-kit";
import { PERIODS, shiftPeriod, titleOf, type Period } from "@/lib/periods";
import { today } from "@/mocks/util";

// The span a page looks at (a year, a quarter, a month, a week) and the arrows that move it, for every page about a span
// of time: income and expense, hours, the calendar. The state lives in the page, so a page can also keep it in its address.
export function PeriodBar({ period, anchor, onPeriod, onAnchor, periods = PERIODS }: { period: Period; anchor: string; onPeriod: (p: Period) => void; onAnchor: (a: string) => void; periods?: Period[] }) {
  const { t, i18n } = useTranslation("common");
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="flex items-center gap-2 max-sm:order-1">
        <Button variant="outline" size="icon" aria-label={t("period.previous")} onClick={() => onAnchor(shiftPeriod(period, anchor, -1))}>
          <ChevronLeft aria-hidden="true" />
        </Button>
        {/* The name of the span keeps its place while the arrows are pressed, whatever its length. */}
        <h2 className="flex-1 text-center font-display text-xl font-bold first-letter:uppercase sm:min-w-56 sm:flex-none" aria-live="polite">
          {titleOf(period, anchor, i18n.language)}
        </h2>
        <Button variant="outline" size="icon" aria-label={t("period.next")} onClick={() => onAnchor(shiftPeriod(period, anchor, 1))}>
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
      <div className="flex items-start gap-2">
        {periods.length > 1 && (
          <div className="flex-1">
            <ChoiceBar label={t("period.label")} value={period} onChange={(id) => onPeriod(id as Period)} options={periods.map((p) => ({ id: p, label: t(`period.${p}`) }))} />
          </div>
        )}
        <Button variant="outline" onClick={() => onAnchor(today())}>
          {t("period.today")}
        </Button>
      </div>
    </div>
  );
}
