import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ExpiryEditor } from "@/components/expiry-editor";
import { FormPage, TextField, useTried } from "@/components/form-kit";
import { Switch } from "@/components/ui/switch";
import type { Expiry } from "@/lib/expiry";
import type { WorkerKind } from "@/mocks/contracts";
import { PERSON_EXPIRIES, saveWorker, useHrm } from "@/mocks/hrm";
import { setEntitlement, setRate, useLeave } from "@/mocks/leave";
import { settingNow } from "@/mocks/settings";
import { slugOf } from "@/pages/hrm/kinds";

// A person of the firm, of any of the three kinds. /hrm/employees/new, /hrm/students/:id/edit and so on. A subcontractor
// is a company (its name is the company's); a student has the school or agency they work through.
export function PersonFormPage({ kind }: { kind: WorkerKind }) {
  const { t } = useTranslation("hrm");
  const { t: tc } = useTranslation("common");
  const { workerId } = useParams();
  const navigate = useNavigate();
  const { workers } = useHrm();
  const existing = workers.find((w) => w.id === workerId);
  const base = `/hrm/${slugOf(kind)}`;
  const { tried, attempt } = useTried();
  const [form, setForm] = useState({
    name: existing?.name ?? "",
    role: existing?.role ?? "",
    organisation: existing?.organisation ?? "",
    phone: existing?.phone ?? "",
    email: existing?.email ?? "",
    active: existing?.active ?? true,
  });
  const [expiries, setExpiries] = useState<Expiry[]>(existing?.expiries ?? []);
  const leave = useLeave();
  const [pay, setPay] = useState({ rate: existing && leave.rates[existing.id] !== undefined ? String(leave.rates[existing.id]) : "", leaveDays: existing && leave.entitlement[existing.id] !== undefined ? String(leave.entitlement[existing.id]) : !existing && kind === "employee" ? String(settingNow("hrm", "leaveDays")) : "" });
  const number = (text: string) => Number(text.trim().replace(",", "."));
  const badRate = pay.rate.trim() !== "" && !(number(pay.rate) >= 0);
  const badDays = pay.leaveDays.trim() !== "" && !(number(pay.leaveDays) >= 0);
  const missing = form.name.trim() === "" || badRate || badDays;
  const set = (key: keyof typeof form) => (value: string) => setForm({ ...form, [key]: value });

  return (
    <FormPage
      title={existing ? t("form.titleEdit", { name: existing.name }) : t(`${kind}.new`)}
      description={t(`${kind}.form.hint`)}
      backTo={existing ? `${base}/${existing.id}` : base}
      backLabel={existing ? existing.name : t(`${kind}.title`)}
      submitLabel={t("form.save")}
      onSubmit={() => {
        attempt();
        if (missing) return false;
        const id = saveWorker({ ...form, name: form.name.trim(), kind, expiries, id: existing?.id });
        if (pay.rate.trim() !== "") setRate(id, number(pay.rate));
        if (pay.leaveDays.trim() !== "") setEntitlement(id, number(pay.leaveDays));
        toast.success(t("form.saved", { name: form.name.trim() }));
        void navigate(`${base}/${id}`);
      }}
    >
      <TextField label={t(`${kind}.form.name`)} required value={form.name} onChange={set("name")} error={tried && missing && tc("form.required")} autoFocus />
      <TextField label={t("form.role")} value={form.role} onChange={set("role")} />
      {kind !== "employee" && <TextField label={t(`${kind}.form.organisation`)} value={form.organisation} onChange={set("organisation")} />}
      <TextField label={t("form.phone")} type="tel" inputMode="tel" value={form.phone} onChange={set("phone")} />
      <TextField label={t("form.email")} type="email" inputMode="email" value={form.email} onChange={set("email")} />
      {kind !== "subcontractor" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={t("form.rate")} hint={t("form.rateHint")} inputMode="decimal" value={pay.rate} onChange={(rate) => setPay({ ...pay, rate })} error={tried && badRate && t("form.number")} />
          {kind === "employee" && <TextField label={t("form.leaveDays")} hint={t("form.leaveDaysHint")} inputMode="numeric" value={pay.leaveDays} onChange={(leaveDays) => setPay({ ...pay, leaveDays })} error={tried && badDays && t("form.number")} />}
        </div>
      )}
      <ExpiryEditor value={expiries} onChange={setExpiries} kinds={PERSON_EXPIRIES.map((k) => ({ id: k, label: t(`expiry.${k}`) }))} label={t("form.expiries")} />
      <label className="flex min-h-[var(--control-h)] items-center gap-3 text-base">
        <Switch checked={form.active} onCheckedChange={(active) => setForm({ ...form, active })} aria-label={t("form.active")} />
        {t("form.active")}
      </label>
    </FormPage>
  );
}
