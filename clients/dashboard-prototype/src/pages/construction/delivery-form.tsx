import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useSiteTrail } from "@/components/site-trail";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { FormPage, FormSection, SelectField, TextAreaField, TextField, useTried } from "@/components/form-kit";
import { LineRows } from "@/components/line-rows";
import { NumberInput } from "@/components/number-input";
import { deleteDelivery, saveDelivery, useConstruction, type DeliveryLine } from "@/mocks/construction";
import { listWorkerRefs, useHrm } from "@/mocks/hrm";
import { newId, today } from "@/mocks/util";

// A delivery note (dobavnica) of a site: the supplier, the lines of what came, and who took it over. The lines are
// rows of this page, so a phone at the site gate can fill them in one by one.
export function DeliveryFormPage() {
  const { t } = useTranslation("construction");
  const { t: tc } = useTranslation("common");
  const { deliveryId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { deliveries, sites } = useConstruction();
  useHrm();
  const people = listWorkerRefs();
  const existing = deliveries.find((d) => d.id === deliveryId);
  const { trail, list } = useSiteTrail("deliveries", existing ? t("deliveries.form.titleEdit", { number: existing.number }) : t("deliveries.form.titleNew"));
  const { tried, attempt } = useTried();
  const [form, setForm] = useState({
    siteId: existing?.siteId ?? params.get("site") ?? sites.find((s) => s.status === "inProgress")?.id ?? sites[0]?.id ?? "",
    number: existing?.number ?? "",
    supplier: existing?.supplier ?? "",
    date: existing?.date ?? today(),
    receivedById: existing?.receivedBy?.id ?? "",
    note: existing?.note ?? "",
    photos: existing?.photos ?? 0,
    amount: existing?.amount ?? 0,
    paid: existing?.paidOn != null,
    lines: existing?.lines ?? ([{ id: newId("l"), description: "", quantity: 1, unit: "kos" }] as DeliveryLine[]),
  });
  const missing = { number: form.number.trim() === "", supplier: form.supplier.trim() === "", lines: form.lines.every((l) => l.description.trim() === "") };

  return (
    <FormPage
      title={existing ? t("deliveries.form.titleEdit", { number: existing.number }) : t("deliveries.form.titleNew")}
      description={t("deliveries.form.hint")}
      backTo={list}
      backLabel={t("deliveries.title")}
      trail={trail}
      submitLabel={t("deliveries.form.save")}
      extra={
        existing && (
          <Button
            type="button"
            variant="outline"
            className="min-h-[var(--control-h)] text-destructive"
            onClick={() => {
              deleteDelivery(existing.id);
              toast(t("deliveries.form.deleted"));
              void navigate(list);
            }}
          >
            <Trash2 aria-hidden="true" />
            {tc("action.delete")}
          </Button>
        )
      }
      onSubmit={() => {
        attempt();
        if (missing.number || missing.supplier || missing.lines || form.siteId === "") return false;
        saveDelivery({
          siteId: form.siteId,
          number: form.number.trim(),
          supplier: form.supplier.trim(),
          date: form.date,
          lines: form.lines.filter((l) => l.description.trim() !== ""),
          receivedBy: people.find((p) => p.id === form.receivedById) ?? existing?.receivedBy ?? null,
          note: form.note.trim(),
          photos: form.photos,
          amount: form.amount,
          paidOn: form.paid ? (existing?.paidOn ?? today()) : null,
          id: existing?.id,
        });
        toast.success(t("deliveries.form.saved"));
        void navigate(`/construction/deliveries?site=${form.siteId}`);
      }}
    >
      <SelectField label={t("filter.site")} required value={form.siteId} onChange={(siteId) => setForm({ ...form, siteId })} options={sites.map((s) => ({ id: s.id, label: s.name }))} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={t("deliveries.form.number")} required value={form.number} onChange={(number) => setForm({ ...form, number })} error={tried && missing.number && tc("form.required")} />
        <TextField label={t("deliveries.form.date")} type="date" value={form.date} onChange={(date) => setForm({ ...form, date })} />
      </div>
      <TextField label={t("deliveries.form.supplier")} required value={form.supplier} onChange={(supplier) => setForm({ ...form, supplier })} error={tried && missing.supplier && tc("form.required")} />

      <LineRows title={t("deliveries.form.lines")} lines={form.lines} onChange={(lines) => setForm((f) => ({ ...f, lines }))} error={tried && missing.lines && t("deliveries.form.linesRequired")} />

      <FormSection title={t("deliveries.form.money")}>
        <div className="space-y-1">
          <p className="text-sm font-medium">{t("deliveries.form.amount")}</p>
          <NumberInput value={form.amount} label={t("deliveries.form.amount")} onCommit={(amount) => setForm({ ...form, amount })} className="text-left sm:max-w-56" />
          <p className="text-sm text-muted-foreground">{t("deliveries.form.amountHint")}</p>
        </div>
        <label className="flex min-h-[var(--control-h)] items-center gap-3 text-base font-medium">
          <input type="checkbox" checked={form.paid} onChange={(e) => setForm({ ...form, paid: e.target.checked })} className="size-5 accent-primary" />
          {t("deliveries.form.paid")}
        </label>
        <p className="text-sm text-muted-foreground">{t("deliveries.form.paidHint")}</p>
      </FormSection>

      <SelectField label={t("deliveries.form.receivedBy")} value={form.receivedById} onChange={(receivedById) => setForm({ ...form, receivedById })} options={people.map((p) => ({ id: p.id, label: p.name }))} placeholder={existing?.receivedBy && form.receivedById === "" ? existing.receivedBy.name : tc("form.none")} />
      <TextAreaField label={t("deliveries.form.note")} hint={t("deliveries.form.noteHint")} value={form.note} onChange={(note) => setForm({ ...form, note })} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" className="min-h-[var(--control-h)]" onClick={() => setForm({ ...form, photos: form.photos + 1 })}>
          <ImagePlus aria-hidden="true" />
          {t("deliveries.form.addPhoto")}
        </Button>
        <p className="text-base text-muted-foreground" aria-live="polite">
          {t("photos", { count: form.photos })}
        </p>
      </div>
    </FormPage>
  );
}
