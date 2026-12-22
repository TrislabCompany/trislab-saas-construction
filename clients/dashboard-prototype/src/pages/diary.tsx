import { useId, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Camera, Cloud, CloudRain, CloudSnow, HardHat, ImagePlus, NotebookPen, Pencil, Plus, Sun, Trash2, TriangleAlert, Users, X, type LucideIcon } from "lucide-react";
import { Button, Input, cn } from "@trislabcompany/framework-ui";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DataList, DataRow, EmptyState, ListToolbar, RowAction } from "@/components/list-kit";
import { NativeSelect, Textarea } from "@/components/controls";
import { NumberInput } from "@/components/number-input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EntityPageHeader, Field } from "@/components/list";
import { useFormat } from "@/hooks/use-format";
import { deleteDiaryEntry, saveDiaryEntry, today, useDb, type DiaryEntry, type Weather } from "@/mocks/store";

const WEATHER: Record<Weather, LucideIcon> = { sunny: Sun, cloudy: Cloud, rain: CloudRain, snow: CloudSnow };

export function DiaryPage() {
  const { t } = useTranslation("diary");
  const { date } = useFormat();
  const [params, setParams] = useSearchParams();
  const { diary, projects } = useDb();
  const project = params.get("project") ?? "all";
  const [editing, setEditing] = useState<DiaryEntry | "new" | null>(null);
  const [deleting, setDeleting] = useState<DiaryEntry | null>(null);

  const [query, setQuery] = useState("");
  const nameOf = (id: string) => projects.find((p) => p.id === id)?.name ?? "";
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return diary
      .filter((d) => project === "all" || d.projectId === project)
      .filter((d) => needle === "" || `${d.work} ${d.issues} ${projects.find((p) => p.id === d.projectId)?.name ?? ""}`.toLowerCase().includes(needle))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [diary, project, query, projects]);

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={NotebookPen} title={t("title")} description={t("description")}>
        <Button size="lg" className="min-h-11 w-full sm:w-auto" onClick={() => setEditing("new")}>
          <Plus aria-hidden="true" />
          {t("new")}
        </Button>
      </EntityPageHeader>

      <ListToolbar search={{ value: query, onChange: setQuery, label: t("search.label"), placeholder: t("search.placeholder") }}>
        <NativeSelect
          aria-label={t("filter.label")}
          value={project}
          onChange={(e) => (e.target.value === "all" ? setParams({}) : setParams({ project: e.target.value }))}
          className="w-auto max-w-72"
        >
          <option value="all">{t("filter.all")}</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </NativeSelect>
      </ListToolbar>

      {visible.length === 0 ? (
        <EmptyState
          title={t("empty.title")}
          hint={t("empty.hint")}
          action={
            <Button className="min-h-[var(--control-h)]" onClick={() => setEditing("new")}>
              <Plus aria-hidden="true" />
              {t("new")}
            </Button>
          }
        />
      ) : (
        <DataList>
          {visible.map((entry) => {
            const Icon = WEATHER[entry.weather];
            return (
              <DataRow
                key={entry.id}
                title={date(entry.date)}
                meta={nameOf(entry.projectId)}
                actions={
                  <>
                    <RowAction label={t("edit", { date: date(entry.date) })} onClick={() => setEditing(entry)}>
                      <Pencil aria-hidden="true" />
                    </RowAction>
                    <RowAction label={t("delete.action", { date: date(entry.date) })} onClick={() => setDeleting(entry)}>
                      <Trash2 aria-hidden="true" />
                    </RowAction>
                  </>
                }
                body={
                  <div className="space-y-2">
                    <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-base">
                      <span className="inline-flex items-center gap-1.5">
                        <Icon className="size-5" aria-hidden="true" />
                        {t(`weather.${entry.weather}`)}, {t("temperature", { value: entry.temperature })}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="size-5" aria-hidden="true" />
                        {t("crew", { count: entry.crew })}
                      </span>
                      {entry.photos > 0 && (
                        <span className="inline-flex items-center gap-1.5">
                          <Camera className="size-5" aria-hidden="true" />
                          {t("photos", { count: entry.photos })}
                        </span>
                      )}
                    </p>
                    <p className="whitespace-pre-line text-base leading-relaxed">{entry.work}</p>
                    {entry.issues && (
                      <p className="mark-stroke flex items-start gap-2 rounded-sm py-1.5 pl-4 pr-2 text-base font-medium">
                        <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                        <span>
                          <span className="sr-only">{t("issues")}: </span>
                          {entry.issues}
                        </span>
                      </p>
                    )}
                  </div>
                }
              />
            );
          })}
        </DataList>
      )}

      <EntryDialog key={editing === null ? "closed" : editing === "new" ? `new-${project}` : editing.id} entry={editing} defaultProject={project === "all" ? undefined : project} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t("delete.title", { date: deleting ? date(deleting.date) : "" })}
        description={t("delete.hint")}
        confirmLabel={t("delete.confirm")}
        onConfirm={() => {
          if (deleting) {
            deleteDiaryEntry(deleting.id);
            toast(t("toast.deleted"));
          }
        }}
      />
    </div>
  );
}

