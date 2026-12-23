import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowLeft, FileSignature, FilePlus, PenLine, Printer, Trash2 } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { Fact, FormPage, SelectField, TextAreaField, TextField, useTried } from "@/components/form-kit";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState, ListToolbar } from "@/components/list-kit";
import { useFormat } from "@/hooks/use-format";
import { FORM_KINDS, TEMPLATES, deleteForm, formById, saveForm, signForm, useForms, type FormKind } from "@/mocks/forms";
import { ME, useHrm } from "@/mocks/hrm";
import { NotFoundPage } from "@/pages/not-found";

const isKind = (value: string | null): value is FormKind => FORM_KINDS.some((k) => k === value);

// The papers about people: a new employee, a student worker, a safety briefing, a handover of equipment, any other form.
// Each kind has its own fields; a filled form is about one person, is a draft until it is signed, and a signed one is only
// read (and printed). Start one from the buttons, find it again by kind and by name.
export function FormsPage() {
  const { t } = useTranslation("hrm");
  const { date, canSee } = useFormat();
  // Papers about a person are private: without the "everyone" component a person sees the ones about themselves.
  const everyone = canSee("hrm.forms.everyone");
  const all = useForms().forms;
  const forms = all.filter((f) => everyone || f.workerId === ME);
  const [kind, setKind] = useState<"all" | FormKind>("all");
  const [query, setQuery] = useState("");
  const shown = forms.filter((f) => (kind === "all" || f.kind === kind) && f.workerName.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={FileSignature} title={t("forms.title")} description={t("forms.description")} />
      <section aria-labelledby="forms-start" className="space-y-3 rounded-md border border-border bg-card p-4">
        <h2 id="forms-start" className="font-display text-xl font-semibold">
          {t("forms.start")}
        </h2>
        <div className="flex flex-wrap gap-2">
          {FORM_KINDS.map((k) => (
            <Button key={k} asChild variant="outline" className="min-h-[var(--control-h)]">
              <Link to={`/hrm/forms/new?kind=${k}`}>
                <FilePlus aria-hidden="true" />
                {t(`forms.kind.${k}`)}
              </Link>
            </Button>
          ))}
        </div>
      </section>
      <ListToolbar
        search={{ value: query, onChange: setQuery, label: t("forms.search"), placeholder: t("search.placeholder") }}
        filter={{ value: kind, onChange: (v) => setKind(v as "all" | FormKind), label: t("forms.kindFilter"), options: [{ id: "all", label: t("forms.all") }, ...FORM_KINDS.map((k) => ({ id: k, label: t(`forms.kind.${k}`) }))] }}
      />
      {forms.length === 0 ? (
        <EmptyState title={t("forms.empty.title")} hint={t("forms.empty.hint")} />
      ) : shown.length === 0 ? (
        <EmptyState title={t("noResults.title")} hint={t("noResults.hint")} />
      ) : (
        <DataList>
          {shown.map((f) => (
            <DataRow
              key={f.id}
              to={`/hrm/forms/${f.id}`}
              title={`${t(`forms.kind.${f.kind}`)}: ${f.workerName}`}
              badge={<Badge variant={f.status === "signed" ? "success" : "outline"}>{t(`forms.status.${f.status}`)}</Badge>}
              meta={f.signedOn ? t("forms.signedOn", { date: date(f.signedOn) }) : t("forms.createdOn", { date: date(f.createdOn) })}
            />
          ))}
        </DataList>
      )}
    </div>
  );
}

