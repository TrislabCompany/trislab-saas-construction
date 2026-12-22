import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { FormPage, SelectField, TextField, useTried } from "@/components/form-kit";
import { NumberInput } from "@/components/number-input";
import { Field } from "@/components/list";
import { PRICE_CATEGORIES, savePrice, useDb, type PriceCategory } from "@/mocks/store";

const UNITS = ["m²", "m", "m³", "kos", "h", "pavšal"];

// A line of the price list: /quotes/prices/new and /quotes/prices/:priceId. A page, not a dialog.
export function PriceFormPage() {
  const { t } = useTranslation("prices");
  const { priceId } = useParams();
  const navigate = useNavigate();
  const { prices } = useDb();
  const existing = prices.find((p) => p.id === priceId);
  const { tried, attempt } = useTried();
  const [form, setForm] = useState({
    name: existing?.name ?? "",
    unit: existing?.unit ?? "m²",
    unitPrice: existing?.unitPrice ?? 0,
    category: existing?.category ?? ("general" as PriceCategory),
  });
  const bad = { name: form.name.trim() === "", price: form.unitPrice <= 0 };

  return (
    <FormPage
      title={existing ? t("dialog.edit") : t("dialog.add")}
      description={t("dialog.hint")}
      backTo="/quotes/prices"
      backLabel={t("title")}
      submitLabel={t("dialog.save")}
      onSubmit={() => {
        attempt();
        if (bad.name || bad.price) return false;
        savePrice({ ...form, name: form.name.trim(), id: existing?.id });
        toast.success(existing ? t("toast.saved", { name: form.name.trim() }) : t("toast.added", { name: form.name.trim() }));
        void navigate("/quotes/prices");
      }}
    >
      <TextField label={t("dialog.name")} required value={form.name} onChange={(name) => setForm({ ...form, name })} error={tried && bad.name && t("dialog.required")} autoFocus />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label={t("dialog.category")} value={form.category} onChange={(c) => setForm({ ...form, category: c as PriceCategory })} options={PRICE_CATEGORIES.map((c) => ({ id: c, label: t(`category.${c}`) }))} />
        <SelectField label={t("dialog.unit")} value={form.unit} onChange={(unit) => setForm({ ...form, unit })} options={UNITS.map((u) => ({ id: u, label: u }))} />
      </div>
      <Field id="price" label={t("dialog.price")} required hint={t("dialog.priceHint")}>
        <NumberInput value={form.unitPrice} label={t("dialog.price")} onCommit={(unitPrice) => setForm((f) => ({ ...f, unitPrice }))} className="text-left" />
        {tried && bad.price && <p className="text-sm font-medium text-destructive">{t("dialog.priceRequired")}</p>}
      </Field>
    </FormPage>
  );
}
