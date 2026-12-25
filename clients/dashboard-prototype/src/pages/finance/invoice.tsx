import { useParams } from "react-router-dom";
import { GLink as Link } from "@/components/gated";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowLeft, CircleCheck, Send } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { Fact } from "@/components/form-kit";
import { useFormat } from "@/hooks/use-format";
import { invoiceById, invoiceNet, invoiceTotal, isOverdue, setInvoiceStatus, useFinance } from "@/mocks/finance";
import { NotFoundPage } from "@/pages/not-found";

export function InvoicePage() {
  const { t } = useTranslation("finance");
  const { moneyOf, date } = useFormat();
  const money = moneyOf("finance.invoices.amounts");
  const { invoiceId } = useParams();
  const finance = useFinance();
  const invoice = invoiceById(finance, invoiceId);
  if (!invoice) return <NotFoundPage />;
  const vat = invoiceTotal(invoice) - invoiceNet(invoice);

  return (
    <div className="w-full max-w-2xl space-y-6">
      <div className="space-y-3">
        <Link to="/finance/invoices" className="inline-flex min-h-[var(--control-h)] items-center gap-2 text-base font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-5" aria-hidden="true" />
          {t("title")}
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-semibold leading-tight">{t("detail.title", { number: invoice.number })}</h1>
          <Badge variant={invoice.status === "paid" ? "success" : invoice.status === "sent" ? "info" : "outline"}>{t(`status.${invoice.status}`)}</Badge>
          {isOverdue(invoice) && <Badge variant="danger">{t("detail.overdue")}</Badge>}
        </div>
      </div>
      <dl className="grid gap-4 sm:grid-cols-2">
        <Fact label={t("detail.customer")}>
          {invoice.customer ? (
            <Link plain to={`/crm/customers/${invoice.customer.id}`} className="text-primary-text hover:underline">
              {invoice.customer.name}
            </Link>
          ) : (
            "–"
          )}
        </Fact>
        <Fact label={t("detail.project")}>
          <Link plain to={`/quotes/projects/${invoice.quote.projectId}`} className="text-primary-text hover:underline">
            {invoice.quote.projectName}
          </Link>
        </Fact>
        <Fact label={t("form.issuedOn")}>{date(invoice.issuedOn)}</Fact>
        <Fact label={t("form.dueOn")}>{date(invoice.dueOn)}</Fact>
      </dl>
      <table className="w-full text-base">
        <tbody className="zebra divide-y divide-border">
          <tr>
            <th scope="row" className="py-2 text-left font-normal text-muted-foreground">
              {invoice.extra ? t("detail.extra", { name: invoice.extra }) : t("detail.share", { percent: invoice.percent, version: invoice.quote.version })}
            </th>
            <td className="py-2 text-right tabular-nums">{money(invoiceNet(invoice))}</td>
          </tr>
          <tr>
            <th scope="row" className="py-2 text-left font-normal text-muted-foreground">
              {t("detail.vat")}
            </th>
            <td className="py-2 text-right tabular-nums">{money(vat)}</td>
          </tr>
          <tr>
            <th scope="row" className="py-3 text-left font-display text-xl font-semibold">
              {t("detail.total")}
            </th>
            <td className="py-3 text-right font-display text-xl font-semibold tabular-nums">{money(invoiceTotal(invoice))}</td>
          </tr>
        </tbody>
      </table>
      <div className="flex flex-wrap gap-3">
        {invoice.status === "draft" && (
          <Button
            className="min-h-[var(--control-h)] w-full sm:w-auto"
            onClick={() => {
              setInvoiceStatus(invoice.id, "sent");
              toast.success(t("detail.sentToast", { to: invoice.customer?.email ?? "" }));
            }}
          >
            <Send aria-hidden="true" />
            {t("detail.send")}
          </Button>
        )}
        {invoice.status === "sent" && (
          <Button
            className="min-h-[var(--control-h)] w-full sm:w-auto"
            onClick={() => {
              setInvoiceStatus(invoice.id, "paid");
              toast.success(t("detail.paidToast"));
            }}
          >
            <CircleCheck aria-hidden="true" />
            {t("detail.markPaid")}
          </Button>
        )}
      </div>
    </div>
  );
}
