import type { ReactNode } from "react";
import { GLink as Link } from "@/components/gated";
import { useTranslation } from "react-i18next";
import { Boxes, CalendarRange, Contact, HardHat, Handshake, Landmark, UsersRound, type LucideIcon } from "lucide-react";
import { BarChart, Panel, ShareBar, StatTile } from "@/components/charts";
import { ExpiryLine } from "@/components/expiry-line";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow } from "@/components/list-kit";
import { useFormat } from "@/hooks/use-format";
import { stateOf, type Expiry } from "@/lib/expiry";
import { inRange, rangeOf, stepsOf } from "@/lib/periods";
import { ENQUIRY_STAGES, useCrm } from "@/mocks/crm";
import { useAssets } from "@/mocks/assets";
import { siteBalance, useConstruction } from "@/mocks/construction";
import { isOverdue, movements, receivables, useFinance } from "@/mocks/finance";
import { useHrm } from "@/mocks/hrm";
import { useSchedule } from "@/mocks/schedule";
import { linesToCheck, quoteTotal, latestQuote, useDb } from "@/mocks/store";
import { addDays, today, weekStart } from "@/mocks/util";

export type OverviewModule = "crm" | "quotes" | "construction" | "schedule" | "hrm" | "assets" | "finance";
const ICON: Record<OverviewModule, LucideIcon> = { crm: Contact, quotes: Handshake, construction: HardHat, schedule: CalendarRange, hrm: UsersRound, assets: Boxes, finance: Landmark };

const Tiles = ({ children }: { children: ReactNode }) => <div className="grid gap-3 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4">{children}</div>;
const Two = ({ children }: { children: ReactNode }) => <div className="grid gap-8 lg:grid-cols-2 lg:gap-10">{children}</div>;
const Rows = ({ none, children }: { none: string; children: ReactNode[] }) => (children.length === 0 ? <p className="text-base text-muted-foreground">{none}</p> : <DataList>{children}</DataList>);
const linkClass = "text-link";

function Crm() {
  const { t } = useTranslation("overviews");
  const { t: tc } = useTranslation("crm");
  const { customers, enquiries } = useCrm();
  const { projects } = useDb();
  const open = enquiries.filter((e) => e.stage !== "won" && e.stage !== "lost");
  const kinds = ["private", "company", "public"] as const;
  return (
    <>
      <Tiles>
        <StatTile label={t("crm.customers")} value={customers.length} />
        <StatTile label={t("crm.openEnquiries")} value={open.length} tone={open.some((e) => e.stage === "new") ? "warn" : undefined} hint={t("crm.newHint", { count: enquiries.filter((e) => e.stage === "new").length })} />
        <StatTile label={t("crm.won")} value={enquiries.filter((e) => e.stage === "won").length} tone="good" />
        <StatTile label={t("crm.withProjects")} value={customers.filter((c) => projects.some((p) => p.customerId === c.id)).length} />
      </Tiles>
      <Two>
        <Panel id="crm-stages" title={t("crm.stages")}>
          {ENQUIRY_STAGES.map((s) => (
            <ShareBar key={s} label={tc(`enq.stage.${s}`)} value={enquiries.filter((e) => e.stage === s).length} total={enquiries.length} text={String(enquiries.filter((e) => e.stage === s).length)} className={s === "won" ? "bg-success" : s === "lost" ? "bg-destructive" : "bg-primary"} />
          ))}
        </Panel>
        <Panel id="crm-kinds" title={t("crm.kinds")}>
          {kinds.map((k) => (
            <ShareBar key={k} label={tc(`kind.${k}`)} value={customers.filter((c) => c.kind === k).length} total={customers.length} text={String(customers.filter((c) => c.kind === k).length)} />
          ))}
        </Panel>
      </Two>
      <Panel id="crm-new" title={t("crm.latest")}>
        <Rows none={t("none")}>
          {open.map((e) => (
            <DataRow key={e.id} to={`/crm/enquiries/${e.id}`} title={e.title} meta={e.name} />
          ))}
        </Rows>
      </Panel>
    </>
  );
}