export function FilledFormPage() {
  const { t } = useTranslation("hrm");
  const { t: tc } = useTranslation("common");
  const { date, canSee } = useFormat();
  const everyone = canSee("hrm.forms.everyone");
  const navigate = useNavigate();
  const { formId } = useParams();
  const [params] = useSearchParams();
  const state = useForms();
  const { workers } = useHrm();
  const existing = formById(state, formId);
  const kindParam = params.get("kind");
  const kind: FormKind | null = existing ? existing.kind : isKind(kindParam) ? kindParam : null;
  const { tried, attempt } = useTried();
  const [workerId, setWorkerId] = useState(existing?.workerId ?? (everyone ? (params.get("worker") ?? "") : ME));
  const [values, setValues] = useState<Record<string, string>>(existing?.values ?? {});
  if (!kind || (formId && !existing) || (existing && !everyone && existing.workerId !== ME)) return <NotFoundPage />;
  const fields = TEMPLATES[kind];
  const person = workers.find((w) => w.id === workerId);
  const missing = fields.filter((f) => f.required && (values[f.key] ?? "").trim() === "").map((f) => f.key);

  if (existing?.status === "signed") {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <div className="space-y-2">
          <Link to="/hrm/forms" className="inline-flex min-h-[var(--control-h)] items-center gap-2 text-base font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-5" aria-hidden="true" />
            {t("forms.title")}
          </Link>
          <h1 className="font-display text-3xl font-semibold leading-tight">{t(`forms.kind.${kind}`)}</h1>
          <p className="flex items-center gap-2 text-base text-muted-foreground">
            {existing.workerName}
            <Badge variant="success">{t("forms.status.signed")}</Badge>
            {existing.signedOn && t("forms.signedOn", { date: date(existing.signedOn) })}
          </p>
        </div>
        <dl className="grid gap-4 sm:grid-cols-2">
          {fields.map((f) => (
            <Fact key={f.key} label={t(`forms.field.${f.key}`)}>
              {existing.values[f.key] || "–"}
            </Fact>
          ))}
        </dl>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" className="min-h-[var(--control-h)]" onClick={() => window.print()}>
            <Printer aria-hidden="true" />
            {t("forms.print")}
          </Button>
          <Button
            variant="outline"
            className="min-h-[var(--control-h)]"
            onClick={() => {
              deleteForm(existing.id);
              toast(t("forms.deleted"));
              void navigate("/hrm/forms");
            }}
          >
            <Trash2 aria-hidden="true" />
            {t("forms.delete")}
          </Button>
        </div>
      </div>
    );
  }

  const persist = () => {
    if (!person) return null;
    return saveForm({ id: existing?.id, kind, workerId: person.id, workerName: person.name, values });
  };

  return (
    <FormPage
      title={t(`forms.kind.${kind}`)}
      description={t("forms.formHint")}
      backTo="/hrm/forms"
      backLabel={t("forms.title")}
      submitLabel={t("forms.save")}
      extra={
        <>
          {existing && (
            <>
              <Button
                type="button"
                variant="outline"
                className="min-h-[var(--control-h)] flex-1 sm:flex-none"
                onClick={() => {
                  if (missing.length > 0 || !person) {
                    attempt();
                    return;
                  }
                  const id = persist();
                  if (id) {
                    signForm(id);
                    toast.success(t("forms.signed"));
                    void navigate("/hrm/forms");
                  }
                }}
              >
                <PenLine aria-hidden="true" />
                {t("forms.sign")}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="min-h-[var(--control-h)] flex-1 sm:flex-none"
                onClick={() => {
                  deleteForm(existing.id);
                  toast(t("forms.deleted"));
                  void navigate("/hrm/forms");
                }}
              >
                <Trash2 aria-hidden="true" />
                {t("forms.delete")}
              </Button>
            </>
          )}
        </>
      }
      onSubmit={() => {
        attempt();
        if (!person || missing.length > 0) return false;
        persist();
        toast.success(t("forms.saved"));
        void navigate("/hrm/forms");
      }}
    >
      <SelectField label={t("forms.person")} required value={workerId} onChange={setWorkerId} options={workers.filter((w) => w.active && (everyone || w.id === ME)).map((w) => ({ id: w.id, label: w.name }))} placeholder={t("forms.choosePerson")} error={tried && !person && tc("form.required")} />
      {fields.map((f) => {
        const error = tried && missing.includes(f.key) && tc("form.required");
        const set = (v: string) => setValues({ ...values, [f.key]: v });
        return f.type === "area" ? (
          <TextAreaField key={f.key} label={t(`forms.field.${f.key}`)} required={f.required} value={values[f.key] ?? ""} onChange={set} error={error} />
        ) : (
          <TextField key={f.key} label={t(`forms.field.${f.key}`)} required={f.required} type={f.type === "date" ? "date" : "text"} inputMode={f.type === "number" ? "decimal" : undefined} value={values[f.key] ?? ""} onChange={set} error={error} />
        );
      })}
    </FormPage>
  );
}
