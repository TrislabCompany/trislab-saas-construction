import type { ReactNode } from "react";
import { GLink as Link } from "@/components/gated";
import { useTranslation } from "react-i18next";
import { EntityPageHeader } from "@/components/list/entity-shell";
import { Panel, ShareBar, StatTile } from "@/components/charts";
import { DataList, DataRow } from "@/components/list-kit";
import { Sign, type SignKind } from "@/components/sign";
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
import { useSchedule, spanOf } from "@/mocks/schedule";
import { linesToCheck, useDb } from "@/mocks/store";
import { isLate, useTasks } from "@/mocks/tasks";
import { addDays, daysBetween, today, weekStart } from "@/mocks/util";

type Item = { key: string; to: string; sign: SignKind; title: string; meta: string };

const More = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={to} className="text-link">
    {children}
  </Link>
);

// The first screen: the four figures that decide the day, then what needs a look, the tasks and the sites, with the money
// and the people beside them. Red (stop) comes before yellow (watch). Making something new is the Add button of the
// shell. The page composes the modules' own queries and holds no data of its own.
export function OverviewPage() {
  const { t, i18n } = useTranslation("overview");
  const { t: ts } = useTranslation("schedule");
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

  const now = today();
  const week = weekStart(now);
  const month = now.slice(0, 7);
  const hoursThisWeek = hrm.hours.filter((h) => h.date >= week && h.date < addDays(week, 7)).reduce((sum, h) => sum + h.hours, 0);
  const critical = defects.filter((d) => d.status !== "confirmed" && d.severity === "critical");
  const toCheck = projects.filter((p) => linesToCheck(p) > 0);
  const waiting = projects.filter((p) => p.status === "sent");
  const overdue = finance.invoices.filter(isOverdue);
  const openTasks = tasks.filter((task) => task.status !== "done").sort((a, b) => Number(isLate(b)) - Number(isLate(a)) || (a.due ?? "9999").localeCompare(b.due ?? "9999"));
  const running = sites.filter((s) => s.status === "inProgress");

  const runsOut = (key: string, to: string, title: string, next: { on: string } | null): Item[] =>
    next ? [{ key, to, title, sign: next.on < now ? "stop" : "watch", meta: t(next.on < now ? "attention.expired" : "attention.expires", { date: date(next.on) }) }] : [];
  const everything: Item[] = [
    ...critical.map((d): Item => ({ key: d.id, to: `/construction/defects/${d.id}`, sign: "stop", title: d.title, meta: t("attention.critical") })),
    ...overdue.map((i): Item => ({ key: i.id, to: `/finance/invoices/${i.id}`, sign: "stop", title: t("attention.overdue", { number: i.number }), meta: [i.customer?.name, date(i.dueOn)].filter(Boolean).join(", ") })),
    ...toCheck.map((p): Item => ({ key: p.id, to: `/quotes/projects/${p.id}/review`, sign: "watch", title: t("attention.check", { count: linesToCheck(p) }), meta: p.name })),
    ...leave.requests.filter((r) => r.status === "pending").map((r): Item => ({ key: r.id, to: "/hrm/leave", sign: "watch", title: t("attention.leave", { name: r.workerName }), meta: `${date(r.from)} – ${date(r.to)}` })),
    ...assets.flatMap((a) => runsOut(a.id, `/assets/${a.kind === "tool" ? "tools" : "fleet"}/${a.id}`, a.name, firstToWatch(a.expiries))),
    ...hrm.workers.filter((w) => w.active).flatMap((w) => runsOut(w.id, `/hrm/${slugOf(w.kind)}/${w.id}`, w.name, firstToWatch(w.expiries))),
  ];
  // Only what the person may open: an item that leads to a page they cannot see is not offered. The sort is stable.
  const items = everything.filter((item) => can(item.to)).sort((a, b) => Number(b.sign === "stop") - Number(a.sign === "stop"));

  const sumOf = (direction: "in" | "out") => movements(finance).filter((m) => m.date.startsWith(month) && m.direction === direction).reduce((sum, m) => sum + m.net, 0);
  const income = sumOf("in");
  const expense = sumOf("out");

  const planned = Array.from(new Map(steps.filter((s) => s.startOn <= now && s.endOn >= now).flatMap((s) => s.workers.map((w) => [w.id, w.name] as const))).values());
  const away = onLeave(leave, now);
  const dayOff = holidayOn(now) ?? closureOn(calendar, now);
  const nextClosure = calendar.closures.filter((c) => c.to >= now).sort((a, b) => a.from.localeCompare(b.from))[0];
  const longDate = new Intl.DateTimeFormat(i18n.language, { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${now}T12:00:00`));

  return (
    <div className="space-y-8">
      <EntityPageHeader title={t("title")} description={longDate.charAt(0).toLocaleUpperCase(i18n.language) + longDate.slice(1)} />

      <div className="grid gap-3 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4">
        {canSee("finance.invoices.amounts") && (
          <StatTile to="/finance/invoices" label={t("tile.owed")} value={money(receivables(finance))} tone={overdue.length > 0 ? "bad" : undefined} hint={overdue.length > 0 ? t("tile.overdue", { count: overdue.length }) : t("tile.onTime")} />
        )}
        <StatTile to="/quotes/projects" label={t("tile.waiting")} value={waiting.length} hint={toCheck.length > 0 ? t("tile.toCheck", { count: toCheck.length }) : undefined} />
        <StatTile to="/construction/sites" label={t("tile.sites")} value={running.length} hint={t("tile.handover", { count: sites.filter((s) => s.status === "handover").length })} />
        <StatTile to="/hrm/hours" label={t("tile.hours")} value={`${number(hoursThisWeek)} h`} />
      </div>

      <div className="grid gap-8 lg:grid-cols-3 lg:gap-10">
        <div className="min-w-0 space-y-8 lg:col-span-2">
          <Panel id="attention" title={t("attention.title")} action={items.length > 0 ? <span className="text-base tabular-nums text-muted-foreground">{t("attention.count", { count: items.length })}</span> : undefined}>
            {items.length === 0 ? (
              <p className="flex items-center gap-2 text-base">
                <Sign kind="safe" />
                {t("attention.none")}
              </p>
            ) : (
              <DataList>
                {items.map((item) => (
                  <DataRow key={item.key} to={item.to} sign={item.sign} title={item.title} meta={item.meta} />
                ))}
              </DataList>
            )}
          </Panel>

          <Panel id="tasks" title={t("tasks.title")} action={<More to="/construction/tasks">{t("tasks.all")}</More>}>
            {openTasks.length === 0 ? (
              <p className="text-base text-muted-foreground">{t("tasks.none")}</p>
            ) : (
              <DataList>
                {openTasks.map((task) => (
                  <DataRow
                    key={task.id}
                    to={`/construction/tasks/${task.id}`}
                    sign={isLate(task) ? "watch" : undefined}
                    title={task.title}
                    meta={[task.due ? t(isLate(task) ? "tasks.late" : "tasks.due", { date: date(task.due) }) : t("tasks.noDue"), task.assignee?.name, task.site?.name].filter(Boolean).join(", ")}
                  />
                ))}
              </DataList>
            )}
          </Panel>

          <Panel id="sites" title={t("sites.title")} action={<More to="/schedule/planner">{t("sites.planner")}</More>}>
            {running.length === 0 ? (
              <p className="text-base text-muted-foreground">{t("sites.none")}</p>
            ) : (
              <DataList>
                {running.map((site) => {
                  const span = spanOf(steps, site.id) ?? { startOn: site.startOn, endOn: site.endOn };
                  const percent = Math.min(100, Math.max(0, Math.round((daysBetween(span.startOn, now) / Math.max(1, daysBetween(span.startOn, span.endOn))) * 100)));
                  const left = daysBetween(now, span.endOn);
                  const crew = new Set(steps.filter((s) => s.site.id === site.id && s.startOn <= now && s.endOn >= now).flatMap((s) => s.workers.map((w) => w.id))).size;
                  return (
                    <DataRow
                      key={site.id}
                      to={`/construction/sites/${site.id}`}
                      sign={left < 0 ? "watch" : undefined}
                      title={site.name}
                      meta={[left >= 0 ? t("sites.left", { count: left }) : t("sites.past", { count: -left }), crew > 0 && t("sites.crew", { count: crew })].filter(Boolean).join(", ")}
                      body={<ShareBar label={t("sites.progress")} value={percent} total={100} text={`${percent} %`} />}
                    />
                  );
                })}
              </DataList>
            )}
          </Panel>
        </div>

        <div className="min-w-0 space-y-8">
          {can("/finance/cashflow") && canSee("finance.cashflow.amounts") && (
            <Panel id="money" title={t("money.title")}>
              <div>
                <p className="font-display text-3xl font-bold tabular-nums">{cashMoney(income - expense)}</p>
                <p className="text-sm text-muted-foreground">{t("money.net")}</p>
              </div>
              <ShareBar label={t("money.in")} value={income} total={Math.max(income, expense)} text={cashMoney(income)} className="bg-chart-1" />
              <ShareBar label={t("money.out")} value={expense} total={Math.max(income, expense)} text={cashMoney(expense)} className="bg-chart-2" />
              <More to="/finance/cashflow">{t("money.more")}</More>
            </Panel>
          )}

          <Panel id="team" title={t("team.title")}>
            {dayOff && (
              <p className="flex items-start gap-2 text-base font-semibold">
                <Sign kind="do" className="mt-0.5" />
                {"key" in dayOff ? t("team.holiday", { name: ts(`holiday.${dayOff.key}`) }) : t("team.closure", { label: dayOff.label })}
              </p>
            )}
            <div className="grid gap-3">
              <StatTile row label={t("team.planned")} value={planned.length} hint={planned.length > 0 ? planned.join(", ") : undefined} />
              <StatTile row label={t("team.away")} value={away.length} />
            </div>
            {nextClosure && !dayOff && <p className="text-sm text-muted-foreground">{t("team.nextClosure", { label: nextClosure.label, from: date(nextClosure.from), to: date(nextClosure.to) })}</p>}
          </Panel>
        </div>
      </div>
    </div>
  );
}
