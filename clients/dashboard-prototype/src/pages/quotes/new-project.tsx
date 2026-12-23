import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { GLink as Link } from "@/components/gated";
import { FormPage, SelectField, TextField, useTried } from "@/components/form-kit";
import { listCustomerRefs, useCrm } from "@/mocks/crm";
import { createProject } from "@/mocks/store";

// Starting a project asks for what the firm needs to talk to the customer: a name, who it is for, where the site is. The
// customer is chosen from CRM's list (the project keeps its name and e-mail), not typed again.
export function NewProjectPage() {
  const { t } = useTranslation("projects");
  const { t: tc } = useTranslation("common");
  const navigate = useNavigate();
  const [params] = useSearchParams();
  useCrm();
  const customers = listCustomerRefs();
  const { tried, attempt } = useTried();
  const [form, setForm] = useState({ name: "", customerId: params.get("customer") ?? "", address: "" });
  const customer = customers.find((c) => c.id === form.customerId);
  const missing = { name: form.name.trim() === "", customer: !customer };

  return (
    <FormPage
      title={t("new.title")}
      description={t("new.hint")}
      backTo="/quotes/projects"
      backLabel={t("detail.back")}
      submitLabel={t("new.create")}
      onSubmit={() => {
        attempt();
        if (missing.name || !customer) return false;
        const id = createProject({ name: form.name.trim(), customer, address: form.address.trim() || customer.address });
        toast.success(t("new.created", { name: form.name.trim() }));
        void navigate(`/quotes/projects/${id}`);
      }}
    >
      <TextField label={t("new.name")} required value={form.name} onChange={(name) => setForm({ ...form, name })} error={tried && missing.name && t("new.required")} autoFocus />
      <SelectField
        label={t("new.client")}
        required
        value={form.customerId}
        onChange={(customerId) => setForm({ ...form, customerId })}
        options={customers.map((c) => ({ id: c.id, label: c.name }))}
        placeholder={tc("form.none")}
        error={tried && missing.customer && t("new.required")}
      />
      <p className="text-sm text-muted-foreground">
        {t("new.customerHint")} <Link to="/crm/customers/new" className="font-medium text-primary-text hover:underline">{t("new.customerNew")}</Link>
      </p>
      <TextField label={t("new.address")} hint={t("new.addressHint")} value={form.address} onChange={(address) => setForm({ ...form, address })} />
    </FormPage>
  );
}