function Quotes() {
  const { t } = useTranslation("overviews");
  const { t: tp } = useTranslation("projects");
  const { price: money } = useFormat();
  const { projects } = useDb();
  const statuses = ["quoting", "sent", "accepted", "building", "invoiced", "declined"] as const;
  const worth = (status: string) =>
    projects
      .filter((p) => p.status === status)
      .reduce((sum, p) => {
        const q = latestQuote(p);
        return sum + (q ? quoteTotal(q) : 0);
      }, 0);
  const answered = projects.filter((p) => p.status === "accepted" || p.status === "building" || p.status === "invoiced" || p.status === "declined").length;
  const won = projects.filter((p) => p.status === "accepted" || p.status === "building" || p.status === "invoiced").length;
  const toCheck = projects.filter((p) => linesToCheck(p) > 0);
  return (
    <>
      <Tiles>
        <StatTile label={t("quotes.projects")} value={projects.length} />
        <StatTile label={t("quotes.waiting")} value={projects.filter((p) => p.status === "sent").length} hint={money(worth("sent"))} tone="warn" />
        <StatTile label={t("quotes.won")} value={won} hint={money(worth("accepted") + worth("building") + worth("invoiced"))} tone="good" />
        <StatTile label={t("quotes.rate")} value={answered ? `${Math.round((won / answered) * 100)} %` : "–"} hint={t("quotes.rateHint")} />
      </Tiles>
      <Two>
        <Panel id="q-status" title={t("quotes.byStatus")}>
          {statuses.map((s) => (
            <ShareBar key={s} label={tp(`status.${s}`)} value={projects.filter((p) => p.status === s).length} total={projects.length} text={`${projects.filter((p) => p.status === s).length} · ${money(worth(s))}`} className={s === "declined" ? "bg-destructive" : s === "invoiced" || s === "accepted" || s === "building" ? "bg-success" : "bg-primary"} />
          ))}
        </Panel>
        <Panel id="q-check" title={t("quotes.toCheck")}>
          <Rows none={t("none")}>
            {toCheck.map((p) => (
              <DataRow key={p.id} to={`/quotes/projects/${p.id}/review`} marked title={p.name} meta={t("quotes.lines", { count: linesToCheck(p) })} />
            ))}
          </Rows>
        </Panel>
      </Two>
    </>
  );
}

function Construction() {
  const { t } = useTranslation("overviews");
  const { t: tc } = useTranslation("construction");
  const { moneyOf, canSee } = useFormat();
  const money = moneyOf("construction.deliveries.amounts");
  const state = useConstruction();
  const { sites, defects, deliveries } = state;
  const open = defects.filter((d) => d.status !== "confirmed");
  const unpaid = deliveries.filter((d) => !d.paidOn);
  const rows = sites
    .map((s) => ({ s, b: siteBalance(state, s) }))
    .filter((r) => r.b.incomeTotal > 0 || r.b.expenseTotal > 0)
    .map((r) => ({ label: r.s.name.split(",")[0] ?? r.s.name, values: { in: r.b.incomeTotal, out: r.b.expenseTotal } }));
  return (
    <>
      <Tiles>
        <StatTile label={t("construction.inProgress")} value={sites.filter((s) => s.status === "inProgress").length} />
        <StatTile label={t("construction.handover")} value={sites.filter((s) => s.status === "handover").length} tone="warn" />
        <StatTile label={t("construction.defects")} value={open.length} tone={open.some((d) => d.severity === "critical") ? "bad" : undefined} />
        {canSee("construction.deliveries.amounts") && <StatTile label={t("construction.unpaid")} value={money(unpaid.reduce((s, d) => s + d.amount, 0))} hint={t("construction.unpaidHint", { count: unpaid.length })} />}
      </Tiles>
      <Panel id="c-result" title={t("construction.result")}>
        <BarChart title={t("construction.result")} rows={rows} format={money} series={[{ key: "in", label: tc("sites.money.income"), className: "bg-chart-1" }, { key: "out", label: tc("sites.money.expense"), className: "bg-chart-2" }]} />
      </Panel>
      <Two>
        <Panel id="c-stage" title={t("construction.byStage")}>
          {(["todo", "inProgress", "handover", "closed"] as const).map((s) => (
            <ShareBar key={s} label={tc(`siteStatus.${s}`)} value={sites.filter((x) => x.status === s).length} total={sites.length} text={String(sites.filter((x) => x.status === s).length)} />
          ))}
        </Panel>
        <Panel id="c-defects" title={t("construction.bySeverity")}>
          {(["minor", "major", "critical"] as const).map((s) => (
            <ShareBar key={s} label={tc(`severity.${s}`)} value={open.filter((d) => d.severity === s).length} total={open.length} text={String(open.filter((d) => d.severity === s).length)} className={s === "critical" ? "bg-destructive" : s === "major" ? "bg-mark" : "bg-primary"} />
          ))}
        </Panel>
      </Two>
    </>
  );
}

