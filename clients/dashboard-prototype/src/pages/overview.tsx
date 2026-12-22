import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LayoutDashboard } from "lucide-react";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow } from "@/components/list-kit";
import { useFormat } from "@/hooks/use-format";
import { firstToWatch } from "@/lib/expiry";
import { slugOf } from "@/pages/hrm/kinds";
import { useAssets } from "@/mocks/assets";
import { useConstruction } from "@/mocks/construction";
import { isOverdue, receivables, useFinance } from "@/mocks/finance";
import { useHrm } from "@/mocks/hrm";
import { useSchedule } from "@/mocks/schedule";
import { linesToCheck, useDb } from "@/mocks/store";
import { addDays, today, weekStart } from "@/mocks/util";

function Tile({ to, value, label }: { to: string; value: ReactNode; label: string }) {
  return (
    <Link to={to} className="block min-h-[var(--control-h)] rounded-md border border-border-strong bg-card p-4 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
      <span className="block font-display text-3xl font-semibold tabular-nums">{value}</span>
      <span className="block text-base text-muted-foreground">{label}</span>
    </Link>
  );
}

// The owner's dashboard: one number from each module, each a link to the page behind it, and what needs a look today. It
// composes the modules' own queries and holds no data of its own.
export function OverviewPage() {
  const { t } = useTranslation("overview");
  const { money, number, date } = useFormat();
  const { projects } = useDb();
  const { sites, defects } = useConstruction();
  const hrm = useHrm();
  const finance = useFinance();
  const { assets } = useAssets();
  const { steps } = useSchedule();

  const week = weekStart(today());
  const hoursThisWeek = hrm.hours.filter((h) => h.date >= week && h.date < addDays(week, 7)).reduce((sum, h) => sum + h.hours, 0);
  const openDefects = defects.filter((d) => d.status !== "confirmed");
  const expiring = assets.filter((a) => firstToWatch(a.expiries) !== null);
  const peopleToWatch = hrm.workers.filter((w) => w.active && firstToWatch(w.expiries) !== null);
  const todaySteps = steps.filter((s) => s.startOn <= today() && s.endOn >= today());
  const toCheck = projects.filter((p) => linesToCheck(p) > 0);
  const overdue = finance.invoices.filter(isOverdue);

  return (
    <div className="space-y-8">
      <EntityPageHeader icon={LayoutDashboard} title={t("title")} description={t("description")} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile to="/quotes/projects" value={projects.filter((p) => p.status === "sent").length} label={t("tile.waiting")} />
        <Tile to="/construction/sites" value={sites.filter((s) => s.status === "inProgress").length} label={t("tile.sites")} />
        <Tile to="/hrm/hours" value={`${number(hoursThisWeek)} h`} label={t("tile.hours")} />
        <Tile to="/construction/defects" value={openDefects.length} label={t("tile.defects")} />
        <Tile to="/finance/invoices" value={money(receivables(finance))} label={t("tile.owed")} />
        <Tile to="/assets/fleet" value={expiring.length} label={t("tile.expiring")} />
        <Tile to="/schedule/planner" value={todaySteps.length} label={t("tile.steps")} />
        <Tile to="/construction/sites" value={sites.filter((s) => s.status === "handover").length} label={t("tile.handover")} />
      </div>

      <section aria-labelledby="attention" className="space-y-2">
        <h2 id="attention" className="font-display text-xl font-semibold">
          {t("attention.title")}
        </h2>
        {toCheck.length + overdue.length + expiring.length + peopleToWatch.length + openDefects.filter((d) => d.severity === "critical").length === 0 ? (
          <p className="text-muted-foreground">{t("attention.none")}</p>
        ) : (
          <DataList>
            {toCheck.map((p) => (
              <DataRow key={p.id} to={`/quotes/projects/${p.id}/review`} title={t("attention.check", { count: linesToCheck(p) })} meta={p.name} marked />
            ))}
            {overdue.map((i) => (
              <DataRow key={i.id} to={`/finance/invoices/${i.id}`} title={t("attention.overdue", { number: i.number })} meta={`${i.customer?.name ?? ""} · ${date(i.dueOn)}`} marked />
            ))}
            {openDefects
              .filter((d) => d.severity === "critical")
              .map((d) => (
                <DataRow key={d.id} to={`/construction/defects/${d.id}`} title={d.title} meta={t("attention.critical")} marked />
              ))}
            {expiring.map((a) => {
              const next = firstToWatch(a.expiries);
              return <DataRow key={a.id} to={`/assets/${a.kind === "tool" ? "tools" : "fleet"}/${a.id}`} title={a.name} meta={next ? t("attention.expires", { date: date(next.on) }) : ""} marked />;
            })}
            {peopleToWatch.map((w) => {
              const next = firstToWatch(w.expiries);
              return <DataRow key={w.id} to={`/hrm/${slugOf(w.kind)}/${w.id}`} title={w.name} meta={next ? t("attention.expires", { date: date(next.on) }) : ""} marked />;
            })}
          </DataList>
        )}
      </section>
    </div>
  );
}
