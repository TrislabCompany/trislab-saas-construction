import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Timer } from "lucide-react";
import { Button, cn } from "@trislabcompany/framework-ui";
import { StatTile } from "@/components/charts";
import { TextField } from "@/components/form-kit";
import { EmptyState } from "@/components/list-kit";
import { EntityPageHeader } from "@/components/list";
import { useFormat } from "@/hooks/use-format";
import { rangeOf } from "@/lib/periods";
import type { WorkerKind } from "@/mocks/contracts";
import { useHrm } from "@/mocks/hrm";
import { addDays, daysBetween, today, weekStart } from "@/mocks/util";
import { slugOf } from "@/pages/hrm/kinds";
import { Pager } from "@/components/pager";
import { usePaged } from "@/lib/use-paged";

type Group = "day" | "week" | "month";
const KINDS: (WorkerKind | "all")[] = ["all", "employee", "subcontractor", "student"];
const monthKey = (day: string) => day.slice(0, 7);

/** The columns of the table: one per day, week (its Monday) or month of the span. */
function columnsOf(group: Group, from: string, to: string): { key: string; from: string }[] {
  const keys: { key: string; from: string }[] = [];
  if (group === "day") for (let d = from; d <= to; d = addDays(d, 1)) keys.push({ key: d, from: d });
  else if (group === "week") for (let d = weekStart(from); d <= to; d = addDays(d, 7)) keys.push({ key: d, from: d });
  else {
    for (let d = `${monthKey(from)}-01`; d <= to; d = `${monthKey(addDays(d, 32))}-01`) keys.push({ key: monthKey(d), from: d });
  }
  return keys;
}
const bucket = (group: Group, day: string) => (group === "day" ? day : group === "week" ? weekStart(day) : monthKey(day));

