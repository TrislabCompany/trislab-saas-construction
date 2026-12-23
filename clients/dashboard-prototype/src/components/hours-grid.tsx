import { useState } from "react";
import { GLink as Link } from "@/components/gated";
import { useTranslation } from "react-i18next";
import { cn } from "@trislabcompany/framework-ui";
import { useFormat } from "@/hooks/use-format";
import type { HourEntry } from "@/mocks/hrm";
import { addDays, today, weekStart } from "@/mocks/util";

// The last weeks of one person at a glance: a calendar, a row per week, a cell per day with the hours of that day, darker
// the longer the day, and the total of the week at the end of the row. Tap a day to see where those hours were worked and
// where they came from. The numbers are in the cells as text, so the shade is a help and not the only information.
export function HoursGrid({ hours, weeks = 4, sourceLabel }: { hours: HourEntry[]; weeks?: number; sourceLabel: (source: HourEntry["source"]) => string }) {
  const { t, i18n } = useTranslation("hrm");
  const { number, date } = useFormat();
  const [picked, setPicked] = useState<string | null>(null);
  const first = addDays(weekStart(today()), -7 * (weeks - 1));
  const names = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(i18n.language, { weekday: "short" }).format(new Date(`${addDays(first, i)}T12:00:00`)));
  const sum = (day: string) => hours.filter((h) => h.date === day).reduce((s, h) => s + h.hours, 0);
  const shade = (value: number) => (value === 0 ? "bg-background" : value <= 4 ? "bg-primary-soft" : value <= 8 ? "bg-primary/25" : "bg-primary text-primary-foreground");
  const chosen = picked ? hours.filter((h) => h.date === picked) : [];

  return (
    <div className="space-y-3">
      <div role="grid" aria-label={t("grid.label", { weeks })} className="overflow-x-auto">
        <div className="grid min-w-[22rem] grid-cols-[repeat(7,minmax(0,1fr))_4.5rem] gap-1 text-center text-xs font-medium text-muted-foreground" role="row">
          {names.map((n) => (
            <span key={n} role="columnheader" className="py-1 capitalize">
              {n}
            </span>
          ))}
          <span role="columnheader" className="py-1">
            {t("grid.week")}
          </span>
        </div>
        {Array.from({ length: weeks }, (_, w) => {
          const monday = addDays(first, w * 7);
          const total = Array.from({ length: 7 }, (_, i) => sum(addDays(monday, i))).reduce((a, b) => a + b, 0);
          return (
            <div key={monday} role="row" className="mt-1 grid min-w-[22rem] grid-cols-[repeat(7,minmax(0,1fr))_4.5rem] gap-1">
              {Array.from({ length: 7 }, (_, i) => {
                const day = addDays(monday, i);
                const value = sum(day);
                const future = day > today();
                return (
                  <button
                    key={day}
                    type="button"
                    role="gridcell"
                    disabled={future}
                    aria-selected={picked === day}
                    onClick={() => setPicked(picked === day ? null : day)}
                    className={cn(
                      "relative flex min-h-11 flex-col items-center justify-center rounded-md border text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:opacity-40",
                      shade(value),
                      picked === day ? "border-foreground ring-2 ring-foreground" : day === today() ? "border-destructive" : "border-border",
                    )}
                  >
                    {/* The name is text, not an aria-label: axe reads the two stacked numbers as one ("308"), which no label contains. */}
                    <span className="sr-only">{`${date(day)}: ${value > 0 ? t("grid.hours", { hours: number(value) }) : t("grid.none")}`}</span>
                    <span aria-hidden="true" className="text-[10px] leading-none opacity-70">{new Date(`${day}T12:00:00`).getDate()}</span>
                    <span aria-hidden="true" className="font-semibold">{value > 0 ? number(value) : "–"}</span>
                  </button>
                );
              })}
              <span role="gridcell" className="flex items-center justify-center rounded-md bg-surface-4 text-sm font-semibold tabular-nums">
                {`${number(total)} h`}
              </span>
            </div>
          );
        })}
      </div>
      {picked && (
        <div className="rounded-md border border-border bg-card p-3" aria-live="polite">
          <p className="font-medium">{date(picked)}</p>
          {chosen.length === 0 ? (
            <p className="text-base text-muted-foreground">{t("grid.none")}</p>
          ) : (
            <ul className="mt-1 space-y-1 text-base">
              {chosen.map((h) => (
                <li key={h.id}>
                  <span className="tabular-nums font-medium">{`${number(h.hours)} h`}</span> ·{" "}
                  <Link plain to={`/construction/sites/${h.site.id}`} className="text-primary-text hover:underline">
                    {h.site.name}
                  </Link>{" "}
                  · <span className="text-muted-foreground">{sourceLabel(h.source)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
