import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useSiteTrail } from "@/components/site-trail";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ImagePlus } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { FormPage, SelectField, TextAreaField, TextField, useTried } from "@/components/form-kit";
import { DEFECT_STATUSES, saveDefect, useConstruction, type DefectStatus, type Reporter, type Severity } from "@/mocks/construction";
import { currentAccount, fullName, isExternal } from "@/prototype/access";
import { listWorkerRefs, ME, useHrm } from "@/mocks/hrm";
import { addDays, today } from "@/mocks/util";

// Report a defect, or follow one: what it is, how bad, which site, who fixes it, until when, and where it stands.
// /construction/defects/new?site=… and /construction/defects/:defectId.
export function DefectFormPage() {
  const { t } = useTranslation("construction");
  const { t: tc } = useTranslation("common");
  const { defectId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { defects, sites } = useConstruction();
  useHrm();
  // An investor, architect or supervisor registers a defect under their own name; the firm assigns who fixes it.
  const account = currentAccount();
  const external = isExternal(account);
  const reporter: Reporter | null = external && account.kind !== "staff" ? { id: account.id, name: fullName(account), kind: account.kind } : null;
  const people = external ? [] : listWorkerRefs();
  const existing = defects.find((d) => d.id === defectId);
  const { from, trail, list } = useSiteTrail("defects", existing ? existing.title : t("defects.form.titleNew"));
  const { tried, attempt } = useTried();
  const [form, setForm] = useState({
    siteId: existing?.siteId ?? params.get("site") ?? sites[0]?.id ?? "",
    title: existing?.title ?? "",
    description: existing?.description ?? "",
    severity: (existing?.severity ?? "minor") as Severity,
    status: (existing?.status ?? "open") as DefectStatus,
    assigneeId: existing?.assignee?.id ?? "",
    dueOn: existing?.dueOn ?? addDays(today(), 7),
    photos: existing?.photos ?? 0,
  });
  const missing = form.title.trim() === "";

  return (
    <FormPage
      title={existing ? existing.title : t("defects.form.titleNew")}
      description={existing ? t("defects.form.reported", { name: existing.reportedBy?.name ?? "–" }) : t("defects.form.hint")}
      backTo={!from && existing ? `/construction/defects?site=${existing.siteId}` : list}
      backLabel={t("defects.title")}
      trail={trail}
      submitLabel={t("defects.form.save")}
      onSubmit={() => {
        attempt();
        if (missing || form.siteId === "") return false;
        saveDefect({
          siteId: form.siteId,
          title: form.title.trim(),
          description: form.description.trim(),
          severity: form.severity,
          status: form.status,
          photos: form.photos,
          reportedBy: existing?.reportedBy ?? reporter ?? people.find((p) => p.id === ME) ?? null,
          assignee: people.find((p) => p.id === form.assigneeId) ?? (form.assigneeId === existing?.assignee?.id ? existing?.assignee ?? null : null),
          reportedOn: existing?.reportedOn ?? today(),
          dueOn: form.dueOn || null,
          id: existing?.id,
        });
        toast.success(existing ? t("defects.form.saved") : t("defects.form.reportedToast"));
        void navigate(`/construction/defects?site=${form.siteId}`);
      }}
    >
      <TextField label={t("defects.form.title")} required value={form.title} onChange={(title) => setForm({ ...form, title })} error={tried && missing && tc("form.required")} autoFocus />
      <SelectField label={t("filter.site")} required value={form.siteId} onChange={(siteId) => setForm({ ...form, siteId })} options={sites.map((s) => ({ id: s.id, label: s.name }))} />
      <TextAreaField label={t("defects.form.description")} value={form.description} onChange={(description) => setForm({ ...form, description })} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label={t("defects.form.severity")} value={form.severity} onChange={(v) => setForm({ ...form, severity: v as Severity })} options={(["minor", "major", "critical"] as const).map((s) => ({ id: s, label: t(`severity.${s}`) }))} />
        <SelectField label={t("defects.form.status")} value={form.status} onChange={(v) => setForm({ ...form, status: v as DefectStatus })} options={DEFECT_STATUSES.map((s) => ({ id: s, label: t(`defectStatus.${s}`) }))} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label={t("defects.form.assignee")} value={form.assigneeId} onChange={(assigneeId) => setForm({ ...form, assigneeId })} options={people.map((p) => ({ id: p.id, label: p.name }))} placeholder={tc("form.none")} />
        <TextField label={t("defects.form.dueOn")} type="date" value={form.dueOn} onChange={(dueOn) => setForm({ ...form, dueOn })} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" className="min-h-[var(--control-h)]" onClick={() => setForm({ ...form, photos: form.photos + 1 })}>
          <ImagePlus aria-hidden="true" />
          {t("defects.form.addPhoto")}
        </Button>
        <p className="text-base text-muted-foreground" aria-live="polite">
          {t("photos", { count: form.photos })}
        </p>
      </div>
    </FormPage>
  );
}