// The hours of everyone who entered any: employees, subcontractors, students. A person's hours come from the diary, the
// schedule or their own hand; here they are summed per person for a span (two dates, or a quick span) and grouped by day,
// week or month, and the table can be narrowed to one kind of person.
export function TimesheetsPage() {
  const { t, i18n } = useTranslation("hrm");
  const { number, date } = useFormat();
  const { workers, hours } = useHrm();
  const [kind, setKind] = useState<WorkerKind | "all">("all");
  const [group, setGroup] = useState<Group>("week");
  const [from, setFrom] = useState(addDays(weekStart(today()), -21));
  const [to, setTo] = useState(addDays(weekStart(today()), 6));
  const invalid = to < from;
  const preset = (a: string, b: string) => {
    setFrom(a);
    setTo(b);
  };

  const people = workers.filter((w) => kind === "all" || w.kind === kind);
  const inSpan = invalid ? [] : hours.filter((h) => h.date >= from && h.date <= to && people.some((w) => w.id === h.workerId));
  const columns = invalid || (group === "day" && daysBetween(from, to) > 92) ? [] : columnsOf(group, from, to);
  const rows = people
    .map((w) => {
      const own = inSpan.filter((h) => h.workerId === w.id);
      const cells = new Map<string, number>();
      for (const h of own) cells.set(bucket(group, h.date), (cells.get(bucket(group, h.date)) ?? 0) + h.hours);
      return { worker: w, cells, total: own.reduce((s, h) => s + h.hours, 0) };
    })
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total);
  const paged = usePaged(rows, `${group}|${kind}|${from}|${to}`);
  const total = rows.reduce((s, r) => s + r.total, 0);
  const label = (c: { key: string; from: string }) =>
    group === "month"
      ? new Intl.DateTimeFormat(i18n.language, { month: "short", year: "2-digit" }).format(new Date(`${c.from}T12:00:00`))
      : group === "week"
        ? date(c.from)
        : new Intl.DateTimeFormat(i18n.language, { weekday: "short", day: "numeric" }).format(new Date(`${c.from}T12:00:00`));

  const chip = (active: boolean) =>
    cn(
      "min-h-[var(--control-h)] rounded-md border px-3 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      active ? "border-primary bg-primary text-primary-foreground" : "border-border-strong bg-card hover:bg-accent",
    );
  const week = rangeOf("week", today());
  const month = rangeOf("month", today());
  const quarter = rangeOf("quarter", today());

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={Timer} title={t("ts.title")} description={t("ts.description")} />

      <div className="space-y-4">
        <div role="group" aria-label={t("ts.kind")} className="flex flex-wrap gap-1">
          {KINDS.map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={chip(kind === k)}>
              {k === "all" ? t("ts.kind.all") : t(`${k}.title`)}
            </button>
          ))}
        </div>
        <div role="group" aria-label={t("ts.group")} className="flex flex-wrap items-center gap-1">
          <span className="mr-2 text-sm font-medium">{t("ts.group")}</span>
          {(["day", "week", "month"] as Group[]).map((g) => (
            <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)} className={chip(group === g)}>
              {t(`ts.group.${g}`)}
            </button>
          ))}
        </div>
        <div className="grid max-w-xl gap-3 sm:grid-cols-2">
          <TextField label={t("ts.from")} type="date" value={from} onChange={setFrom} />
          <TextField label={t("ts.to")} type="date" value={to} onChange={setTo} error={invalid && t("ts.range")} />
        </div>
        <div role="group" aria-label={t("ts.preset")} className="flex flex-wrap gap-2">
          <Button variant="outline" className="min-h-[var(--control-h)]" onClick={() => preset(week.from, addDays(week.to, -1))}>
            {t("ts.preset.week")}
          </Button>
          <Button variant="outline" className="min-h-[var(--control-h)]" onClick={() => preset(addDays(weekStart(today()), -21), addDays(weekStart(today()), 6))}>
            {t("ts.preset.four")}
          </Button>
          <Button variant="outline" className="min-h-[var(--control-h)]" onClick={() => preset(month.from, addDays(month.to, -1))}>
            {t("ts.preset.month")}
          </Button>
          <Button variant="outline" className="min-h-[var(--control-h)]" onClick={() => preset(quarter.from, addDays(quarter.to, -1))}>
            {t("ts.preset.quarter")}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label={t("ts.total")} value={`${number(total)} h`} />
        <StatTile label={t("ts.people")} value={rows.length} />
        <StatTile label={t("ts.average")} value={`${number(rows.length ? Math.round((total / rows.length) * 10) / 10 : 0)} h`} />
      </div>

      {rows.length === 0 ? (
        <EmptyState title={t("ts.empty.title")} hint={t("ts.empty.hint")} />
      ) : (
        // A scrolling table must be reachable by keyboard (axe: scrollable-region-focusable).
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        <div className="overflow-x-auto rounded-md border border-border" role="region" aria-label={t("ts.table", { group: t(`ts.group.${group}`).toLowerCase() })} tabIndex={0}>
          <table className="w-full text-left text-base tabular-nums">
            <thead>
              <tr className="border-b border-border-strong bg-surface-4/60 text-sm">
                <th scope="col" className="sticky left-0 bg-surface-4 px-3 py-2 font-medium">
                  {t("ts.person")}
                </th>
                {columns.map((c) => (
                  <th key={c.key} scope="col" className="whitespace-nowrap px-3 py-2 text-right font-medium">
                    {label(c)}
                  </th>
                ))}
                <th scope="col" className="px-3 py-2 text-right font-semibold">
                  {t("ts.sum")}
                </th>
              </tr>
            </thead>
            <tbody className="zebra">
              {paged.rows.map((r) => (
                <tr key={r.worker.id} className="border-b border-border last:border-b-0">
                  <th scope="row" className="sticky left-0 whitespace-nowrap bg-card px-3 py-2 font-medium">
                    <Link to={`/hrm/${slugOf(r.worker.kind)}/${r.worker.id}`} className="text-primary-text hover:underline">
                      {r.worker.name}
                    </Link>
                  </th>
                  {columns.map((c) => (
                    <td key={c.key} className="px-3 py-2 text-right">
                      {r.cells.get(c.key) ? number(r.cells.get(c.key)!) : <span className="text-muted-foreground">–</span>}
                    </td>
                  ))}
                  <td className="px-3 py-2 text-right font-semibold">{`${number(r.total)} h`}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-foreground bg-surface-4/40 font-semibold">
                <th scope="row" className="sticky left-0 bg-surface-4 px-3 py-2">
                  {t("ts.sum")}
                </th>
                {columns.map((c) => (
                  <td key={c.key} className="px-3 py-2 text-right">
                    {number(rows.reduce((s, r) => s + (r.cells.get(c.key) ?? 0), 0))}
                  </td>
                ))}
                <td className="px-3 py-2 text-right">{`${number(total)} h`}</td>
              </tr>
            </tfoot>
          </table>
          <div className="px-3 pb-3">
            <Pager {...paged.pager} />
          </div>
        </div>
      )}
    </div>
  );
}
