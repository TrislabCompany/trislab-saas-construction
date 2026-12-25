import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { cn } from "@trislabcompany/framework-ui";
import { listAssetRefs, useAssets } from "@/mocks/assets";
import { ChipPicker, FormPage, FormSection, SelectField, TextAreaField, TextField, useTried } from "@/components/form-kit";
import { NumberInput } from "@/components/number-input";
import { Field } from "@/components/list";
import { saveDiaryEntry, useConstruction, type Weather } from "@/mocks/construction";
import { filesAt, useFiles } from "@/mocks/files";
import { ME, listWorkerRefs, useHrm } from "@/mocks/hrm";
import { FilesPanel } from "@/components/files-panel";
import { useSiteTrail } from "@/components/site-trail";
import { newId, today } from "@/mocks/util";
import { WEATHER } from "@/components/weather";

// A day on a site: the weather, the work, who was there and with what. /construction/diary/new?site=… and
// /construction/diary/:entryId/edit. Whoever is ticked gets the hours of the day in HRM.
export function DiaryFormPage() {
  const { t } = useTranslation("diary");
  const { t: tc } = useTranslation("common");
  const { entryId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { diary, sites } = useConstruction();
  useHrm();
  useAssets();
  const people = listWorkerRefs();
  const tools = listAssetRefs();
  const existing = diary.find((d) => d.id === entryId);
  const { trail, list } = useSiteTrail("diary", existing ? t("form.titleEdit") : t("form.titleNew"));
  const open = sites.filter((s) => s.status !== "closed" || s.id === existing?.siteId);
  const { tried, attempt } = useTried();
  const [form, setForm] = useState({
    siteId: existing?.siteId ?? params.get("site") ?? open[0]?.id ?? "",
    date: existing?.date ?? today(),
    weather: existing?.weather ?? ("sunny" as Weather),
    temperature: existing?.temperature ?? 5,
    workerIds: existing?.workers.map((w) => w.id) ?? ([] as string[]),
    assetIds: existing?.assets.map((a) => a.id) ?? ([] as string[]),
    hoursEach: existing?.hoursEach ?? 8,
    work: existing?.work ?? "",
    issues: existing?.issues ?? "",
    photos: existing?.photos ?? 0,
  });
  const missingWork = form.work.trim() === "";
  // The entry has its id before it is saved, so the photos of the day can be attached to it while it is written.
  const [entryKey] = useState(() => existing?.id ?? newId("d"));
  const files = useFiles();

  return (
    <FormPage
      title={existing ? t("form.titleEdit") : t("form.titleNew")}
      description={t("form.hint")}
      backTo={list}
      backLabel={t("title")}
      trail={trail}
      submitLabel={t("form.save")}
      onSubmit={() => {
        attempt();
        if (missingWork || form.siteId === "") return false;
        saveDiaryEntry({
          siteId: form.siteId,
          date: form.date,
          weather: form.weather,
          temperature: form.temperature,
          workers: people.filter((p) => form.workerIds.includes(p.id)),
          assets: tools.filter((a) => form.assetIds.includes(a.id)),
          hoursEach: form.hoursEach,
          work: form.work.trim(),
          issues: form.issues.trim(),
          photos: filesAt(files, "diary", entryKey).length,
          id: entryKey,
        });
        toast.success(existing ? t("toast.saved") : t("toast.added"));
        void navigate(`/construction/diary?site=${form.siteId}`);
      }}
    >
      <FormSection title={t("form.when")}>
        <SelectField label={t("form.site")} required value={form.siteId} onChange={(siteId) => setForm({ ...form, siteId })} options={open.map((s) => ({ id: s.id, label: s.name }))} />
        <TextField label={t("form.date")} type="date" value={form.date} onChange={(date) => setForm({ ...form, date })} />
        <fieldset className="space-y-1.5">
          <legend className="text-sm font-medium">{t("form.weather")}</legend>
          <div className="grid grid-cols-4 gap-2">
            {(Object.keys(WEATHER) as Weather[]).map((w) => {
              const Icon = WEATHER[w];
              return (
                <button
                  key={w}
                  type="button"
                  aria-pressed={form.weather === w}
                  onClick={() => setForm({ ...form, weather: w })}
                  className={cn("flex min-h-16 flex-col items-center justify-center gap-1 border px-1 text-sm font-semibold", form.weather === w ? "border-foreground bg-foreground text-background" : "border-input hover:bg-accent")}
                >
                  <Icon className="size-6" aria-hidden="true" />
                  {t(`weather.${w}`)}
                </button>
              );
            })}
          </div>
        </fieldset>
        <Field id="temp" label={t("form.temperature")}>
          <NumberInput value={form.temperature} min={-40} label={t("form.temperature")} onCommit={(temperature) => setForm((f) => ({ ...f, temperature }))} className="text-left" />
        </Field>
      </FormSection>

      <FormSection title={t("form.who")}>
        <ChipPicker label={t("form.workers")} hint={t("form.workersHint")} options={people.map((p) => ({ id: p.id, label: p.kind === "employee" ? p.name : `${p.name} (${t(`kind.${p.kind}`)})` }))} value={form.workerIds} onChange={(workerIds) => setForm({ ...form, workerIds })} empty={tc("form.none")} />
        <Field id="hours-each" label={t("form.hoursEach")} hint={t("form.hoursEachHint")}>
          <NumberInput value={form.hoursEach} label={t("form.hoursEach")} onCommit={(hoursEach) => setForm((f) => ({ ...f, hoursEach }))} className="text-left" />
        </Field>
        <ChipPicker label={t("form.assets")} options={tools.map((a) => ({ id: a.id, label: a.name }))} value={form.assetIds} onChange={(assetIds) => setForm({ ...form, assetIds })} empty={tc("form.none")} />
      </FormSection>

      <FormSection title={t("form.what")}>
        <TextAreaField label={t("form.work")} required value={form.work} onChange={(work) => setForm({ ...form, work })} error={tried && missingWork && t("form.workRequired")} />
        <TextAreaField label={t("form.issues")} hint={t("form.issuesHint")} value={form.issues} onChange={(issues) => setForm({ ...form, issues })} />
        <FilesPanel level="diary" refId={entryKey} refLabel={open.find((s) => s.id === form.siteId)?.name ?? ""} kinds={["photo"]} photo who={people.find((p) => p.id === ME)?.name ?? ""} />
      </FormSection>
    </FormPage>
  );
}