function Schedule() {
  const { t, i18n } = useTranslation("overviews");
  const { steps } = useSchedule();
  const monday = weekStart(today());
  const weeks = Array.from({ length: 10 }, (_, i) => addDays(monday, i * 7));
  const rows = weeks.map((from) => ({
    label: new Intl.DateTimeFormat(i18n.language, { day: "numeric", month: "numeric" }).format(new Date(`${from}T12:00:00`)),
    values: { people: new Set(steps.filter((s) => s.startOn < addDays(from, 7) && s.endOn >= from).flatMap((s) => s.workers.map((w) => w.id))).size, steps: steps.filter((s) => s.startOn < addDays(from, 7) && s.endOn >= from).length },
  }));
  // A person in two steps of different sites on the same days is a clash the planner should show.
  const clashes: { name: string; a: string; b: string }[] = [];
  for (const [i, a] of steps.entries())
    for (const b of steps.slice(i + 1))
      if (a.site.id !== b.site.id && a.startOn <= b.endOn && b.startOn <= a.endOn)
        for (const w of a.workers) if (b.workers.some((x) => x.id === w.id)) clashes.push({ name: w.name, a: a.site.name, b: b.site.name });
  const people = new Set(steps.filter((s) => s.startOn <= today() && s.endOn >= today()).flatMap((s) => s.workers.map((w) => w.id)));
  return (
    <>
      <Tiles>
        <StatTile label={t("schedule.today")} value={steps.filter((s) => s.startOn <= today() && s.endOn >= today()).length} />
        <StatTile label={t("schedule.sites")} value={new Set(steps.filter((s) => s.endOn >= today()).map((s) => s.site.id)).size} />
        <StatTile label={t("schedule.people")} value={people.size} />
        <StatTile label={t("schedule.clashes")} value={clashes.length} tone={clashes.length > 0 ? "warn" : "good"} />
      </Tiles>
      <Panel id="s-load" title={t("schedule.load")}>
        <BarChart title={t("schedule.load")} rows={rows} format={(v) => String(v)} series={[{ key: "steps", label: t("schedule.steps"), className: "bg-chart-1" }, { key: "people", label: t("schedule.peopleBooked"), className: "bg-chart-2" }]} />
      </Panel>
      <Panel id="s-clash" title={t("schedule.clashesTitle")}>
        <Rows none={t("none")}>
          {clashes.map((c, i) => (
            <DataRow key={i} marked title={c.name} meta={`${c.a} / ${c.b}`} />
          ))}
        </Rows>
        <Link to="/schedule/planner" className={linkClass}>
          {t("schedule.open")}
        </Link>
      </Panel>
    </>
  );
}

