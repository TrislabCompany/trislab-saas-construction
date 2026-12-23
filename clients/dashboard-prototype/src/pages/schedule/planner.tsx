import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import { useNavigate } from "react-router-dom";
import { GLink as Link } from "@/components/gated";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { CalendarDays, CalendarRange, ChevronDown, ChevronRight, GripVertical, Lock, Plus, TriangleAlert } from "lucide-react";
import { Button, cn } from "@trislabcompany/framework-ui";
import { StatTile } from "@/components/charts";
import { EntityPageHeader } from "@/components/list";
import { PeriodBar } from "@/components/period-bar";
import { SiteStatusBadge } from "@/components/site-status-badge";
import { useFormat } from "@/hooks/use-format";
import { PERIODS, rangeOf, type Period } from "@/lib/periods";
import { closureOn, holidayOn, useCalendar } from "@/mocks/calendar";
import { useConstruction } from "@/mocks/construction";
import { onLeave, useLeave } from "@/mocks/leave";
import { isOn, settingNow, useSettings } from "@/mocks/settings";
import { shiftSite, shiftStep, spanOf, useSchedule, WAVES, type Step, type Wave } from "@/mocks/schedule";
import { addDays, daysBetween, today } from "@/mocks/util";

type View = Period;
type Group = "site" | "worker";

// Each wave has its own strong colour and a shape on the bar (a heavy left edge), so a wave is not told by colour alone.
// `strip` is the progress line along the foot of the bar, in the colour that shows on that wave.
const WAVE_CLASS: Record<Wave, { bar: string; strip: string }> = {
  prep: { bar: "bg-surface-4 text-foreground border-border-strong border-l-[6px] border-l-foreground/60", strip: "bg-foreground/70" },
  build: { bar: "bg-primary text-primary-foreground border-primary border-l-[6px] border-l-primary-foreground/60", strip: "bg-primary-foreground/80" },
  finish: { bar: "bg-mark text-mark-foreground border-mark border-l-[6px] border-l-mark-foreground/60", strip: "bg-mark-foreground/70" },
};

const at = (date: string) => new Date(`${date}T12:00:00`);
/** How far a phase is by the calendar: nothing before it starts, all of it after it ends. */
const progressOf = (s: Step) => {
  const now = today();
  if (now < s.startOn) return 0;
  if (now >= s.endOn) return 100;
  return Math.round(((daysBetween(s.startOn, now) + 1) / (daysBetween(s.startOn, s.endOn) + 1)) * 100);
};

/** A bar on the timeline that a hand can move: press and drag sideways (or the arrow keys: one day, with Shift one week)
 * and let go. Only the start is moved: how long the bar is comes from the work it stands for, so there is no handle at
 * its end. A short press is a click and opens the page of what the bar is. */
function DragBar({
  track,
  days,
  from,
  to,
  label,
  href,
  onShift,
  className,
  strip,
  progress,
  children,
}: {
  track: RefObject<HTMLDivElement | null>;
  days: number;
  from: number;
  to: number;
  label: string;
  href: string;
  onShift: (days: number) => void;
  className: string;
  strip?: string;
  progress?: number;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const [offset, setOffset] = useState(0);
  const press = useRef<number | null>(null);
  const dayWidth = () => (track.current?.getBoundingClientRect().width ?? 1) / days;
  const daysOf = (clientX: number) => (press.current === null ? 0 : Math.round((clientX - press.current) / dayWidth()));

  const down = (e: PointerEvent<HTMLDivElement>) => {
    press.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (press.current !== null) setOffset(daysOf(e.clientX));
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (press.current === null) return;
    const by = daysOf(e.clientX);
    const slid = Math.abs(e.clientX - press.current);
    press.current = null;
    setOffset(0);
    if (slid < 5) void navigate(href);
    else onShift(by);
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 7 : 1;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      onShift(-step);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      onShift(step);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      void navigate(href);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={label}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => {
        press.current = null;
        setOffset(0);
      }}
      onKeyDown={key}
      className={cn(
        "absolute z-[5] flex cursor-grab touch-pan-y select-none items-center gap-1 overflow-hidden rounded-md border px-1 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring active:cursor-grabbing",
        offset !== 0 && "z-20 shadow-lg ring-2 ring-ring",
        className,
      )}
      style={{ left: `${(from / days) * 100}%`, width: `${Math.max(((to - from) / days) * 100, 1.5)}%`, transform: offset ? `translateX(${offset * dayWidth()}px)` : undefined }}
    >
      <GripVertical className="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {strip && progress !== undefined && progress > 0 && <span className={cn("absolute bottom-0 left-0 h-1.5", strip)} style={{ width: `${progress}%` }} aria-hidden="true" />}
      {offset !== 0 && (
        <span className="pointer-events-none absolute -top-7 left-0 z-30 whitespace-nowrap rounded-sm bg-foreground px-1.5 py-0.5 text-xs font-medium text-background" aria-hidden="true">
          {offset > 0 ? "+" : "−"}
          {Math.abs(offset)}
        </span>
      )}
    </div>
  );
}

