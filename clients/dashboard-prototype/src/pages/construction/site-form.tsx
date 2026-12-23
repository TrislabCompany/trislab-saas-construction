import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { GLink as Link } from "@/components/gated";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { FormPage, SelectField, TextField, useTried } from "@/components/form-kit";
import { SITE_STATUSES, saveSite, useConstruction, type SiteStatus } from "@/mocks/construction";
import { listCustomerRefs, useCrm } from "@/mocks/crm";
import { addDays, today } from "@/mocks/util";

// A construction site: where it is, whose it is (a customer of CRM, kept as a snapshot), when the work begins and ends,
// and the stage it is in. /construction/sites/new and /construction/sites/:id/edit.
export function SiteFormPage() {
  const { t } = useTranslation("construction");
  const { t: tc } = useTranslation("common");
  const { siteId } = useParams();
  const navigate = useNavigate();
  const { sites } = useConstruction();
  useCrm();
  const customers = listCustomerRefs();
  const existing = sites.find((s) => s.id === siteId);
  const { tried, attempt } = useTried();
  const [form, setForm] = useState({
    name: existing?.name ?? "",
    address: existing?.address ?? "",
    customerId: existing?.customer?.id ?? "",
    startOn: existing?.startOn ?? addDays(today(), 7),
    endOn: existing?.endOn ?? addDays(today(), 37),
    status: (existing?.status ?? "todo") as SiteStatus,
  });
  const missing = form.name.trim() === "";
  const badDates = form.endOn < form.startOn;

  return (
    <FormPage
      title={existing ? t("sites.form.titleEdit", { name: existing.name }) : t("sites.form.titleNew")}
      description={t("sites.form.hint")}
      backTo={existing ? `/construction/sites/${existing.id}` : "/construction/sites"}
      backLabel={existing ? existing.name : t("sites.back")}
      submitLabel={t("sites.form.save")}
      onSubmit={() => {
        attempt();
        if (missing || badDates) return false;
        const customer = customers.find((c) => c.id === form.customerId) ?? null;
        const id = saveSite({ name: form.name.trim(), address: form.address.trim(), customer, startOn: form.startOn, endOn: form.endOn, status: form.status, id: existing?.id });
        toast.success(t("sites.form.saved", { name: form.name.trim() }));
        void navigate(`/construction/sites/${id}`);
      }}
    >
      <TextField label={t("sites.form.name")} required value={form.name} onChange={(name) => setForm({ ...form, name })} error={tried && missing && tc("form.required")} autoFocus />
      <TextField label={t("sites.form.address")} value={form.address} onChange={(address) => setForm({ ...form, address })} />
      <SelectField label={t("sites.form.customer")} value={form.customerId} onChange={(customerId) => setForm({ ...form, customerId })} options={customers.map((c) => ({ id: c.id, label: c.name }))} placeholder={tc("form.none")} />
      <p className="text-sm text-muted-foreground">
        <Link to="/crm/customers/new" className="font-medium text-primary-text hover:underline">
          {t("sites.form.newCustomer")}
        </Link>
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={t("sites.form.startOn")} type="date" value={form.startOn} onChange={(startOn) => setForm({ ...form, startOn })} />
        <TextField label={t("sites.form.endOn")} type="date" value={form.endOn} onChange={(endOn) => setForm({ ...form, endOn })} error={tried && badDates && t("sites.form.datesOrder")} />
      </div>
      <SelectField label={t("sites.form.status")} value={form.status} onChange={(v) => setForm({ ...form, status: v as SiteStatus })} options={SITE_STATUSES.map((s) => ({ id: s, label: t(`siteStatus.${s}`) }))} />
    </FormPage>
  );
}
