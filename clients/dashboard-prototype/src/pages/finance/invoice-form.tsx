import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { FieldError, FormPage, SelectField, TextField } from "@/components/form-kit";
import { NumberInput } from "@/components/number-input";
import { Field } from "@/components/list";
import { useFormat } from "@/hooks/use-format";
import { createInvoice, invoicedPercent, useFinance } from "@/mocks/finance";
import { settingNow } from "@/mocks/settings";
import { addDays, today } from "@/mocks/util";

// A new invoice for an accepted quote: how much of it to ask for (an advance, an interim invoice, the rest), the day it is
// issued and the day it is due. Finance knows the quote only by its project, its amounts and its customer.
export function InvoiceFormPage() {
  const { t } = useTranslation("finance");
  const { moneyOf } = useFormat();
  const money = moneyOf("finance.invoices.amounts");
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const finance = useFinance();
  const [form, setForm] = useState({ projectId: params.get("project") ?? finance.billable[0]?.quote.projectId ?? "", percent: Number(settingNow("finance", "invoiceFirstPercent")), issuedOn: today(), dueOn: addDays(today(), Number(settingNow("finance", "invoiceDueDays"))) });
  const billable = finance.billable.find((b) => b.quote.projectId === form.projectId);
  const left = billable ? 100 - invoicedPercent(finance, billable.quote.projectId) : 0;
  const bad = { percent: form.percent <= 0 || form.percent > left, dates: form.dueOn < form.issuedOn };
  const [tried, setTried] = useState(false);

  return (
    <FormPage
      title={t("form.title")}
      description={t("form.hint")}
      backTo="/finance/invoices"
      backLabel={t("title")}
      submitLabel={t("form.save")}
      onSubmit={() => {
        setTried(true);
        if (!billable || bad.percent || bad.dates) return false;
        const id = createInvoice(form);
        if (!id) return false;
        toast.success(t("form.created"));
        void navigate(`/finance/invoices/${id}`);
      }}
    >
      <SelectField label={t("form.quote")} required value={form.projectId} onChange={(projectId) => setForm({ ...form, projectId })} options={finance.billable.map((b) => ({ id: b.quote.projectId, label: b.customer ? `${b.quote.projectName}, ${b.customer.name}` : b.quote.projectName }))} />
      {billable && <p className="text-base text-muted-foreground">{t("form.quoteTotal", { amount: money(billable.quote.total), left })}</p>}
      <Field id="percent" label={t("form.percent")} hint={t("form.percentHint")}>
        <NumberInput value={form.percent} label={t("form.percent")} onCommit={(percent) => setForm((f) => ({ ...f, percent }))} className="text-left" />
        {tried && bad.percent && <FieldError>{t("form.percentBad", { left })}</FieldError>}
      </Field>
      {billable && form.percent > 0 && <p className="text-lg font-medium">{t("form.amount", { amount: money((billable.quote.total * Math.min(form.percent, 100)) / 100) })}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={t("form.issuedOn")} type="date" value={form.issuedOn} onChange={(issuedOn) => setForm({ ...form, issuedOn })} />
        <TextField label={t("form.dueOn")} type="date" value={form.dueOn} onChange={(dueOn) => setForm({ ...form, dueOn })} error={tried && bad.dates && t("form.datesBad")} />
      </div>
    </FormPage>
  );
}
