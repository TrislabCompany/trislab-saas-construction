import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Download, Wallet } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { StatTile } from "@/components/charts";
import { EntityPageHeader } from "@/components/list";
import { EmptyState } from "@/components/list-kit";
import { NumberInput } from "@/components/number-input";
import { useFormat } from "@/hooks/use-format";
import { useCalendar, workDaysBetween } from "@/mocks/calendar";
import { useHrm } from "@/mocks/hrm";
import { setRate, useLeave } from "@/mocks/leave";
import { numberOf, useSettings } from "@/mocks/settings";
import { addDays, today } from "@/mocks/util";
import { slugOf } from "@/pages/hrm/kinds";
import { Pager } from "@/components/pager";
import { usePaged } from "@/lib/use-paged";

const monthOf = (date: string) => date.slice(0, 7);
const shiftMonth = (month: string, by: number) => {
  const d = new Date(`${month}-01T12:00:00`);
  d.setMonth(d.getMonth() + by);
  return monthOf(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`);
};

// What each person earns for a month, the gross figure the owner hands to the accountant: the hours worked at the person's
// hourly rate, plus the days of paid leave (annual, sick and study leave are paid at the hours of a working day that the
// setup of HRM says, eight by default; unpaid leave is not).
// The rate is changed here, in the table. It is an overview for the owner, not a pay slip.
export function PayrollPage() {
  const { t, i18n } = useTranslation("hrm");
  const { money, number } = useFormat();
  const { workers, hours } = useHrm();
  const leave = useLeave();
  const calendar = useCalendar();
  const hoursPerDay = numberOf(useSettings(), "hrm", "workdayHours");
  const [month, setMonth] = useState(monthOf(today()));
  const first = `${month}-01`;
  const last = addDays(`${shiftMonth(month, 1)}-01`, -1);

  const rows = workers
    .filter((w) => w.kind !== "subcontractor" && leave.rates[w.id] !== undefined)
    .map((w) => {
      const worked = hours.filter((h) => h.workerId === w.id && h.date >= first && h.date <= last).reduce((s, h) => s + h.hours, 0);
      const paidLeaveDays = leave.requests
        .filter((r) => r.workerId === w.id && r.status === "approved" && r.kind !== "unpaid" && r.to >= first && r.from <= last)
        .reduce((s, r) => s + workDaysBetween(calendar, r.from < first ? first : r.from, r.to > last ? last : r.to), 0);
      const rate = leave.rates[w.id] ?? 0;
      return { worker: w, worked, paidLeaveDays, rate, gross: worked * rate + paidLeaveDays * hoursPerDay * rate };
    });
  const paged = usePaged(rows, month);
  const total = rows.reduce((s, r) => s + r.gross, 0);
  const hoursTotal = rows.reduce((s, r) => s + r.worked, 0);
  const title = new Intl.DateTimeFormat(i18n.language, { month: "long", year: "numeric" }).format(new Date(`${first}T12:00:00`));

  const exportCsv = () => {
    const lines = [[t("pay.person"), t("pay.hours"), t("pay.leaveDays"), t("pay.rate"), t("pay.gross")].join(";"), ...rows.map((r) => [r.worker.name, r.worked, r.paidLeaveDays, r.rate, r.gross.toFixed(2)].join(";"))];
    const url = URL.createObjectURL(new Blob([`\uFEFF${lines.join("\n")}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `pay-${month}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(t("pay.exported", { month: title }));
  };

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={Wallet} title={t("pay.title")} description={t("pay.description")}>
        <Button variant="outline" className="min-h-[var(--control-h)] w-full sm:w-auto" onClick={exportCsv} disabled={rows.length === 0}>
          <Download aria-hidden="true" />
          {t("pay.export")}
        </Button>
      </EntityPageHeader>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="icon" className="size-[var(--control-h)]" aria-label={t("pay.previous")} onClick={() => setMonth(shiftMonth(month, -1))}>
          <ChevronLeft aria-hidden="true" />
        </Button>
        <h2 className="min-w-44 text-center font-display text-2xl font-semibold capitalize" aria-live="polite">
          {title}
        </h2>
        <Button variant="outline" size="icon" className="size-[var(--control-h)]" aria-label={t("pay.next")} onClick={() => setMonth(shiftMonth(month, 1))}>
          <ChevronRight aria-hidden="true" />
        </Button>
        <Button variant="ghost" className="min-h-[var(--control-h)]" onClick={() => setMonth(monthOf(today()))}>
          {t("pay.thisMonth")}
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatTile label={t("pay.total")} value={money(total)} />
        <StatTile label={t("pay.hours")} value={number(hoursTotal)} />
        <StatTile label={t("pay.people")} value={rows.length} />
      </div>

      {rows.length === 0 ? (
        <EmptyState title={t("pay.empty.title")} hint={t("pay.empty.hint")} />
      ) : (
        <div className="overflow-x-auto rounded-md border border-border bg-card">
          <table className="w-full min-w-[40rem] text-left text-base tabular-nums">
            <caption className="sr-only">{t("pay.title")}</caption>
            <thead>
              <tr className="border-b border-border-strong bg-surface-4 text-sm">
                <th scope="col" className="px-3 py-2 font-semibold">
                  {t("pay.person")}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">
                  {t("pay.hours")}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">
                  {t("pay.leaveDays")}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">
                  {t("pay.rate")}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">
                  {t("pay.gross")}
                </th>
              </tr>
            </thead>
            <tbody className="zebra">
              {paged.rows.map((r) => (
                <tr key={r.worker.id}>
                  <th scope="row" className="px-3 py-2 font-medium">
                    <Link to={`/hrm/${slugOf(r.worker.kind)}/${r.worker.id}`} className="hover:underline">
                      {r.worker.name}
                    </Link>
                  </th>
                  <td className="px-3 py-2 text-right">{number(r.worked)}</td>
                  <td className="px-3 py-2 text-right">{number(r.paidLeaveDays)}</td>
                  <td className="w-32 px-3 py-1 text-right">
                    <NumberInput value={r.rate} label={t("pay.rateOf", { name: r.worker.name })} onCommit={(v) => setRate(r.worker.id, Math.max(0, v))} className="text-right" />
                  </td>
                  <td className="px-3 py-2 text-right font-semibold">{money(r.gross)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-3 pb-3">
            <Pager {...paged.pager} />
          </div>
        </div>
      )}
    </div>
  );
}
