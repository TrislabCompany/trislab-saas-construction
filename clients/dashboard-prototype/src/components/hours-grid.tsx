import { useState } from "react";
import { GLink as Link } from "@/components/gated";
import { useTranslation } from "react-i18next";
import { cn } from "@trislabcompany/framework-ui";
import { useFormat } from "@/hooks/use-format";
import type { HourEntry } from "@/mocks/hrm";
import { addDays, today, weekStart } from "@/mocks/util";

// The last weeks of one person at a glance: a table with a row per week and a cell per day, darker the longer the day,
// and the total of the week at the end of the row. Tap a day to see where those hours were worked and where they came
// from. The numbers are in the cells as text, so the shade is a help and not the only information.
export function HoursGrid({ hours, weeks = 4, sourceLabel }: { hours: HourEntry[]; weeks?: number; sourceLabel: (source: HourEntry["source"]) => string }) {
  const { t, i18n } = useTranslation("hrm");
  const { number, date } = useFormat();
  const [picked, setPicked] = useState<string | null>(null);
  const first = addDays(weekStart(today()), -7 * (weeks - 1));
  const dayName = (day: string, weekday: "short" | "long") => new Intl.DateTimeFormat(i18n.language, { weekday }).format(new Date(`${day}T12:00:00`));
  const sum = (day: string) => hours.filter((h) => h.date === day).reduce((s, h) => s + h.hours, 0);
  const shade = (value: number) => (value === 0 ? "" : value <= 4 ? "bg-primary-soft" : value <= 8 ? "bg-primary/20" : "bg-primary text-primary-foreground");
  const chosen = picked ? hours.filter((h) => h.date === picked) : [];

  return (
    <div className="space-y-3">
      {/* A table of buttons: no grid role, because the arrow keys do not move between the cells. */}
      <table className="w-full table-fixed border-separate border-spacing-1 text-center tabular-nums">
        <caption className="sr-only">{t("grid.label", { weeks })}</caption>
        <thead>
          <tr>
            {Array.from({ length: 7 }, (_, i) => addDays(first, i)).map((day) => (
              <th key={day} scope="col" abbr={dayName(day, "long")} className="pb-1">
                {dayName(day, "short")}
              </th>
            ))}
            <th scope="col" className="w-[17%] pb-1">
              {t("grid.week")}
            </th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: weeks }, (_, w) => addDays(first, w * 7)).map((monday) => {
            const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
            return (
              <tr key={monday}>
                {days.map((day) => {
                  const value = sum(day);
                  return (
                    <td key={day} className="p-0">
                      <button
                        type="button"
                        data-day
                        disabled={day > today()}
                        aria-pressed={picked === day}
                        onClick={() => setPicked(picked === day ? null : day)}
                        className={cn(
                          "flex min-h-12 w-full flex-col items-center justify-center rounded-[var(--radius)] border text-sm disabled:border-transparent disabled:text-muted-foreground",
                          shade(value),
                          picked === day ? "border-foreground ring-2 ring-foreground" : day === today() ? "border-2 border-foreground" : "border-border",
                        )}
                      >
                        <span className="sr-only">{`${date(day)}: ${value > 0 ? t("grid.hours", { hours: number(value) }) : t("grid.none")}`}</span>
                        <span aria-hidden="true" className="text-[length:var(--type-caption)] leading-none">
                          {new Date(`${day}T12:00:00`).getDate()}
                        </span>
                        <span aria-hidden="true" className="font-bold">{value > 0 ? number(value) : "–"}</span>
                      </button>
                    </td>
                  );
                })}
                <td className="p-0 text-sm font-bold">{`${number(days.reduce((total, day) => total + sum(day), 0))} h`}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div aria-live="polite">
        {picked && (
          <div className="border-t border-border pt-3">
            <p className="text-base font-semibold">{date(picked)}</p>
            {chosen.length === 0 ? (
              <p className="text-base text-muted-foreground">{t("grid.none")}</p>
            ) : (
              <ul className="mt-1 text-base">
                {chosen.map((h) => (
                  <li key={h.id} className="flex flex-wrap items-center gap-x-3">
                    <span className="font-semibold tabular-nums">{`${number(h.hours)} h`}</span>
                    <Link plain to={`/construction/sites/${h.site.id}`} className="text-link">
                      {h.site.name}
                    </Link>
                    <span className="text-muted-foreground">{sourceLabel(h.source)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
