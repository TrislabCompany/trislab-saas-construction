import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CalendarRange, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button, cn } from "@trislabcompany/framework-ui";
import { EntityPageHeader } from "@/components/list";
import { useFormat } from "@/hooks/use-format";
import { useSchedule, WAVES, type Step, type Wave } from "@/mocks/schedule";
import { addDays, daysBetween, today, weekStart } from "@/mocks/util";

type View = "year" | "quarter" | "month" | "week" | "day";
const VIEWS: View[] = ["year", "quarter", "month", "week", "day"];
type Group = "site" | "worker";

const WAVE_CLASS: Record<Wave, string> = {
  prep: "bg-surface-4 text-foreground border-border-strong",
  build: "bg-primary text-primary-foreground border-primary",
  finish: "bg-mark text-mark-foreground border-mark",
};

const at = (date: string) => new Date(`${date}T12:00:00`);
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The first day and the number of days a view shows around `anchor`. */
function rangeOf(view: View, anchor: string): { start: string; days: number } {
  const d = at(anchor);
  if (view === "year") {
    const start = `${d.getFullYear()}-01-01`;
    return { start, days: daysBetween(start, `${d.getFullYear() + 1}-01-01`) };
  }
  if (view === "quarter") {
    const start = iso(new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3, 1, 12));
    return { start, days: daysBetween(start, iso(new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3 + 3, 1, 12))) };
  }
  if (view === "month") {
    const start = iso(new Date(d.getFullYear(), d.getMonth(), 1, 12));
    return { start, days: daysBetween(start, iso(new Date(d.getFullYear(), d.getMonth() + 1, 1, 12))) };
  }
  if (view === "week") return { start: weekStart(anchor), days: 7 };
  return { start: anchor, days: 1 };
}

function shift(view: View, anchor: string, direction: 1 | -1): string {
  const d = at(anchor);
  if (view === "year") return iso(new Date(d.getFullYear() + direction, d.getMonth(), 1, 12));
  if (view === "quarter") return iso(new Date(d.getFullYear(), d.getMonth() + 3 * direction, 1, 12));
  if (view === "month") return iso(new Date(d.getFullYear(), d.getMonth() + direction, 1, 12));
  return addDays(anchor, (view === "week" ? 7 : 1) * direction);
}

type Lane = { id: string; label: string; steps: Step[] };

function lanesOf(steps: Step[], group: Group, none: string): Lane[] {
  const lanes = new Map<string, Lane>();
  const put = (id: string, label: string, step: Step) => {
    const lane = lanes.get(id) ?? { id, label, steps: [] };
    lane.steps.push(step);
    lanes.set(id, lane);
  };
  for (const s of steps) {
    if (group === "site") put(s.site.id, s.site.name, s);
    else if (s.workers.length === 0) put("-", none, s);
    else for (const w of s.workers) put(w.id, w.name, s);
  }
  return [...lanes.values()].map((l) => ({ ...l, steps: l.steps.sort((a, b) => a.startOn.localeCompare(b.startOn)) }));
}

