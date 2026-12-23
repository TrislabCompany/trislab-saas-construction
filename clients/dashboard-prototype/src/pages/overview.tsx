import type { ReactNode } from "react";
import { GLink as Link } from "@/components/gated";
import { useTranslation } from "react-i18next";
import {
  CalendarOff,
  ChevronRight,
  CircleAlert,
  ClipboardCheck,
  Clock,
  FilePlus2,
  FileText,
  HardHat,
  LayoutDashboard,
  ListChecks,
  OctagonAlert,
  PlaneTakeoff,
  Plus,
  Receipt,
  SlidersHorizontal,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { Button, cn } from "@trislabcompany/framework-ui";
import { EntityPageHeader } from "@/components/list";
import { Panel, ShareBar } from "@/components/charts";
import { useCanOpen } from "@/hooks/use-can-open";
import { useFormat } from "@/hooks/use-format";
import { firstToWatch } from "@/lib/expiry";
import { slugOf } from "@/pages/hrm/kinds";
import { useAssets } from "@/mocks/assets";
import { closureOn, holidayOn, useCalendar } from "@/mocks/calendar";
import { useConstruction } from "@/mocks/construction";
import { isOverdue, movements, receivables, useFinance } from "@/mocks/finance";
import { useHrm } from "@/mocks/hrm";
import { onLeave, useLeave } from "@/mocks/leave";
import { isOn, useSettings } from "@/mocks/settings";
import { useSchedule, spanOf } from "@/mocks/schedule";
import { linesToCheck, useDb } from "@/mocks/store";
import { isLate, useTasks } from "@/mocks/tasks";
import { addDays, today, weekStart } from "@/mocks/util";

type Tone = "brand" | "warn" | "bad";
const TONES: Record<Tone, string> = {
  brand: "bg-primary/10 text-primary",
  warn: "bg-warning/15 text-warning-text",
  bad: "bg-destructive/10 text-destructive",
};

function IconTile({ icon: Icon, tone = "brand" }: { icon: LucideIcon; tone?: Tone }) {
  return (
    <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", TONES[tone])} aria-hidden="true">
      <Icon className="size-5" aria-hidden={true} />
    </span>
  );
}

// A figure that is also the way to the page behind it.
function Kpi({ to, icon, tone, value, label, hint }: { to: string; icon: LucideIcon; tone?: Tone; value: ReactNode; label: string; hint?: string }) {
  return (
    <Link
      to={to}
      className="group flex items-start gap-3 rounded-xl border border-border-strong bg-card p-4 shadow-sm transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <IconTile icon={icon} tone={tone} />
      <span className="min-w-0 flex-1">
        <span className="block font-display text-3xl font-semibold leading-none tabular-nums">{value}</span>
        <span className="mt-1.5 block text-base font-medium leading-snug">{label}</span>
        {hint && <span className="block text-sm text-muted-foreground">{hint}</span>}
      </span>
      <ChevronRight className="mt-1 size-5 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
    </Link>
  );
}

function Quick({ to, icon: Icon, label }: { to: string; icon: LucideIcon; label: string }) {
  return (
    <Link
      to={to}
      className="inline-flex min-h-[var(--control-h)] items-center gap-2 rounded-lg border border-border-strong bg-card px-4 text-base font-medium shadow-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <Icon className="size-5 text-primary" aria-hidden="true" />
      {label}
    </Link>
  );
}

type Item = { key: string; to: string; icon: LucideIcon; tone: Tone; title: string; meta: string };

function ItemRow({ item }: { item: Item }) {
  return (
    <li>
      <Link
        to={item.to}
        className="group flex items-center gap-3 px-2 py-3 hover:bg-surface-4/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <IconTile icon={item.icon} tone={item.tone} />
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold leading-snug">{item.title}</span>
          <span className="block truncate text-sm text-muted-foreground">{item.meta}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
      </Link>
    </li>
  );
}

const DAY = 86_400_000;
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

// The owner's dashboard. The top says what to do next (quick actions, the four figures that decide the day); the left
// column is what needs the owner today, the right column is the money and the people; the sites close the page. It
// composes the modules' own queries and holds no data of its own.
export function OverviewPage() {
  const { t, i18n } = useTranslation("overview");
  const { t: ts } = useTranslation("schedule");
  const { t: tp } = useTranslation("setup");
  const { moneyOf, number, date, canSee } = useFormat();
  const money = moneyOf("finance.invoices.amounts");
  const cashMoney = moneyOf("finance.cashflow.amounts");
  const can = useCanOpen();
  const { projects } = useDb();
  const { sites, defects } = useConstruction();
  const hrm = useHrm();
  const finance = useFinance();
  const { assets } = useAssets();
  const { steps } = useSchedule();
  const { tasks } = useTasks();
  const leave = useLeave();
  const calendar = useCalendar();
  const setup = useSettings();
  const show = (block: string) => isOn(setup, "overview", block);

  const now = today();
  const week = weekStart(now);
  const month = now.slice(0, 7);
  const hoursThisWeek = hrm.hours.filter((h) => h.date >= week && h.date < addDays(week, 7)).reduce((sum, h) => sum + h.hours, 0);
  const openDefects = defects.filter((d) => d.status !== "confirmed");
  const critical = openDefects.filter((d) => d.severity === "critical");
  const expiring = assets.filter((a) => firstToWatch(a.expiries) !== null);
  const peopleToWatch = hrm.workers.filter((w) => w.active && firstToWatch(w.expiries) !== null);
  const toCheck = projects.filter((p) => linesToCheck(p) > 0);
  const waiting = projects.filter((p) => p.status === "sent");
  const overdue = finance.invoices.filter(isOverdue);
  const pendingLeave = leave.requests.filter((r) => r.status === "pending");
  const lateTasks = tasks.filter(isLate);
  const openTasks = tasks
    .filter((task) => task.status !== "done")
    .sort((a, b) => Number(isLate(b)) - Number(isLate(a)) || (a.due ?? "9999").localeCompare(b.due ?? "9999"))
    .slice(0, 5);
  const running = sites.filter((s) => s.status === "inProgress");

  const everything: Item[] = [
    ...critical.map((d): Item => ({ key: d.id, to: `/construction/defects/${d.id}`, icon: OctagonAlert, tone: "bad", title: d.title, meta: t("attention.critical") })),
    ...overdue.map((i): Item => ({ key: i.id, to: `/finance/invoices/${i.id}`, icon: Receipt, tone: "bad", title: t("attention.overdue", { number: i.number }), meta: `${i.customer?.name ?? ""} · ${date(i.dueOn)}` })),
    ...toCheck.map((p): Item => ({ key: p.id, to: `/quotes/projects/${p.id}/review`, icon: FileText, tone: "warn", title: t("attention.check", { count: linesToCheck(p) }), meta: p.name })),
    ...pendingLeave.map((r): Item => ({ key: r.id, to: "/hrm/leave", icon: PlaneTakeoff, tone: "warn", title: t("attention.leave", { name: r.workerName }), meta: `${date(r.from)} – ${date(r.to)}` })),
    ...expiring.map((a): Item => {
      const next = firstToWatch(a.expiries);
      return { key: a.id, to: `/assets/${a.kind === "tool" ? "tools" : "fleet"}/${a.id}`, icon: Truck, tone: "warn", title: a.name, meta: next ? t(next.on < now ? "attention.expired" : "attention.expires", { date: date(next.on) }) : "" };
    }),
    ...peopleToWatch.map((w): Item => {
      const next = firstToWatch(w.expiries);
      return { key: w.id, to: `/hrm/${slugOf(w.kind)}/${w.id}`, icon: CircleAlert, tone: "warn", title: w.name, meta: next ? t(next.on < now ? "attention.expired" : "attention.expires", { date: date(next.on) }) : "" };
    }),
  ];
  // Only what the person may open: an item that leads to a page they cannot see is not offered.
  const items = everything.filter((item) => can(item.to));

  const month_in = movements(finance).filter((m) => m.date.startsWith(month) && m.direction === "in").reduce((sum, m) => sum + m.net, 0);
  const month_out = movements(finance).filter((m) => m.date.startsWith(month) && m.direction === "out").reduce((sum, m) => sum + m.net, 0);

  const planned = Array.from(new Map(steps.filter((s) => s.startOn <= now && s.endOn >= now).flatMap((s) => s.workers.map((w) => [w.id, w.name] as const))).values());
  const away = onLeave(leave, now);
  const dayOff = holidayOn(now) ?? closureOn(calendar, now);
  const nextClosure = calendar.closures.filter((c) => c.to >= now).sort((a, b) => a.from.localeCompare(b.from))[0];

  const longDate = new Intl.DateTimeFormat(i18n.language, { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${now}T12:00:00`));

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={LayoutDashboard} title={t("title")} description={t("description", { date: longDate })}>
        <Button asChild variant="outline" className="min-h-[var(--control-h)]">
          <Link to="/overview/settings">
            <SlidersHorizontal aria-hidden="true" />
            {tp("customize")}
          </Link>
        </Button>
      </EntityPageHeader>

      {show("quick") && (
        <nav aria-label={t("quick.title")} className="flex flex-wrap gap-2">
          <Quick to="/quotes/projects/new" icon={FilePlus2} label={t("quick.quote")} />
          <Quick to="/construction/sites/new" icon={HardHat} label={t("quick.site")} />
          <Quick to="/hrm/hours" icon={Clock} label={t("quick.hours")} />
          <Quick to="/construction/tasks/new" icon={Plus} label={t("quick.task")} />
        </nav>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {canSee("finance.invoices.amounts") && <Kpi to="/finance/invoices" icon={Receipt} tone={overdue.length > 0 ? "bad" : "brand"} value={money(receivables(finance))} label={t("tile.owed")} hint={overdue.length > 0 ? t("tile.overdue", { count: overdue.length }) : t("tile.onTime")} />}
        <Kpi to="/quotes/projects" icon={FileText} value={waiting.length} label={t("tile.waiting")} hint={t("tile.toCheck", { count: toCheck.length })} />
        <Kpi to="/construction/sites" icon={HardHat} value={running.length} label={t("tile.sites")} hint={t("tile.handover", { count: sites.filter((s) => s.status === "handover").length })} />
        <Kpi to="/hrm/hours" icon={Clock} value={`${number(hoursThisWeek)} h`} label={t("tile.hours")} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel id="attention" title={t("attention.title")} action={items.length > 0 ? <span className="text-sm font-medium tabular-nums text-muted-foreground">{t("attention.count", { count: items.length })}</span> : undefined}>
            {items.length === 0 ? (
              <p className="flex items-center gap-2 text-base text-muted-foreground">
                <ClipboardCheck className="size-5 text-success" aria-hidden="true" />
                {t("attention.none")}
              </p>
            ) : (
              <ul className="zebra -mx-2 divide-y divide-border border-y border-border">
                {items.map((item) => (
                  <ItemRow key={item.key} item={item} />
                ))}
              </ul>
            )}
          </Panel>

          {show("tasks") && (
          <Panel
            id="tasks"
            title={t("tasks.title")}
            action={
              <Link to="/construction/tasks" className="text-base font-medium text-primary-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                {t("tasks.all")}
              </Link>
            }
          >
            {openTasks.length === 0 ? (
              <p className="text-base text-muted-foreground">{t("tasks.none")}</p>
            ) : (
              <ul className="zebra -mx-2 divide-y divide-border border-y border-border">
                {openTasks.map((task) => (
                  <ItemRow
                    key={task.id}
                    item={{
                      key: task.id,
                      to: `/construction/tasks/${task.id}`,
                      icon: ListChecks,
                      tone: isLate(task) ? "bad" : "brand",
                      title: task.title,
                      meta: [task.due ? (isLate(task) ? t("tasks.late", { date: date(task.due) }) : t("tasks.due", { date: date(task.due) })) : t("tasks.noDue"), task.assignee?.name, task.site?.name].filter(Boolean).join(" · "),
                    }}
                  />
                ))}
              </ul>
            )}
            {lateTasks.length > 0 && <p className="text-sm font-medium text-destructive">{t("tasks.lateCount", { count: lateTasks.length })}</p>}
          </Panel>
          )}
        </div>

        <div className="space-y-6">
          {show("money") && can("/finance/cashflow") && canSee("finance.cashflow.amounts") && (
          <Panel id="money" title={t("money.title")}>
            <div>
              <p className="font-display text-3xl font-semibold tabular-nums">{cashMoney(month_in - month_out)}</p>
              <p className="text-sm text-muted-foreground">{t("money.net")}</p>
            </div>
            <ShareBar label={t("money.in")} value={month_in} total={Math.max(month_in, month_out)} text={cashMoney(month_in)} className="bg-success" />
            <ShareBar label={t("money.out")} value={month_out} total={Math.max(month_in, month_out)} text={cashMoney(month_out)} className="bg-warning" />
            <Link to="/finance/cashflow" className="inline-flex min-h-[var(--control-h)] items-center text-base font-medium text-primary-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              {t("money.more")}
            </Link>
          </Panel>
          )}

          {show("team") && (
          <Panel id="team" title={t("team.title")}>
            {dayOff && (
              <p className="flex items-start gap-2 rounded-lg bg-secondary p-3 text-base font-medium">
                <CalendarOff className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                {"key" in dayOff ? t("team.holiday", { name: ts(`holiday.${dayOff.key}`) }) : t("team.closure", { label: dayOff.label })}
              </p>
            )}
            <dl className="grid grid-cols-2 gap-3">
              <div>
                <dt className="text-sm text-muted-foreground">{t("team.planned")}</dt>
                <dd className="font-display text-2xl font-semibold tabular-nums">{planned.length}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">{t("team.away")}</dt>
                <dd className="font-display text-2xl font-semibold tabular-nums">{away.length}</dd>
              </div>
            </dl>
            {planned.length > 0 && <p className="text-sm text-muted-foreground">{planned.join(", ")}</p>}
            {nextClosure && !dayOff && (
              <p className="text-sm text-muted-foreground">
                {t("team.nextClosure", { label: nextClosure.label, from: date(nextClosure.from), to: date(nextClosure.to) })}
              </p>
            )}
          </Panel>
          )}
        </div>
      </div>

      {show("sites") && (
      <Panel id="sites" title={t("sites.title")} action={<Link to="/schedule/planner" className="text-base font-medium text-primary-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{t("sites.planner")}</Link>}>
        {running.length === 0 ? (
          <p className="text-base text-muted-foreground">{t("sites.none")}</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {running.map((site) => {
              const span = spanOf(steps, site.id) ?? { startOn: site.startOn, endOn: site.endOn };
              const total = Math.max(1, daysBetween(span.startOn, span.endOn));
              const percent = Math.min(100, Math.max(0, Math.round((daysBetween(span.startOn, now) / total) * 100)));
              const left = daysBetween(now, span.endOn);
              const crew = Array.from(new Set(steps.filter((s) => s.site.id === site.id && s.startOn <= now && s.endOn >= now).flatMap((s) => s.workers.map((w) => w.name))));
              return (
                <li key={site.id}>
                  <Link
                    to={`/construction/sites/${site.id}`}
                    className="block space-y-3 rounded-xl border border-border-strong bg-background p-4 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span className="block font-display text-xl font-semibold leading-tight">{site.name}</span>
                    <span className="block truncate text-sm text-muted-foreground">{site.address}</span>
                    <ShareBar label={t("sites.progress")} value={percent} total={100} text={`${percent} %`} />
                    <span className="block text-sm text-muted-foreground">
                      {left >= 0 ? t("sites.left", { count: left }) : t("sites.past", { count: -left })}
                      {crew.length > 0 && ` · ${t("sites.crew", { count: crew.length })}`}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      )}
    </div>
  );
}
