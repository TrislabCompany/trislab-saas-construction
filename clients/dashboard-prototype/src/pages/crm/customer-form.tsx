import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { FormPage, SelectField, TextAreaField, TextField, useTried } from "@/components/form-kit";
import { saveCustomer, useCrm, type CustomerKind } from "@/mocks/crm";

// One page for a new customer and for changing one: /crm/customers/new and /crm/customers/:id/edit.
export function CustomerFormPage() {
  const { t } = useTranslation("crm");
  const { t: tc } = useTranslation("common");
  const { customerId } = useParams();
  const navigate = useNavigate();
  const state = useCrm();
  const existing = customerId ? state.customers.find((c) => c.id === customerId) : undefined;
  const { tried, attempt } = useTried();
  const [form, setForm] = useState({
    name: existing?.name ?? "",
    kind: (existing?.kind ?? "private") as CustomerKind,
    email: existing?.email ?? "",
    phone: existing?.phone ?? "",
    address: existing?.address ?? "",
    note: existing?.note ?? "",
  });
  const set = <K extends keyof typeof form>(key: K) => (value: (typeof form)[K]) => setForm({ ...form, [key]: value });
  const missing = form.name.trim() === "";

  return (
    <FormPage
      title={existing ? t("form.titleEdit", { name: existing.name }) : t("form.titleNew")}
      description={t("form.hint")}
      backTo={existing ? `/crm/customers/${existing.id}` : "/crm/customers"}
      backLabel={existing ? existing.name : t("back")}
      submitLabel={t("form.save")}
      onSubmit={() => {
        attempt();
        if (missing) return false;
        const id = saveCustomer({ ...form, name: form.name.trim(), id: existing?.id });
        toast.success(t("form.saved", { name: form.name.trim() }));
        void navigate(`/crm/customers/${id}`);
      }}
    >
      <TextField label={t("form.name")} required value={form.name} onChange={set("name")} error={tried && missing && tc("form.required")} autoFocus />
      <SelectField label={t("form.kind")} value={form.kind} onChange={(v) => set("kind")(v as CustomerKind)} options={(["private", "company", "public"] as const).map((k) => ({ id: k, label: t(`kind.${k}`) }))} />
      <TextField label={t("form.email")} hint={t("form.emailHint")} type="email" inputMode="email" value={form.email} onChange={set("email")} />
      <TextField label={t("form.phone")} type="tel" inputMode="tel" value={form.phone} onChange={set("phone")} />
      <TextField label={t("form.address")} value={form.address} onChange={set("address")} />
      <TextAreaField label={t("form.note")} value={form.note} onChange={set("note")} />
    </FormPage>
  );
}