// The plan of the whole firm: every step on every site, in lanes, over the year, the quarter, the month, the week or the
// day. A lane is a site or a person (the person's lanes show who is where, and where two sites want the same person).
// A step is a bar coloured by its wave: the preparation, the building, the finishing. On a phone the timeline scrolls
// sideways under its own labels, and the day view is a list.
export function PlannerPage() {
  const { t, i18n } = useTranslation("schedule");
  const { date } = useFormat();
  const { steps } = useSchedule();
  const [view, setView] = useState<View>("month");
  const [group, setGroup] = useState<Group>("site");
  const [anchor, setAnchor] = useState(today());

  const { start, days } = rangeOf(view, anchor);
  const end = addDays(start, days - 1);
  const visible = steps.filter((s) => s.endOn >= start && s.startOn <= end);
  const lanes = lanesOf(visible, group, t("unassigned"));
  const monthFmt = new Intl.DateTimeFormat(i18n.language, { month: "long", year: "numeric" });
  const shortFmt = new Intl.DateTimeFormat(i18n.language, { day: "numeric", month: "short" });
  const title =
    view === "year" ? String(at(start).getFullYear()) : view === "day" ? date(start) : view === "week" ? `${shortFmt.format(at(start))} – ${shortFmt.format(at(end))}` : monthFmt.format(at(start));

  // Header ticks: the months of a year, the weeks of a quarter, the days of a month or a week.
  const ticks: { label: string; left: number }[] = [];
  if (view !== "day") {
    for (let i = 0; i < days; i++) {
      const day = addDays(start, i);
      const d = at(day);
      const isTick = view === "year" ? d.getDate() === 1 : view === "quarter" ? d.getDay() === 1 : true;
      if (!isTick) continue;
      const label = view === "year" ? new Intl.DateTimeFormat(i18n.language, { month: "short" }).format(d) : view === "quarter" ? String(d.getDate()) : new Intl.DateTimeFormat(i18n.language, { weekday: view === "week" ? "short" : "narrow", day: "numeric" }).format(d);
      ticks.push({ label, left: (i / days) * 100 });
    }
  }
  const todayLeft = (daysBetween(start, today()) / days) * 100;

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={CalendarRange} title={t("title")} description={t("description")}>
        <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
          <Link to="/schedule/planner/new">
            <Plus aria-hidden="true" />
            {t("new")}
          </Link>
        </Button>
      </EntityPageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label={t("view.label")} className="flex gap-1">
          {VIEWS.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={cn(
                "min-h-[var(--control-h)] rounded-md border px-3 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                view === v ? "border-primary bg-primary text-primary-foreground" : "border-border-strong bg-card hover:bg-accent",
              )}
            >
              {t(`view.${v}`)}
            </button>
          ))}
        </div>
        <div role="group" aria-label={t("group.label")} className="flex gap-1">
          {(["site", "worker"] as Group[]).map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={group === g}
              onClick={() => setGroup(g)}
              className={cn(
                "min-h-[var(--control-h)] rounded-md border px-3 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                group === g ? "border-foreground bg-foreground text-background" : "border-border-strong bg-card hover:bg-accent",
              )}
            >
              {t(`group.${g}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="icon" className="size-[var(--control-h)]" aria-label={t("previous")} onClick={() => setAnchor(shift(view, anchor, -1))}>
          <ChevronLeft aria-hidden="true" />
        </Button>
        <h2 className="min-w-44 text-center font-display text-2xl font-semibold capitalize" aria-live="polite">
          {title}
        </h2>
        <Button variant="outline" size="icon" className="size-[var(--control-h)]" aria-label={t("next")} onClick={() => setAnchor(shift(view, anchor, 1))}>
          <ChevronRight aria-hidden="true" />
        </Button>
        <Button variant="ghost" className="min-h-[var(--control-h)]" onClick={() => setAnchor(today())}>
          {t("today")}
        </Button>
        <ul className="ml-auto flex flex-wrap gap-3 text-sm" aria-label={t("waves.label")}>
          {WAVES.map((w) => (
            <li key={w} className="flex items-center gap-1.5">
              <span className={cn("size-3 rounded-sm border", WAVE_CLASS[w])} aria-hidden="true" />
              {t(`wave.${w}`)}
            </li>
          ))}
        </ul>
      </div>

      {lanes.length === 0 ? (
        <div className="rounded-md border border-dashed border-border-strong px-6 py-12 text-center">
          <h2 className="font-display text-2xl font-semibold">{t("empty.title")}</h2>
          <p className="mt-1 text-muted-foreground">{t("empty.hint")}</p>
        </div>
      ) : view === "day" ? (
        <ul className="space-y-4">
          {lanes.map((lane) => (
            <li key={lane.id} className="space-y-2">
              <h3 className="font-display text-xl font-semibold">{lane.label}</h3>
              <ul className="space-y-2">
                {lane.steps.map((s) => (
                  <li key={s.id}>
                    <Link to={`/schedule/planner/${s.id}`} className={cn("block min-h-[var(--control-h)] rounded-md border px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", WAVE_CLASS[s.wave])}>
                      <span className="font-medium">{s.title}</span>
                      <span className="block text-sm opacity-90">
                        {group === "site" ? s.workers.map((w) => w.name).join(", ") || t("unassigned") : s.site.name}
                        {s.assets.length > 0 && ` · ${s.assets.map((a) => a.name).join(", ")}`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        // A scrolling region must be reachable by keyboard (axe: scrollable-region-focusable).
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        <div className="overflow-x-auto rounded-md border border-border" role="region" aria-label={t("timeline")} tabIndex={0}>
          <div className="min-w-[44rem]">
            <div className="grid grid-cols-[9rem_1fr] border-b border-border bg-surface-4/60 text-sm lg:grid-cols-[13rem_1fr]">
              <div className="p-2 font-medium">{t(`group.${group}`)}</div>
              <div className="relative h-9" aria-hidden="true">
                {ticks.map((tick) => (
                  <span key={tick.left} className="absolute top-0 flex h-full items-center border-l border-border pl-1 text-xs text-muted-foreground" style={{ left: `${tick.left}%` }}>
                    {tick.label}
                  </span>
                ))}
              </div>
            </div>
            {lanes.map((lane) => (
              <div key={lane.id} className="border-b border-border last:border-b-0">
                <div className="bg-background px-2 pt-2 font-display text-lg font-semibold">{lane.label}</div>
                {lane.steps.map((s) => {
                  const from = Math.max(0, daysBetween(start, s.startOn));
                  const to = Math.min(days, daysBetween(start, s.endOn) + 1);
                  return (
                    <div key={`${lane.id}-${s.id}`} className="grid grid-cols-[9rem_1fr] items-center lg:grid-cols-[13rem_1fr]">
                      <p className="truncate px-2 text-sm text-muted-foreground" title={group === "site" ? s.workers.map((w) => w.name).join(", ") : s.site.name}>
                        {group === "site" ? s.workers.map((w) => w.name).join(", ") || t("unassigned") : s.site.name}
                      </p>
                      <div className="relative h-11">
                        <span className="absolute inset-y-0 w-px bg-foreground/50" style={{ left: `${todayLeft}%`, display: todayLeft >= 0 && todayLeft <= 100 ? "block" : "none" }} aria-hidden="true" />
                        <Link
                          to={`/schedule/planner/${s.id}`}
                          className={cn("absolute top-1.5 flex h-8 items-center overflow-hidden rounded-sm border px-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring", WAVE_CLASS[s.wave])}
                          style={{ left: `${(from / days) * 100}%`, width: `${Math.max(((to - from) / days) * 100, 1.5)}%` }}
                          title={`${s.title}: ${date(s.startOn)} – ${date(s.endOn)}`}
                        >
                          <span className="truncate">{s.title}</span>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
