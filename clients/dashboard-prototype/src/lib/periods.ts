// The spans of time the overview pages show: a year, a quarter, a month or a week, and the steps inside each. Dates are
// ISO days ("2026-03-14"), as in the mock modules.
import { addDays, daysBetween, weekStart } from "@/mocks/util";

export type Period = "year" | "quarter" | "month" | "week" | "day";
/** The spans a chart can show; the planner adds "day". */
export const PERIODS: Period[] = ["year", "quarter", "month", "week"];

const at = (date: string) => new Date(`${date}T12:00:00`);
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const first = (year: number, month: number) => iso(new Date(year, month, 1, 12));

/** The first day and the day after the last of the span `anchor` is in. */
export function rangeOf(period: Period, anchor: string): { from: string; to: string } {
  const d = at(anchor);
  if (period === "year") return { from: first(d.getFullYear(), 0), to: first(d.getFullYear() + 1, 0) };
  if (period === "quarter") {
    const m = Math.floor(d.getMonth() / 3) * 3;
    return { from: first(d.getFullYear(), m), to: first(d.getFullYear(), m + 3) };
  }
  if (period === "month") return { from: first(d.getFullYear(), d.getMonth()), to: first(d.getFullYear(), d.getMonth() + 1) };
  if (period === "day") return { from: anchor, to: addDays(anchor, 1) };
  const from = weekStart(anchor);
  return { from, to: addDays(from, 7) };
}

/** The same span one step earlier (-1) or later (1). */
export function shiftPeriod(period: Period, anchor: string, direction: 1 | -1): string {
  const d = at(anchor);
  if (period === "year") return first(d.getFullYear() + direction, 0);
  if (period === "quarter") return first(d.getFullYear(), d.getMonth() + 3 * direction);
  if (period === "month") return first(d.getFullYear(), d.getMonth() + direction);
  return addDays(anchor, (period === "day" ? 1 : 7) * direction);
}

export type Step = { from: string; to: string; label: string };

/** The steps a chart of the span has: the months of a year, the weeks of a quarter, the days of a month or a week. */
export function stepsOf(period: Period, anchor: string, language: string): Step[] {
  const { from, to } = rangeOf(period, anchor);
  const steps: Step[] = [];
  if (period === "year") {
    const month = new Intl.DateTimeFormat(language, { month: "short" });
    for (let i = 0; i < 12; i++) {
      const start = first(at(from).getFullYear(), i);
      steps.push({ from: start, to: first(at(from).getFullYear(), i + 1), label: month.format(at(start)) });
    }
  } else if (period === "quarter") {
    for (let start = weekStart(from); start < to; start = addDays(start, 7)) {
      steps.push({ from: start < from ? from : start, to: addDays(start, 7) > to ? to : addDays(start, 7), label: String(at(start).getDate()) });
    }
  } else {
    const label = new Intl.DateTimeFormat(language, period === "week" ? { weekday: "short", day: "numeric" } : { day: "numeric" });
    for (let i = 0; i < daysBetween(from, to); i++) steps.push({ from: addDays(from, i), to: addDays(from, i + 1), label: label.format(at(addDays(from, i))) });
  }
  return steps;
}

/** The name of the span: "2026", "Q2 2026", "March 2026", "9. mar – 15. mar". */
export function titleOf(period: Period, anchor: string, language: string): string {
  const { from, to } = rangeOf(period, anchor);
  const d = at(from);
  if (period === "year") return String(d.getFullYear());
  if (period === "quarter") return `Q${Math.floor(d.getMonth() / 3) + 1} ${d.getFullYear()}`;
  if (period === "month") return new Intl.DateTimeFormat(language, { month: "long", year: "numeric" }).format(d);
  if (period === "day") return new Intl.DateTimeFormat(language, { weekday: "long", day: "numeric", month: "long" }).format(d);
  const short = new Intl.DateTimeFormat(language, { day: "numeric", month: "short" });
  return `${short.format(d)} – ${short.format(at(addDays(to, -1)))}`;
}

export const inRange = (date: string, from: string, to: string) => date >= from && date < to;
