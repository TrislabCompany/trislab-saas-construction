import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { Button, Input } from "@trislabcompany/framework-ui";
import { FormPage, FormSection, SelectField, TextAreaField, TextField, useTried } from "@/components/form-kit";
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
  const setLine = (id: string, change: Partial<DeliveryLine>) => setForm({ ...form, lines: form.lines.map((l) => (l.id === id ? { ...l, ...change } : l)) });
  const missing = { number: form.number.trim() === "", supplier: form.supplier.trim() === "", lines: form.lines.every((l) => l.description.trim() === "") };

  return (
    <FormPage
      title={existing ? t("deliveries.form.titleEdit", { number: existing.number }) : t("deliveries.form.titleNew")}
      description={t("deliveries.form.hint")}
      backTo="/construction/deliveries"
      backLabel={t("deliveries.title")}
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
              void navigate("/construction/deliveries");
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

      <FormSection title={t("deliveries.form.lines")}>
        <ul className="space-y-3">
          {form.lines.map((line, index) => (
            <li key={line.id} className="grid grid-cols-[1fr_5.5rem_5rem_auto] items-end gap-2">
              <label className="space-y-1 text-sm font-medium">
                <span className="sr-only">{t("deliveries.form.lineDescription", { n: index + 1 })}</span>
                <Input value={line.description} placeholder={t("deliveries.form.lineDescription", { n: index + 1 })} onChange={(e) => setLine(line.id, { description: e.target.value })} className="h-[var(--control-h)] text-base" />
              </label>
              <NumberInput value={line.quantity} label={t("deliveries.form.lineQuantity", { n: index + 1 })} onCommit={(quantity) => setLine(line.id, { quantity })} />
              <Input value={line.unit} aria-label={t("deliveries.form.lineUnit", { n: index + 1 })} onChange={(e) => setLine(line.id, { unit: e.target.value })} className="h-[var(--control-h)] text-base" />
              <Button type="button" variant="ghost" size="icon" className="size-[var(--control-h)]" aria-label={t("deliveries.form.removeLine", { n: index + 1 })} disabled={form.lines.length === 1} onClick={() => setForm({ ...form, lines: form.lines.filter((l) => l.id !== line.id) })}>
                <Trash2 aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
        {tried && missing.lines && <p className="text-sm font-medium text-destructive">{t("deliveries.form.linesRequired")}</p>}
        <Button type="button" variant="outline" className="min-h-[var(--control-h)]" onClick={() => setForm({ ...form, lines: [...form.lines, { id: newId("l"), description: "", quantity: 1, unit: "kos" }] })}>
          <Plus aria-hidden="true" />
          {t("deliveries.form.addLine")}
        </Button>
      </FormSection>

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
