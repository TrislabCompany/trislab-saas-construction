import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { GLink as Link } from "@/components/gated";
import { useTranslation } from "react-i18next";
import { ArrowDownLeft, ArrowUpRight, TrendingUp } from "lucide-react";
import { Badge } from "@trislabcompany/framework-ui";
import { Panel, StatTile, BarChart } from "@/components/charts";
import { NativeSelect } from "@/components/controls";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState } from "@/components/list-kit";
import { PeriodBar } from "@/components/period-bar";
import { useFormat } from "@/hooks/use-format";
import { inRange, rangeOf, stepsOf, type Period } from "@/lib/periods";
import { movements, useFinance } from "@/mocks/finance";
import { today } from "@/mocks/util";
import { DataTable } from "@/components/data-table";

// Income and expenses of the firm over a year, a quarter, a month or a week. Income is an invoice that is paid, an
// expense is a delivery note that is paid; both are the net amount, without VAT. Finance holds the paid invoices
// itself and the paid delivery notes as the expenses Construction told it of (the event `delivery.paid`).
export function CashflowPage() {
  const { t, i18n } = useTranslation("finance");
  const { moneyOf, date } = useFormat();
  const money = moneyOf("finance.cashflow.amounts");
  const finance = useFinance();
  const [params, setParams] = useSearchParams();
  const [period, setPeriod] = useState<Period>("month");
  const [anchor, setAnchor] = useState(today());
  const site = params.get("site") ?? "all";

  const all = useMemo(() => movements(finance), [finance]);
  const sites = useMemo(() => {
    const seen = new Map<string, string>();
    for (const e of finance.expenses) seen.set(e.site.id, e.site.name);
    for (const i of finance.invoices) seen.set(i.quote.projectId, i.quote.projectName);
    return [...seen].map(([id, name]) => ({ id, name }));
  }, [finance]);
  const { from, to } = rangeOf(period, anchor);
  const inSpan = all.filter((m) => inRange(m.date, from, to) && (site === "all" || m.siteId === site));
  const sum = (direction: "in" | "out", rows = inSpan) => rows.filter((m) => m.direction === direction).reduce((s, m) => s + m.net, 0);
  const income = sum("in");
  const expense = sum("out");
  const result = income - expense;

  const rows = stepsOf(period, anchor, i18n.language).map((s) => {
    const within = inSpan.filter((m) => inRange(m.date, s.from, s.to));
    return { label: s.label, values: { in: sum("in", within), out: sum("out", within) } };
  });

  const perSite = sites
    .map((s) => {
      const own = all.filter((m) => inRange(m.date, from, to) && m.siteId === s.id);
      return { ...s, income: sum("in", own), expense: sum("out", own) };
    })
    .filter((s) => s.income > 0 || s.expense > 0)
    .sort((a, b) => b.income - b.expense - (a.income - a.expense));

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={TrendingUp} title={t("cash.title")} description={t("cash.description")} />

      <div className="flex flex-wrap items-end gap-4">
        <PeriodBar period={period} anchor={anchor} onPeriod={setPeriod} onAnchor={setAnchor} />
        <NativeSelect aria-label={t("cash.site")} value={site} onChange={(e) => (e.target.value === "all" ? setParams({}) : setParams({ site: e.target.value }))} className="w-full sm:w-auto sm:max-w-72">
          <option value="all">{t("cash.allSites")}</option>
          {sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </NativeSelect>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label={t("cash.income")} value={money(income)} hint={t("cash.incomeHint")} />
        <StatTile label={t("cash.expense")} value={money(expense)} hint={t("cash.expenseHint")} />
        <StatTile label={t("cash.result")} value={`${result > 0 ? "+" : ""}${money(result)}`} hint={result >= 0 ? t("cash.resultGood") : t("cash.resultBad")} tone={result >= 0 ? "good" : "warn"} />
      </div>

      <Panel id="cash-chart" title={t("cash.chart")}>
        <BarChart
          title={t("cash.chart")}
          rows={rows}
          format={money}
          series={[
            { key: "in", label: t("cash.income"), className: "bg-chart-1" },
            { key: "out", label: t("cash.expense"), className: "bg-chart-2" },
          ]}
        />
      </Panel>

      {site === "all" && (
        <Panel id="cash-sites" title={t("cash.bySite")}>
          {perSite.length === 0 ? (
            <p className="text-muted-foreground">{t("cash.noMovements")}</p>
          ) : (
            <DataTable
              caption={t("cash.bySite")}
              rows={perSite}
              rowKey={(s) => s.id}
              resetKey={`${from}${to}`}
              columns={[
                { key: "site", header: t("cash.site"), sortBy: (s) => s.name, cell: (s) => <Link plain to={`/construction/sites/${s.id}`} className="text-link">{s.name}</Link> },
                { key: "income", header: t("cash.income"), numeric: true, sortBy: (s) => s.income, cell: (s) => money(s.income) },
                { key: "expense", header: t("cash.expense"), numeric: true, sortBy: (s) => s.expense, cell: (s) => money(s.expense) },
                { key: "result", header: t("cash.result"), numeric: true, strong: true, sortBy: (s) => s.income - s.expense, cell: (s) => money(s.income - s.expense) },
              ]}
            />
          )}
        </Panel>
      )}

      <section aria-labelledby="cash-moves" className="space-y-3">
        <h2 id="cash-moves" className="font-display text-2xl font-semibold">{t("cash.movements")}</h2>
        {inSpan.length === 0 ? (
          <EmptyState title={t("cash.empty.title")} hint={t("cash.empty.hint")} />
        ) : (
          <DataList>
            {inSpan.map((m) => (
              <DataRow
                key={m.id}
                to={m.to}
                title={`${m.title} · ${m.party}`}
                meta={`${date(m.date)}${m.siteId ? ` · ${sites.find((s) => s.id === m.siteId)?.name ?? ""}` : ""}`}
                badge={
                  <Badge variant={m.direction === "in" ? "success" : "outline"} className="gap-1">
                    {m.direction === "in" ? <ArrowDownLeft className="size-3.5" aria-hidden="true" /> : <ArrowUpRight className="size-3.5" aria-hidden="true" />}
                    {t(m.direction === "in" ? "cash.in" : "cash.out")}
                  </Badge>
                }
                aside={`${m.direction === "in" ? "+" : "−"}${money(m.net)}`}
              />
            ))}
          </DataList>
        )}
      </section>
    </div>
  );
}
