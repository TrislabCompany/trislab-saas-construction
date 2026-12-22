import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowLeft, Pencil } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { ExpiryLine } from "@/components/expiry-line";
import { FilesPanel } from "@/components/files-panel";
import { Fact, SelectField, TextField } from "@/components/form-kit";
import { HoursGrid } from "@/components/hours-grid";
import { NumberInput } from "@/components/number-input";
import { useFormat } from "@/hooks/use-format";
import { listSiteRefs, useConstruction } from "@/mocks/construction";
import { hoursOfWorker, setHours, useHrm } from "@/mocks/hrm";
import { addDays, today } from "@/mocks/util";
import { slugOf } from "@/pages/hrm/kinds";
import { NotFoundPage } from "@/pages/not-found";

// A person, and their hours: where each came from (the site diary, the schedule, or typed), and a form on the page to
// add hours by hand for a day, for the people who do not type their own (a subcontractor's, a student's).
export function PersonPage() {
  const { t } = useTranslation("hrm");
  const { number } = useFormat();
  const { workerId } = useParams();
  const hrm = useHrm();
  useConstruction();
  const worker = hrm.workers.find((w) => w.id === workerId);
  const sites = listSiteRefs();
  const [siteId, setSiteId] = useState(sites[0]?.id ?? "");
  const [day, setDay] = useState(today());
  const [value, setValue] = useState(8);
  if (!worker) return <NotFoundPage />;

  const base = `/hrm/${slugOf(worker.kind)}`;
  const since = addDays(today(), -28);
  const recent = hoursOfWorker(hrm, worker.id).filter((h) => h.date >= since).sort((a, b) => b.date.localeCompare(a.date));
  const total = recent.reduce((sum, h) => sum + h.hours, 0);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      <div className="space-y-3">
        <Link to={base} className="inline-flex min-h-[var(--control-h)] items-center gap-2 text-base font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-5" aria-hidden="true" />
          {t(`${worker.kind}.title`)}
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="font-display text-3xl font-semibold leading-tight">{worker.name}</h1>
            <p className="flex items-center gap-2 text-base text-muted-foreground">
              {worker.role}
              {!worker.active && <Badge variant="outline">{t("inactive")}</Badge>}
            </p>
          </div>
          <Button asChild variant="outline" className="min-h-[var(--control-h)]">
            <Link to={`${base}/${worker.id}/edit`}>
              <Pencil aria-hidden="true" />
              {t("edit")}
            </Link>
          </Button>
        </div>
      </div>
      <dl className="grid gap-4 sm:grid-cols-3">
        <Fact label={t("form.phone")}>{worker.phone || "–"}</Fact>
        <Fact label={t("form.email")}>{worker.email || "–"}</Fact>
        <Fact label={t("detail.organisation")}>{worker.organisation || "–"}</Fact>
      </dl>

      <section aria-labelledby="p-expiry" className="space-y-2 rounded-md border border-border bg-card p-4">
        <h2 id="p-expiry" className="font-display text-xl font-semibold">
          {t("expiry.title")}
        </h2>
        {worker.expiries.length === 0 ? (
          <p className="text-muted-foreground">{t("expiry.none")}</p>
        ) : (
          <ul className="space-y-2">
            {[...worker.expiries].sort((a, b) => a.on.localeCompare(b.on)).map((e) => (
              <li key={e.id} className="flex justify-end">
                <ExpiryLine expiry={e} name={t(`expiry.${e.kind as "workVisa"}`)} reminder />
              </li>
            ))}
          </ul>
        )}
        <Link to={`${base}/${worker.id}/edit`} className="inline-flex min-h-[var(--control-h)] items-center text-base font-medium text-primary-text hover:underline">
          {t("expiry.edit")}
        </Link>
      </section>

      <FilesPanel level="person" refId={worker.id} refLabel={worker.name} kinds={["certificate", "proof", "contract", "other"]} who="Luka Kranjc" />

      <section aria-labelledby="p-hours" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="p-hours" className="font-display text-xl font-semibold">
            {t("detail.hours")}
          </h2>
          <p className="text-base tabular-nums">{t("detail.hoursTotal", { hours: number(total) })}</p>
        </div>
        {recent.length === 0 && <p className="text-muted-foreground">{t("detail.noHours")}</p>}
        <HoursGrid hours={recent} weeks={4} sourceLabel={(s) => t(`source.${s}`)} />
        <Link to={`/hrm/hours?worker=${worker.id}`} className="inline-flex min-h-[var(--control-h)] items-center text-base font-medium text-primary-text hover:underline">
          {t("detail.openWeek")}
        </Link>
      </section>

      <section aria-labelledby="p-add" className="space-y-3 rounded-md border border-border p-4">
        <h2 id="p-add" className="font-display text-xl font-semibold">
          {t("detail.addHours")}
        </h2>
        <p className="text-sm text-muted-foreground">{t("detail.addHoursHint")}</p>
        <form
          noValidate
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const site = sites.find((s) => s.id === siteId);
            if (!site || value <= 0) return;
            setHours(worker.id, site, day, Math.min(value, 24));
            toast.success(t("detail.hoursAdded", { name: worker.name }));
          }}
        >
          <SelectField label={t("detail.site")} value={siteId} onChange={setSiteId} options={sites.map((s) => ({ id: s.id, label: s.name }))} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label={t("detail.day")} type="date" value={day} onChange={setDay} />
            <div className="space-y-1.5">
              <p className="text-sm font-medium">{t("detail.hoursLabel")}</p>
              <NumberInput value={value} label={t("detail.hoursLabel")} onCommit={setValue} className="text-left" />
            </div>
          </div>
          <Button type="submit" className="min-h-[var(--control-h)] w-full sm:w-auto">
            {t("detail.addHoursSave")}
          </Button>
        </form>
      </section>
    </div>
  );
}
