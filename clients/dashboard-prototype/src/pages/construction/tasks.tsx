import { useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ListChecks, Plus, Trash2 } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { NativeSelect } from "@/components/controls";
import { FormPage, SelectField, TextAreaField, TextField, useTried } from "@/components/form-kit";
import { EntityPageHeader } from "@/components/list";
import { Crumbs } from "@/components/form-kit";
import { useSiteTrail } from "@/components/site-trail";
import { DataList, EmptyState, ListToolbar } from "@/components/list-kit";
import { TaskRow } from "@/components/tasks-panel";
import { listSiteRefs, useConstruction } from "@/mocks/construction";
import { listWorkerRefs, ME, useHrm } from "@/mocks/hrm";
import { settingNow } from "@/mocks/settings";
import { addDays, today } from "@/mocks/util";
import { TASK_PRIORITIES, TASK_STATUSES, deleteTask, saveTask, taskById, useTasks, type TaskPriority, type TaskStatus } from "@/mocks/tasks";

// The tasks of the firm: for a person, for a site, or for both. The list can be narrowed to one person, one site and one
// state, and a person finds their own with "Me". Every row moves on with one button (start, finish) and opens its form to
// change it.
export function TasksPage() {
  const { t } = useTranslation("construction");
  const { tasks } = useTasks();
  const { workers } = useHrm();
  const { sites } = useConstruction();
  const [params, setParams] = useSearchParams();
  const { trail, query: siteQuery } = useSiteTrail("tasks");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | TaskStatus>("all");
  const [who, setWho] = useState("all");
  // The chosen site is in the address, as on the other lists, so the trail and the way back follow it.
  const site = params.get("site") ?? "all";
  const setSite = (id: string) => setParams(id === "all" ? {} : { site: id }, { replace: true });

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return tasks
      .filter((x) => (status === "all" || x.status === status) && (who === "all" || (who === "me" ? x.assignee?.id === ME : who === "none" ? x.assignee === null : x.assignee?.id === who)) && (site === "all" || x.site?.id === site) && (needle === "" || `${x.title} ${x.note}`.toLowerCase().includes(needle)))
      .sort((a, b) => Number(a.status === "done") - Number(b.status === "done") || (a.due ?? "9999").localeCompare(b.due ?? "9999"));
  }, [tasks, query, status, who, site]);

  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to={`/construction/tasks/new${siteQuery}`}>
        <Plus aria-hidden="true" />
        {t("tasks.new")}
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      {trail && <Crumbs items={trail} />}
      <EntityPageHeader icon={ListChecks} title={t("tasks.title")} description={<span aria-live="polite">{t("tasks.count", { count: visible.length })}</span>}>
        {add}
      </EntityPageHeader>
      <ListToolbar
        search={{ value: query, onChange: setQuery, label: t("tasks.search"), placeholder: t("tasks.searchPlaceholder") }}
        filter={{ value: status, onChange: (v) => setStatus(v as "all" | TaskStatus), label: t("tasks.statusFilter"), options: [{ id: "all", label: t("tasks.all") }, ...TASK_STATUSES.map((s) => ({ id: s, label: t(`tasks.status.${s}`) }))] }}
      >
        <label className="space-y-1 text-sm font-medium">
          {t("tasks.forWho")}
          <NativeSelect value={who} onChange={(e) => setWho(e.target.value)}>
            <option value="all">{t("tasks.anyone")}</option>
            <option value="me">{t("tasks.mine")}</option>
            <option value="none">{t("tasks.everyone")}</option>
            {workers
              .filter((w) => w.active && w.kind !== "subcontractor")
              .map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
          </NativeSelect>
        </label>
        <label className="space-y-1 text-sm font-medium">
          {t("tasks.forSite")}
          <NativeSelect value={site} onChange={(e) => setSite(e.target.value)}>
            <option value="all">{t("tasks.anySite")}</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </NativeSelect>
        </label>
      </ListToolbar>
      {tasks.length === 0 ? (
        <EmptyState title={t("tasks.empty.title")} hint={t("tasks.empty.hint")} action={add} />
      ) : visible.length === 0 ? (
        <EmptyState title={t("tasks.noResults.title")} hint={t("tasks.noResults.hint")} />
      ) : (
        <DataList>
          {visible.map((x) => (
            <TaskRow key={x.id} task={x} />
          ))}
        </DataList>
      )}
    </div>
  );
}