type Lane = { id: string; label: string; siteId: string | null; steps: Step[] };

function lanesOf(steps: Step[], group: Group, none: string): Lane[] {
  const lanes = new Map<string, Lane>();
  const put = (id: string, label: string, siteId: string | null, step: Step) => {
    const lane = lanes.get(id) ?? { id, label, siteId, steps: [] };
    lane.steps.push(step);
    lanes.set(id, lane);
  };
  for (const s of steps) {
    if (group === "site") put(s.site.id, s.site.name, s.site.id, s);
    else if (s.workers.length === 0) put("-", none, null, s);
    else for (const w of s.workers) put(w.id, w.name, null, s);
  }
  return [...lanes.values()].map((l) => ({ ...l, steps: l.steps.sort((a, b) => a.startOn.localeCompare(b.startOn)) }));
}

type Shade = { i: number; len: number; kind: "weekend" | "holiday" | "closed"; label: string };

// The plan of the whole firm, like the planning boards of the big tools: a tree on the left (a site or a person, and under
// it its phases with the people and the dates), the timeline on the right with a bar per phase. A bar fills as the phase
// advances. Weekends, public holidays and the days the firm is closed are shaded; a person's approved leave is drawn on
// their own lane, and a person who is on two sites on the same days, or planned while on leave, is flagged. Drag a site's
// bar to move its start: the phases keep their length, so the end follows by itself. A phase can be dragged too; its end
// cannot, it is the work's. On a phone the timeline scrolls sideways, and the day view is a list.
export function PlannerPage() {
  const { t, i18n } = useTranslation("schedule");
  const { date } = useFormat();
  const { steps } = useSchedule();
  const { sites } = useConstruction();
  const calendar = useCalendar();
  const leave = useLeave();
  const setup = useSettings();
  const calendarOn = isOn(setup, "schedule", "calendar");
  const [view, setView] = useState<View>(() => String(settingNow("schedule", "view")) as View);
  const [group, setGroup] = useState<Group>("site");
  const [anchor, setAnchor] = useState(today());
  const [announce, setAnnounce] = useState("");
  const [folded, setFolded] = useState<string[]>([]);
  const track = useRef<HTMLDivElement>(null);

  const range = rangeOf(view, anchor);
  const start = range.from;
  const days = daysBetween(range.from, range.to);
  const end = addDays(start, days - 1);
  const visible = steps.filter((s) => s.endOn >= start && s.startOn <= end);
  const lanes = lanesOf(visible, group, t("unassigned"));

  const language = i18n.language;
  const ticks: { label: string; left: number; strong: boolean }[] = [];
  if (view !== "day") {
    for (let i = 0; i < days; i++) {
      const d = at(addDays(start, i));
      const isTick = view === "year" ? d.getDate() === 1 : view === "quarter" ? d.getDay() === 1 : true;
      if (!isTick) continue;
      const label =
        view === "year"
          ? new Intl.DateTimeFormat(language, { month: "short" }).format(d)
          : view === "quarter"
            ? String(d.getDate())
            : new Intl.DateTimeFormat(language, { weekday: view === "week" ? "short" : "narrow", day: "numeric" }).format(d);
      ticks.push({ label, left: (i / days) * 100, strong: view === "year" || d.getDay() === 1 });
    }
  }

  // The shaded days of the span, merged into runs so a year is a few dozen shapes and not 365.
  const shades = useMemo(() => {
    const out: Shade[] = [];
    for (let i = 0; i < days; i++) {
      const d = addDays(start, i);
      const holiday = calendarOn ? holidayOn(d) : undefined;
      const closed = calendarOn ? closureOn(calendar, d) : undefined;
      const weekday = at(d).getDay();
      const kind: Shade["kind"] | null = holiday ? "holiday" : closed ? "closed" : (weekday === 0 || weekday === 6) && view !== "year" ? "weekend" : null;
      if (!kind) continue;
      const label = holiday ? t(`holiday.${holiday.key}`) : closed ? closed.label : "";
      const last = out[out.length - 1];
      if (last && last.kind === kind && last.i + last.len === i && last.label === label) last.len++;
      else out.push({ i, len: 1, kind, label });
    }
    return out;
  }, [days, start, calendar, calendarOn, view, t]);
  const daysOff = shades.filter((s) => s.kind !== "weekend").reduce((n, s) => n + s.len, 0);
  const todayLeft = (daysBetween(start, today()) / days) * 100;
  const showToday = todayLeft >= 0 && todayLeft <= 100;

  // Conflicts: a person on two sites on overlapping days, or planned on days of approved leave.
  const conflicts = new Map<string, string>();
  for (const s of isOn(setup, "schedule", "conflicts") ? visible : []) {
    for (const w of s.workers) {
      if (w.kind === "subcontractor") continue;
      const other = visible.find((o) => o.id !== s.id && o.site.id !== s.site.id && o.workers.some((x) => x.id === w.id) && o.startOn <= s.endOn && s.startOn <= o.endOn);
      if (other) conflicts.set(`${s.id}|${w.id}`, t("conflict.site", { name: w.name, site: other.site.name }));
      else if (onLeaveDuring(leave, w.id, s.startOn, s.endOn)) conflicts.set(`${s.id}|${w.id}`, t("conflict.leave", { name: w.name }));
    }
  }
  const conflictOf = (s: Step) => s.workers.map((w) => conflicts.get(`${s.id}|${w.id}`)).find(Boolean);
  const conflictCount = new Set([...conflicts.keys()].map((k) => k.split("|")[0])).size;

  const moved = (name: string, startOn: string, endOn: string, undo: () => void) => {
    const text = t("drag.moved", { name, start: date(startOn), end: date(endOn) });
    setAnnounce(text);
    toast(text, { action: { label: t("drag.undo"), onClick: undo } });
  };
  const moveSite = (siteId: string, name: string, by: number) => {
    const span = spanOf(steps, siteId);
    if (by === 0 || !span) return;
    shiftSite(siteId, by);
    moved(name, addDays(span.startOn, by), addDays(span.endOn, by), () => shiftSite(siteId, -by));
  };
  const moveStep = (step: Step, by: number) => {
    if (by === 0) return;
    shiftStep(step.id, by);
    moved(step.title, addDays(step.startOn, by), addDays(step.endOn, by), () => shiftStep(step.id, -by));
  };
  const toggle = (id: string) => setFolded((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));

  const grid = "grid grid-cols-[9.5rem_1fr] lg:grid-cols-[19rem_1fr]";
  const shadeClass = (kind: Shade["kind"]) => (kind === "holiday" ? "bg-destructive/15" : kind === "closed" ? "bg-info/20" : "bg-surface-4");
  const backdrop = (withNames: boolean) => (
    <>
      {shades.map((s) => (
        <span key={`${s.kind}-${s.i}`} className={cn("absolute inset-y-0", shadeClass(s.kind))} style={{ left: `${(s.i / days) * 100}%`, width: `${(s.len / days) * 100}%` }} title={s.label || undefined} aria-hidden="true">
          {withNames && s.kind !== "weekend" && s.len * (100 / days) > 4 && <span className="block truncate px-0.5 pt-0.5 text-[10px] font-medium leading-none text-foreground/70">{s.label}</span>}
        </span>
      ))}
      {showToday && <span className="absolute inset-y-0 z-10 w-0.5 bg-destructive" style={{ left: `${todayLeft}%` }} aria-hidden="true" />}
    </>
  );

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={CalendarRange} title={t("title")} description={t("description")}>
        <Button asChild variant="outline" className="min-h-[var(--control-h)] w-full sm:w-auto">
          <Link to="/schedule/calendar">
            <CalendarDays aria-hidden="true" />
            {t("calendar.open")}
          </Link>
        </Button>
        <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
          <Link to="/schedule/planner/new">
            <Plus aria-hidden="true" />
            {t("new")}
          </Link>
        </Button>
      </EntityPageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label={t("kpi.sites")} value={new Set(visible.map((s) => s.site.id)).size} />
        <StatTile label={t("kpi.phases")} value={visible.length} />
        <StatTile label={t("kpi.daysOff")} value={daysOff} hint={t("kpi.daysOffHint")} />
        <StatTile label={t("kpi.conflicts")} value={conflictCount} tone={conflictCount > 0 ? "warn" : "good"} hint={conflictCount > 0 ? t("kpi.conflictsHint") : undefined} />
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <PeriodBar period={view} anchor={anchor} onPeriod={setView} onAnchor={setAnchor} periods={[...PERIODS, "day"]} />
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

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label={t("waves.label")}>
          {WAVES.map((w) => (
            <li key={w} className="flex items-center gap-1.5">
              <span className={cn("h-3.5 w-6 rounded-sm border", WAVE_CLASS[w].bar)} aria-hidden="true" />
              {t(`wave.${w}`)}
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <span className="h-3.5 w-6 rounded-sm border border-border-strong bg-destructive/15" aria-hidden="true" />
            {t("legend.holiday")}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-3.5 w-6 rounded-sm border border-border-strong bg-info/20" aria-hidden="true" />
            {t("legend.closed")}
          </li>
          {group === "worker" && (
            <li className="flex items-center gap-1.5">
              <span className="h-3.5 w-6 rounded-sm border border-dashed border-info bg-info/25" aria-hidden="true" />
              {t("legend.leave")}
            </li>
          )}
        </ul>
        {view !== "day" && (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Lock className="size-4" aria-hidden="true" />
            {t("drag.hint")}
          </p>
        )}
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>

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
                    <Link to={`/schedule/planner/${s.id}`} className={cn("block min-h-[var(--control-h)] rounded-md border px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", WAVE_CLASS[s.wave].bar)}>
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
        <div className="overflow-x-auto rounded-lg border border-border-strong bg-card shadow-sm" role="region" aria-label={t("timeline")} tabIndex={0}>
          <div className="min-w-[48rem]">
            <div className={cn(grid, "sticky top-0 z-20 bg-foreground text-sm text-background")}>
              <div className="p-2 font-semibold">{t(`group.${group}`)}</div>
              <div className="relative h-10" aria-hidden="true">
                {ticks.map((tick) => (
                  <span key={tick.left} className={cn("absolute top-0 flex h-full items-center border-l pl-1 text-xs font-medium", tick.strong ? "border-background/60" : "border-background/25")} style={{ left: `${tick.left}%` }}>
                    {tick.label}
                  </span>
                ))}
                {showToday && (
                  <span className="absolute bottom-0 -translate-x-1/2 rounded-t-sm bg-destructive px-1.5 text-xs font-semibold text-destructive-foreground" style={{ left: `${todayLeft}%` }}>
                    {t("today")}
                  </span>
                )}
              </div>
            </div>
            {lanes.map((lane, laneIndex) => {
              const site = lane.siteId ? sites.find((s) => s.id === lane.siteId) : undefined;
              const span = lane.siteId ? spanOf(steps, lane.siteId) : null;
              const open = !folded.includes(lane.id);
              const leaves = group === "worker" ? leave.requests.filter((r) => r.workerId === lane.id && r.status === "approved" && r.to >= start && r.from <= end) : [];
              const done = lane.steps.length === 0 ? 0 : Math.round(lane.steps.reduce((sum, s) => sum + progressOf(s), 0) / lane.steps.length);
              return (
                <div key={lane.id} className="border-b border-border-strong last:border-b-0">
                  <div className={cn(grid, "items-center bg-surface-4/60")}>
                    <div className="flex items-start gap-1 px-1 py-2">
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-label={t(open ? "lane.collapse" : "lane.expand", { name: lane.label })}
                        onClick={() => toggle(lane.id)}
                        className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        {open ? <ChevronDown className="size-5" aria-hidden="true" /> : <ChevronRight className="size-5" aria-hidden="true" />}
                      </button>
                      <div className="min-w-0 space-y-0.5">
                        {site ? (
                          <Link plain to={`/construction/sites/${site.id}`} className="block font-display text-lg font-semibold leading-tight hover:underline">
                            {lane.label}
                          </Link>
                        ) : (
                          <span className="block font-display text-lg font-semibold leading-tight">{lane.label}</span>
                        )}
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-muted-foreground">
                          {site && <SiteStatusBadge status={site.status} />}
                          <span className="tabular-nums">{t("progress", { percent: done })}</span>
                        </p>
                      </div>
                    </div>
                    <div ref={laneIndex === 0 ? track : undefined} className="relative h-14">
                      {backdrop(laneIndex === 0)}
                      {site && span && (
                        <DragBar
                          track={track}
                          days={days}
                          from={Math.max(0, daysBetween(start, span.startOn))}
                          to={Math.min(days, daysBetween(start, span.endOn) + 1)}
                          label={t("drag.siteLabel", { name: site.name, start: date(span.startOn), end: date(span.endOn) })}
                          href={`/construction/sites/${site.id}`}
                          onShift={(by) => moveSite(site.id, site.name, by)}
                          className="top-2 h-10 border-foreground bg-foreground text-background"
                          strip="bg-background/80"
                          progress={done}
                        >
                          <span className="text-sm font-semibold">{`${date(span.startOn)} – ${date(span.endOn)}`}</span>
                        </DragBar>
                      )}
                      {leaves.map((r) => (
                        <span
                          key={r.id}
                          className="absolute top-3 flex h-8 items-center overflow-hidden rounded-md border border-dashed border-info bg-info/25 px-1.5 text-xs font-medium text-foreground"
                          style={{ left: `${(Math.max(0, daysBetween(start, r.from)) / days) * 100}%`, width: `${((Math.min(days, daysBetween(start, r.to) + 1) - Math.max(0, daysBetween(start, r.from))) / days) * 100}%` }}
                        >
                          <span className="truncate">{t(`leaveKind.${r.kind}`)}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                  {open &&
                    lane.steps.map((s) => {
                      const flagged = conflictOf(s);
                      const percent = progressOf(s);
                      const length = daysBetween(s.startOn, s.endOn) + 1;
                      return (
                        <div key={`${lane.id}-${s.id}`} className={cn(grid, "items-center border-t border-border", flagged && "mark-stroke")}>
                            <div className="min-w-0 py-1.5 pl-9 pr-2">
                              <Link to={`/schedule/planner/${s.id}`} className="block truncate text-base font-medium leading-tight hover:underline" title={s.title}>
                                {s.title}
                              </Link>
                              <p className="truncate text-sm text-muted-foreground tabular-nums">
                                {`${date(s.startOn)} – ${date(s.endOn)} · ${t("days", { count: length })} · ${percent} %`}
                              </p>
                              <p className="truncate text-sm text-muted-foreground" title={group === "site" ? s.workers.map((w) => w.name).join(", ") : s.site.name}>
                                {group === "site" ? s.workers.map((w) => w.name).join(", ") || t("unassigned") : s.site.name}
                              </p>
                              {flagged && (
                                <p className="flex items-start gap-1 text-sm font-medium text-warning-text">
                                  <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                                  {flagged}
                                </p>
                              )}
                            </div>
                            <div className="relative h-16">
                              {backdrop(false)}
                              <DragBar
                                track={track}
                                days={days}
                                from={Math.max(0, daysBetween(start, s.startOn))}
                                to={Math.min(days, daysBetween(start, s.endOn) + 1)}
                                label={t("drag.stepLabel", { name: s.title, start: date(s.startOn), end: date(s.endOn) })}
                                href={`/schedule/planner/${s.id}`}
                                onShift={(by) => moveStep(s, by)}
                                className={cn("top-3 h-9", WAVE_CLASS[s.wave].bar)}
                                strip={WAVE_CLASS[s.wave].strip}
                                progress={percent}
                              >
                                <span className="text-sm font-medium">{s.title}</span>
                              </DragBar>
                            </div>
                        </div>
                      );
                    })}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function onLeaveDuring(leave: ReturnType<typeof useLeave>, workerId: string, from: string, to: string): boolean {
  for (let d = from; d <= to; d = addDays(d, 1)) if (onLeave(leave, d).some((r) => r.workerId === workerId)) return true;
  return false;
}
