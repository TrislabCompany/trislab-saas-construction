import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { listAssetRefs, useAssets } from "@/mocks/assets";
import { ChipPicker, FormPage, SelectField, TextField, useTried } from "@/components/form-kit";
import { listSiteRefs, useConstruction } from "@/mocks/construction";
import { listWorkerRefs, useHrm } from "@/mocks/hrm";
import { deleteStep, saveStep, stepById, useSchedule, WAVES, type Wave } from "@/mocks/schedule";
import { addDays, today } from "@/mocks/util";

// One step of the plan: what, on which site, which wave, from when to when, and who and which tools it needs. The sites,
// people and tools are chosen from the other modules' lists and kept in the step as snapshots.
export function StepFormPage() {
  const { t } = useTranslation("schedule");
  const { t: tc } = useTranslation("common");
  const { stepId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const state = useSchedule();
  useConstruction();
  useHrm();
  useAssets();
  const sites = listSiteRefs();
  const people = listWorkerRefs();
  const tools = listAssetRefs();
  const existing = stepById(state, stepId);
  const { tried, attempt } = useTried();
  const [form, setForm] = useState({
    title: existing?.title ?? "",
    siteId: existing?.site.id ?? params.get("site") ?? sites[0]?.id ?? "",
    wave: (existing?.wave ?? "build") as Wave,
    startOn: existing?.startOn ?? today(),
    endOn: existing?.endOn ?? addDays(today(), 6),
    workerIds: existing?.workers.map((w) => w.id) ?? ([] as string[]),
    assetIds: existing?.assets.map((a) => a.id) ?? ([] as string[]),
  });
  const missing = form.title.trim() === "";
  const badDates = form.endOn < form.startOn;
  const fromSite = sites.find((s) => s.id === params.get("site"));

  return (
    <FormPage
      title={existing ? existing.title : t("form.titleNew")}
      description={t("form.hint")}
      // Opened from a site's page: back and cancel lead to that site again.
      backTo={fromSite ? `/construction/sites/${fromSite.id}` : "/schedule/planner"}
      backLabel={fromSite?.name ?? t("title")}
      submitLabel={t("form.save")}
      extra={
        existing && (
          <Button
            type="button"
            variant="outline"
            className="min-h-[var(--control-h)] text-destructive"
            onClick={() => {
              deleteStep(existing.id);
              toast(t("form.deleted"));
              void navigate("/schedule/planner");
            }}
          >
            <Trash2 aria-hidden="true" />
            {tc("action.delete")}
          </Button>
        )
      }
      onSubmit={() => {
        attempt();
        const site = sites.find((s) => s.id === form.siteId) ?? existing?.site;
        if (missing || badDates || !site) return false;
        saveStep({
          title: form.title.trim(),
          site,
          wave: form.wave,
          startOn: form.startOn,
          endOn: form.endOn,
          workers: people.filter((p) => form.workerIds.includes(p.id)),
          assets: tools.filter((a) => form.assetIds.includes(a.id)),
          id: existing?.id,
        });
        toast.success(t("form.saved"));
        void navigate(fromSite ? `/construction/sites/${fromSite.id}` : "/schedule/planner");
      }}
    >
      <TextField label={t("form.name")} required value={form.title} onChange={(title) => setForm({ ...form, title })} error={tried && missing && tc("form.required")} autoFocus />
      <SelectField label={t("form.site")} required value={form.siteId} onChange={(siteId) => setForm({ ...form, siteId })} options={sites.map((s) => ({ id: s.id, label: s.name }))} />
      <SelectField label={t("form.wave")} value={form.wave} onChange={(v) => setForm({ ...form, wave: v as Wave })} options={WAVES.map((w) => ({ id: w, label: t(`wave.${w}`) }))} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={t("form.startOn")} type="date" value={form.startOn} onChange={(startOn) => setForm({ ...form, startOn })} />
        <TextField label={t("form.endOn")} type="date" value={form.endOn} onChange={(endOn) => setForm({ ...form, endOn })} error={tried && badDates && t("form.datesOrder")} />
      </div>
      <ChipPicker label={t("form.workers")} hint={t("form.workersHint")} options={people.map((p) => ({ id: p.id, label: p.name }))} value={form.workerIds} onChange={(workerIds) => setForm({ ...form, workerIds })} empty={tc("form.none")} />
      <ChipPicker label={t("form.assets")} options={tools.map((a) => ({ id: a.id, label: a.name }))} value={form.assetIds} onChange={(assetIds) => setForm({ ...form, assetIds })} empty={tc("form.none")} />
    </FormPage>
  );
}