function EntryDialog({ entry, defaultProject, onClose }: { entry: DiaryEntry | "new" | null; defaultProject?: string; onClose: () => void }) {
  const { t } = useTranslation("diary");
  const uid = useId();
  const { projects } = useDb();
  const existing = entry !== null && entry !== "new" ? entry : null;
  const buildable = projects.filter((p) => p.status === "building" || p.status === "accepted" || p.id === existing?.projectId || p.id === defaultProject);
  const [form, setForm] = useState<Omit<DiaryEntry, "id">>({
    projectId: existing?.projectId ?? defaultProject ?? buildable[0]?.id ?? "",
    date: existing?.date ?? today(),
    weather: existing?.weather ?? "sunny",
    temperature: existing?.temperature ?? 5,
    crew: existing?.crew ?? 3,
    work: existing?.work ?? "",
    issues: existing?.issues ?? "",
    photos: existing?.photos ?? 0,
  });
  const [tried, setTried] = useState(false);
  const missingWork = form.work.trim() === "";

  return (
    <Dialog open={entry !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <form
          noValidate
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setTried(true);
            if (missingWork || form.projectId === "") return;
            saveDiaryEntry({ ...form, work: form.work.trim(), issues: form.issues.trim(), id: existing?.id });
            toast.success(existing ? t("toast.saved") : t("toast.added"));
            onClose();
          }}
        >
          <DialogHeader>
            <DialogTitle>{existing ? t("dialog.edit") : t("dialog.add")}</DialogTitle>
            <DialogDescription>{t("dialog.hint")}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field id={`${uid}-p`} label={t("dialog.project")} required>
              <NativeSelect id={`${uid}-p`} value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
                {buildable.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field id={`${uid}-d`} label={t("dialog.date")}>
              <Input id={`${uid}-d`} type="date" value={form.date} max={today()} onChange={(e) => setForm({ ...form, date: e.target.value })} className="h-11 text-base" />
            </Field>
          </div>
          <fieldset className="space-y-1.5">
            <legend className="text-[11.5px] font-semibold uppercase tracking-wider text-muted-foreground">{t("dialog.weather")}</legend>
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(WEATHER) as Weather[]).map((w) => {
                const Icon = WEATHER[w];
                return (
                  <button
                    key={w}
                    type="button"
                    aria-pressed={form.weather === w}
                    onClick={() => setForm({ ...form, weather: w })}
                    className={cn(
                      "flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-md border px-1 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      form.weather === w ? "border-primary bg-primary text-primary-foreground" : "border-border-strong bg-card hover:bg-accent",
                    )}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                    {t(`weather.${w}`)}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <Field id={`${uid}-t`} label={t("dialog.temperature")}>
              <NumberInput value={form.temperature} min={-40} label={t("dialog.temperature")} onCommit={(temperature) => setForm((f) => ({ ...f, temperature }))} className="text-left" />
            </Field>
            <Field id={`${uid}-c`} label={t("dialog.crew")}>
              <NumberInput value={form.crew} label={t("dialog.crew")} onCommit={(crew) => setForm((f) => ({ ...f, crew: Math.round(crew) }))} className="text-left" />
            </Field>
          </div>
          <Field id={`${uid}-w`} label={t("dialog.work")} required>
            <Textarea id={`${uid}-w`} value={form.work} onChange={(e) => setForm({ ...form, work: e.target.value })} aria-invalid={tried && missingWork} />
            {tried && missingWork && <p className="text-sm font-medium text-destructive">{t("dialog.workRequired")}</p>}
          </Field>
          <Field id={`${uid}-i`} label={t("dialog.issues")} hint={t("dialog.issuesHint")}>
            <Textarea id={`${uid}-i`} value={form.issues} onChange={(e) => setForm({ ...form, issues: e.target.value })} className="min-h-16" />
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" className="min-h-11" onClick={() => setForm({ ...form, photos: form.photos + 1 })}>
              <ImagePlus aria-hidden="true" />
              {t("dialog.addPhoto")}
            </Button>
            <p className="flex items-center gap-1.5 text-base text-muted-foreground" aria-live="polite">
              <HardHat className="size-5" aria-hidden="true" />
              {t("photos", { count: form.photos })}
            </p>
            {form.photos > 0 && (
              <Button type="button" variant="ghost" size="icon" className="size-11" aria-label={t("dialog.removePhoto")} onClick={() => setForm({ ...form, photos: form.photos - 1 })}>
                <X aria-hidden="true" />
              </Button>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" className="min-h-11" onClick={onClose}>
              {t("dialog.cancel")}
            </Button>
            <Button type="submit" className="min-h-11">
              {t("dialog.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