function Hrm() {
  const { t, i18n } = useTranslation("overviews");
  const { t: th } = useTranslation("hrm");
  const { number, canSee } = useFormat();
  const { workers, hours } = useHrm();
  const monday = weekStart(today());
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(monday, (i - 7) * 7));
  const kinds = ["employee", "subcontractor", "student"] as const;
  const rows = weeks.map((from) => ({
    label: new Intl.DateTimeFormat(i18n.language, { day: "numeric", month: "numeric" }).format(new Date(`${from}T12:00:00`)),
    values: Object.fromEntries(kinds.map((k) => [k, hours.filter((h) => inRange(h.date, from, addDays(from, 7)) && workers.find((w) => w.id === h.workerId)?.kind === k).reduce((s, h) => s + h.hours, 0)])),
  }));
  const watch = !canSee("hrm.employees.documents") ? [] : workers.flatMap((w) => w.expiries.filter((e) => stateOf(e) !== "ok").map((e) => ({ w, e }))).sort((a, b) => a.e.on.localeCompare(b.e.on));
  const thisWeek = hours.filter((h) => inRange(h.date, monday, addDays(monday, 7))).reduce((s, h) => s + h.hours, 0);
  return (
    <>
      <Tiles>
        {kinds.map((k) => (
          <StatTile key={k} label={th(`${k}.title`)} value={workers.filter((w) => w.kind === k && w.active).length} />
        ))}
        <StatTile label={t("hrm.thisWeek")} value={`${number(thisWeek)} h`} />
      </Tiles>
      <Panel id="h-weeks" title={t("hrm.weeks")}>
        <BarChart title={t("hrm.weeks")} rows={rows} format={(v) => `${number(v)} h`} series={kinds.map((k, i) => ({ key: k, label: th(`${k}.title`), className: ["bg-chart-1", "bg-chart-2", "bg-chart-3"][i]! }))} />
      </Panel>
      <Panel id="h-expiry" title={t("hrm.expiring")}>
        <Rows none={t("none")}>
          {watch.map(({ w, e }) => (
            <DataRow key={e.id} to={`/hrm/${w.kind === "employee" ? "employees" : w.kind === "subcontractor" ? "subcontractors" : "students"}/${w.id}`} title={w.name} body={<ExpiryLine expiry={e} name={th(`expiry.${e.kind as "workVisa"}`)} />} />
          ))}
        </Rows>
      </Panel>
    </>
  );
}

function Assets() {
  const { t } = useTranslation("overviews");
  const { t: ta } = useTranslation("assets");
  const { assets } = useAssets();
  const dated = assets.flatMap((a) => a.expiries.map((e) => ({ a, e })));
  const count = (s: ReturnType<typeof stateOf>) => dated.filter(({ e }) => stateOf(e) === s).length;
  const watch = dated.filter(({ e }) => stateOf(e) !== "ok").sort((x, y) => x.e.on.localeCompare(y.e.on));
  const onSites = new Map<string, number>();
  for (const a of assets) if (a.site) onSites.set(a.site.name, (onSites.get(a.site.name) ?? 0) + 1);
  return (
    <>
      <Tiles>
        <StatTile label={t("assets.fleet")} value={assets.filter((a) => a.kind !== "tool").length} />
        <StatTile label={t("assets.tools")} value={assets.filter((a) => a.kind === "tool").length} />
        <StatTile label={t("assets.onSites")} value={assets.filter((a) => a.site).length} hint={t("assets.inYard", { count: assets.filter((a) => !a.site).length })} />
        <StatTile label={t("assets.dueDates")} value={watch.length} tone={watch.some(({ e }) => stateOf(e) === "expired") ? "bad" : watch.length > 0 ? "warn" : "good"} />
      </Tiles>
      <Two>
        <Panel id="a-state" title={t("assets.states")}>
          {(["ok", "due", "expired"] as const).map((s) => (
            <ShareBar key={s} label={t(`assets.state.${s}`)} value={count(s)} total={dated.length} text={String(count(s))} className={s === "expired" ? "bg-destructive" : s === "due" ? "bg-mark" : "bg-success"} />
          ))}
        </Panel>
        <Panel id="a-sites" title={t("assets.where")}>
          {[...onSites].map(([name, n]) => (
            <ShareBar key={name} label={name} value={n} total={assets.length} text={String(n)} />
          ))}
          {onSites.size === 0 && <p className="text-muted-foreground">{t("none")}</p>}
        </Panel>
      </Two>
      <Panel id="a-watch" title={t("assets.watch")}>
        <Rows none={t("none")}>
          {watch.map(({ a, e }) => (
            <DataRow key={e.id} to={`/assets/${a.kind === "tool" ? "tools" : "fleet"}/${a.id}`} title={a.name} body={<ExpiryLine expiry={e as Expiry} name={ta(`expires.${e.kind as "registration"}`)} />} />
          ))}
        </Rows>
      </Panel>
    </>
  );
}

