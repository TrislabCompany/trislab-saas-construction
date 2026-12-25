import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Plus, Receipt } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState, ListToolbar } from "@/components/list-kit";
import { useFormat } from "@/hooks/use-format";
import { invoicedPercent, invoiceTotal, isOverdue, receivables, useFinance, type InvoiceStatus } from "@/mocks/finance";

type Filter = "all" | InvoiceStatus;
const FILTERS: Filter[] = ["all", "draft", "sent", "paid"];

export function InvoicesPage() {
  const { t } = useTranslation("finance");
  const { moneyOf, date } = useFormat();
  const money = moneyOf("finance.invoices.amounts");
  const finance = useFinance();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return finance.invoices.filter((i) => (filter === "all" || i.status === filter) && (needle === "" || `${i.number} ${i.customer?.name ?? ""} ${i.quote.projectName}`.toLowerCase().includes(needle)));
  }, [finance.invoices, query, filter]);
  const toInvoice = finance.billable.filter((b) => invoicedPercent(finance, b.quote.projectId) < 100);

  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to="/finance/invoices/new">
        <Plus aria-hidden="true" />
        {t("new")}
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={Receipt} title={t("title")} description={t("owed", { amount: money(receivables(finance)) })}>
        {add}
      </EntityPageHeader>

      {toInvoice.length > 0 && (
        <section aria-labelledby="ready" className="space-y-2">
          <h2 id="ready" className="font-display text-xl font-semibold">
            {t("ready.title")}
          </h2>
          <DataList>
            {toInvoice.map((b) => (
              <DataRow
                key={b.quote.projectId}
                to={`/finance/invoices/new?project=${b.quote.projectId}`}
                title={b.quote.projectName}
                meta={`${b.customer?.name ?? ""} · ${t("ready.left", { percent: 100 - invoicedPercent(finance, b.quote.projectId) })}`}
                aside={money(b.quote.total)}
              />
            ))}
          </DataList>
        </section>
      )}

      <ListToolbar
        search={{ value: query, onChange: setQuery, label: t("search.label"), placeholder: t("search.placeholder") }}
        filter={{ value: filter, onChange: (v) => setFilter(v as Filter), label: t("filter.label"), options: FILTERS.map((f) => ({ id: f, label: f === "all" ? t("filter.all") : t(`status.${f}`) })) }}
      />
      {finance.invoices.length === 0 ? (
        <EmptyState title={t("empty.title")} hint={t("empty.hint")} action={add} />
      ) : visible.length === 0 ? (
        <EmptyState title={t("noResults.title")} hint={t("noResults.hint")} />
      ) : (
        <DataList>
          {visible.map((i) => (
            <DataRow
              key={i.id}
              to={`/finance/invoices/${i.id}`}
              title={i.number}
              badge={<Badge variant={i.status === "paid" ? "success" : i.status === "sent" ? "info" : "outline"}>{t(`status.${i.status}`)}</Badge>}
              meta={`${i.customer?.name ?? ""} · ${i.quote.projectName} · ${t("percent", { percent: i.percent })}`}
              marked={isOverdue(i)}
              body={<span className="text-sm text-muted-foreground">{isOverdue(i) ? t("overdue", { date: date(i.dueOn) }) : t("due", { date: date(i.dueOn) })}</span>}
              aside={<span className="font-display text-xl font-semibold">{money(invoiceTotal(i))}</span>}
            />
          ))}
        </DataList>
      )}
    </div>
  );
}