export function TaskFormPage() {
  const { t } = useTranslation("construction");
  const { t: tc } = useTranslation("common");
  const navigate = useNavigate();
  const { taskId } = useParams();
  const [params] = useSearchParams();
  const state = useTasks();
  const existing = taskById(state, taskId);
  const { trail, list } = useSiteTrail("tasks", existing ? t("tasks.form.titleEdit") : t("tasks.form.titleNew"));
  const sites = listSiteRefs();
  const people = listWorkerRefs(["employee", "student"]);
  const { tried, attempt } = useTried();
  const [form, setForm] = useState({
    title: existing?.title ?? "",
    note: existing?.note ?? "",
    assigneeId: existing?.assignee?.id ?? params.get("assignee") ?? "",
    siteId: existing?.site?.id ?? params.get("site") ?? "",
    due: existing ? (existing.due ?? "") : Number(settingNow("construction", "taskDueDays")) > 0 ? addDays(today(), Number(settingNow("construction", "taskDueDays"))) : "",
    status: existing?.status ?? ("open" as TaskStatus),
    priority: existing?.priority ?? ("normal" as TaskPriority),
  });
  const missing = form.title.trim() === "";

  return (
    <FormPage
      title={existing ? t("tasks.form.titleEdit") : t("tasks.form.titleNew")}
      description={t("tasks.form.hint")}
      backTo={list}
      backLabel={t("tasks.title")}
      trail={trail}
      submitLabel={t("tasks.form.save")}
      extra={
        existing && (
          <Button
            type="button"
            variant="outline"
            className="min-h-[var(--control-h)] flex-1 sm:flex-none"
            onClick={() => {
              deleteTask(existing.id);
              toast(t("tasks.removed", { name: existing.title }));
              void navigate(list);
            }}
          >
            <Trash2 aria-hidden="true" />
            {t("tasks.delete")}
          </Button>
        )
      }
      onSubmit={() => {
        attempt();
        if (missing) return false;
        saveTask({
          id: existing?.id,
          title: form.title.trim(),
          note: form.note.trim(),
          assignee: people.find((p) => p.id === form.assigneeId) ?? (existing?.assignee?.id === form.assigneeId ? existing.assignee : null),
          site: sites.find((s) => s.id === form.siteId) ?? null,
          due: form.due || null,
          status: form.status,
          priority: form.priority,
        });
        toast.success(t("tasks.form.saved"));
        void navigate(list);
      }}
    >
      <TextField label={t("tasks.form.name")} required value={form.title} onChange={(title) => setForm({ ...form, title })} error={tried && missing && tc("form.required")} autoFocus />
      <TextAreaField label={t("tasks.form.note")} value={form.note} onChange={(note) => setForm({ ...form, note })} />
      <SelectField label={t("tasks.form.assignee")} value={form.assigneeId} onChange={(assigneeId) => setForm({ ...form, assigneeId })} options={people.map((p) => ({ id: p.id, label: p.name }))} placeholder={t("tasks.everyone")} />
      <SelectField label={t("tasks.form.site")} value={form.siteId} onChange={(siteId) => setForm({ ...form, siteId })} options={sites.map((s) => ({ id: s.id, label: s.name }))} placeholder={tc("form.none")} />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label={t("tasks.form.due")} type="date" value={form.due} onChange={(due) => setForm({ ...form, due })} />
        <SelectField label={t("tasks.form.priority")} value={form.priority} onChange={(priority) => setForm({ ...form, priority: priority as TaskPriority })} options={TASK_PRIORITIES.map((p) => ({ id: p, label: t(`tasks.priority.${p}`) }))} />
        <SelectField label={t("tasks.form.status")} value={form.status} onChange={(status) => setForm({ ...form, status: status as TaskStatus })} options={TASK_STATUSES.map((s) => ({ id: s, label: t(`tasks.status.${s}`) }))} />
      </div>
    </FormPage>
  );
}