function Finance() {
  const { t, i18n } = useTranslation("overviews");
  const { t: tf } = useTranslation("finance");
  const { moneyOf, canSee } = useFormat();
  const money = moneyOf("finance.invoices.amounts");
  const cashMoney = moneyOf("finance.cashflow.amounts");
  const finance = useFinance();
  const all = movements(finance);
  const month = rangeOf("month", today());
  const sum = (d: "in" | "out", from: string, to: string) => all.filter((m) => m.direction === d && inRange(m.date, from, to)).reduce((s, m) => s + m.net, 0);
  const rows = stepsOf("year", today(), i18n.language).map((s) => ({ label: s.label, values: { in: sum("in", s.from, s.to), out: sum("out", s.from, s.to) } }));
  const income = sum("in", month.from, month.to);
  const expense = sum("out", month.from, month.to);
  const overdue = finance.invoices.filter(isOverdue);
  const byStatus = (s: string) => finance.invoices.filter((i) => i.status === s && !isOverdue(i)).length;
  return (
    <>
      <Tiles>
        {canSee("finance.invoices.amounts") && <StatTile label={t("finance.owed")} value={money(receivables(finance))} tone={overdue.length > 0 ? "warn" : undefined} hint={t("finance.overdue", { count: overdue.length })} />}
        {canSee("finance.cashflow.amounts") && <>
        <StatTile label={t("finance.income")} value={cashMoney(income)} hint={t("finance.thisMonth")} />
        <StatTile label={t("finance.expense")} value={cashMoney(expense)} hint={t("finance.thisMonth")} />
        <StatTile label={t("finance.result")} value={`${income - expense > 0 ? "+" : ""}${cashMoney(income - expense)}`} tone={income - expense >= 0 ? "good" : "warn"} hint={t("finance.thisMonth")} />
        </>}
      </Tiles>
      {canSee("finance.cashflow.amounts") && <Panel id="f-year" title={t("finance.year")} action={<Link to="/finance/cashflow" className={linkClass}>{t("finance.details")}</Link>}>
        <BarChart title={t("finance.year")} rows={rows} format={money} series={[{ key: "in", label: tf("cash.income"), className: "bg-chart-1" }, { key: "out", label: tf("cash.expense"), className: "bg-chart-2" }]} />
      </Panel>}
      <Panel id="f-invoices" title={t("finance.invoices")}>
        {(["draft", "sent", "paid"] as const).map((s) => (
          <ShareBar key={s} label={tf(`status.${s}`)} value={byStatus(s)} total={finance.invoices.length} text={String(byStatus(s))} className={s === "paid" ? "bg-success" : "bg-primary"} />
        ))}
        <ShareBar label={t("finance.overdueLabel")} value={overdue.length} total={finance.invoices.length} text={String(overdue.length)} className="bg-destructive" />
      </Panel>
    </>
  );
}

const BODY: Record<OverviewModule, ReactNode> = { crm: <Crm />, quotes: <Quotes />, construction: <Construction />, schedule: <Schedule />, hrm: <Hrm />, assets: <Assets />, finance: <Finance /> };

// One page per module with its numbers at a glance: a few figures, a chart or two, and the list of what needs a look. It is
// the first place of each module in the menu. It reads the module's own data and, where the figures cross modules (the
// hours of people against the plan), the other module's public queries, as every page composes.
export function ModuleOverviewPage({ module }: { module: OverviewModule }) {
  const { t } = useTranslation("overviews");
  const { t: tc } = useTranslation("common");
  return (
    <div className="space-y-6">
      <EntityPageHeader icon={ICON[module]} title={t("title", { module: tc(`nav.section.${module}`) })} description={t(`${module}.description`)} />
      {BODY[module]}
    </div>
  );
}
