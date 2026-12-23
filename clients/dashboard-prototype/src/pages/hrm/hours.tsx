import { useId, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Copy, Lock, LockOpen, Plus, Send, Timer } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { NativeSelect } from "@/components/controls";
import { useFormat } from "@/hooks/use-format";
import { NumberInput } from "@/components/number-input";
import { EntityPageHeader } from "@/components/list";
import type { SiteRef } from "@/mocks/contracts";
import { listSiteRefs, useConstruction } from "@/mocks/construction";
import { addHoursSite, copyWeek, ME, reopenWeek, setHours, submitWeek, useHrm, weekKey } from "@/mocks/hrm";
import { addDays, today, weekStart } from "@/mocks/util";

// The hours of one person, a week at a time: a row for each site, a cell for each day. An hour comes from the site diary
// (the people ticked on a day), from a step of the schedule, or is typed here; typing a cell replaces what was there.
// The same markup is a table on a desktop and a stack on a phone, because a cell is a labelled field with a 44 px target.
export function HoursPage() {
  const { t, i18n } = useTranslation("hours");
  const uid = useId();
  const [params, setParams] = useSearchParams();
  const hrm = useHrm();
  useConstruction();
  // Without the "everyone" component a person has their own hours only: no picker, and `?worker=` is ignored.
  const { canSee } = useFormat();
  const everyone = canSee("hrm.hours.everyone");
  const workerId = everyone ? (params.get("worker") ?? ME) : ME;
  const worker = hrm.workers.find((w) => w.id === workerId) ?? hrm.workers[0];
  const [week, setWeek] = useState(() => weekStart(today()));
  const [pick, setPick] = useState("");
  if (!worker) return null;

  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const submitted = hrm.submittedWeeks.includes(weekKey(worker.id, week));
  const mine = hrm.hours.filter((h) => h.workerId === worker.id);
  const inWeek = mine.filter((h) => h.date >= week && h.date < addDays(week, 7));
  const fromLink = params.get("site");
  const known = new Map(listSiteRefs().map((s) => [s.id, s]));
  const rows = new Map<string, SiteRef>();
  for (const h of inWeek) rows.set(h.site.id, h.site);
  for (const s of hrm.extraSites) rows.set(s.id, s);
  if (fromLink && known.has(fromLink)) rows.set(fromLink, known.get(fromLink)!);
  const candidates = [...known.values()].filter((s) => !rows.has(s.id));

  const hoursOf = (siteId: string, date: string) => inWeek.filter((h) => h.site.id === siteId && h.date === date).reduce((sum, h) => sum + h.hours, 0);
  const dayTotal = (date: string) => inWeek.filter((h) => h.date === date).reduce((sum, h) => sum + h.hours, 0);
  const total = inWeek.reduce((sum, h) => sum + h.hours, 0);

  const dayLabel = new Intl.DateTimeFormat(i18n.language, { weekday: "short", day: "numeric" });
  const dayLong = new Intl.DateTimeFormat(i18n.language, { weekday: "long", day: "numeric", month: "long" });
  const range = new Intl.DateTimeFormat(i18n.language, { day: "numeric", month: "short" });
  const numberFormat = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 });
  const at = (date: string) => new Date(`${date}T12:00:00`);
  const thisWeek = weekStart(today());
  const previousWeek = addDays(week, -7);
  const previousHasHours = mine.some((h) => h.date >= previousWeek && h.date < week);

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={Timer} title={t("title")} description={t("description")} />

      {everyone && (
      <div className="max-w-sm">
        <label htmlFor={`${uid}-worker`} className="mb-1 block text-sm font-medium text-muted-foreground">
          {t("worker.label")}
        </label>
        <NativeSelect id={`${uid}-worker`} value={worker.id} onChange={(e) => setParams(e.target.value === ME ? {} : { worker: e.target.value })}>
          {hrm.workers.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </NativeSelect>
      </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="icon" className="size-[var(--control-h)]" aria-label={t("week.previous")} onClick={() => setWeek(addDays(week, -7))}>
          <ChevronLeft aria-hidden="true" />
        </Button>
        <h2 className="min-w-48 text-center font-display text-2xl font-semibold" aria-live="polite">
          {range.format(at(week))} – {range.format(at(addDays(week, 6)))} {at(week).getFullYear()}
        </h2>
        <Button variant="outline" size="icon" className="size-[var(--control-h)]" aria-label={t("week.next")} onClick={() => setWeek(addDays(week, 7))}>
          <ChevronRight aria-hidden="true" />
        </Button>
        {week !== thisWeek && (
          <Button variant="ghost" className="min-h-[var(--control-h)]" onClick={() => setWeek(thisWeek)}>
            {t("week.current")}
          </Button>
        )}
        <div className="ml-auto flex items-center gap-3">
          <Badge variant={submitted ? "success" : "outline"} className="gap-1.5 text-sm">
            {submitted ? <Lock className="size-4" aria-hidden="true" /> : <LockOpen className="size-4" aria-hidden="true" />}
            {submitted ? t("status.submitted") : t("status.open")}
          </Badge>
          <p className="font-display text-2xl font-semibold tabular-nums" aria-live="polite">
            {t("total", { hours: numberFormat.format(total) })}
          </p>
        </div>
      </div>

      {rows.size === 0 ? (
        <div className="rounded-md border border-dashed border-border-strong px-6 py-12 text-center">
          <h2 className="font-display text-2xl font-semibold">{t("empty.title")}</h2>
          <p className="mt-1 text-muted-foreground">{t("empty.hint")}</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {[...rows.values()].map((site) => {
            const rowTotal = days.reduce((sum, d) => sum + hoursOf(site.id, d), 0);
            const fromDiary = inWeek.some((h) => h.site.id === site.id && h.source === "diary");
            return (
              <li key={site.id} className="space-y-2 rounded-md border border-border-strong bg-card p-3 lg:p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="min-w-0 font-display text-xl font-semibold leading-tight">{site.name}</p>
                  <p className="shrink-0 text-base font-medium tabular-nums">{t("rowTotal", { hours: numberFormat.format(rowTotal) })}</p>
                </div>
                {fromDiary && <p className="text-sm text-muted-foreground">{t("fromDiary")}</p>}
                <div className="grid grid-cols-7 gap-1 lg:gap-3">
                  {days.map((date) => (
                    <div key={date} className="min-w-0 space-y-1">
                      <p className="truncate text-center text-xs font-medium text-muted-foreground lg:text-sm" aria-hidden="true">
                        {dayLabel.format(at(date))}
                      </p>
                      <NumberInput
                        value={hoursOf(site.id, date)}
                        disabled={submitted}
                        blankZero
                        label={t("cell", { project: site.name, day: dayLong.format(at(date)) })}
                        onCommit={(value) => setHours(worker.id, site, date, Math.min(value, 24))}
                        className="px-1 text-center lg:px-3"
                      />
                    </div>
                  ))}
                </div>
              </li>
            );
          })}
          <li className="rounded-md border-2 border-foreground p-3 lg:p-4">
            <div className="grid grid-cols-7 gap-1 lg:gap-3">
              {days.map((date) => (
                <div key={date} className="min-w-0 text-center">
                  <p className="truncate text-xs font-medium text-muted-foreground lg:text-sm">{dayLabel.format(at(date))}</p>
                  <p className="font-display text-lg font-semibold tabular-nums lg:text-xl">{numberFormat.format(dayTotal(date))}</p>
                </div>
              ))}
            </div>
          </li>
        </ul>
      )}

      <div className="flex flex-wrap items-end gap-3">
        {!submitted && candidates.length > 0 && (
          <div className="flex w-full items-end gap-2 sm:w-auto">
            <div className="min-w-0 flex-1">
              <label htmlFor={`${uid}-add`} className="mb-1 block text-sm font-medium text-muted-foreground">
                {t("add.label")}
              </label>
              <NativeSelect id={`${uid}-add`} value={pick} onChange={(e) => setPick(e.target.value)} className="w-full sm:w-64">
                <option value="">{t("add.placeholder")}</option>
                {candidates.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <Button
              variant="outline"
              className="min-h-[var(--control-h)]"
              disabled={pick === ""}
              onClick={() => {
                const site = known.get(pick);
                if (site) addHoursSite(site);
                setPick("");
              }}
            >
              <Plus aria-hidden="true" />
              {t("add.button")}
            </Button>
          </div>
        )}
        <div className="flex w-full flex-wrap gap-3 sm:ml-auto sm:w-auto">
          {!submitted && previousHasHours && (
            <Button
              variant="outline"
              className="min-h-[var(--control-h)]"
              onClick={() => {
                copyWeek(worker.id, previousWeek, week);
                toast.success(t("toast.copied"));
              }}
            >
              <Copy aria-hidden="true" />
              {t("copy")}
            </Button>
          )}
          {submitted ? (
            <Button
              variant="outline"
              className="min-h-[var(--control-h)]"
              onClick={() => {
                reopenWeek(worker.id, week);
                toast(t("toast.reopened"));
              }}
            >
              <LockOpen aria-hidden="true" />
              {t("reopen")}
            </Button>
          ) : (
            <Button
              className="min-h-[var(--control-h)]"
              disabled={total === 0}
              onClick={() => {
                submitWeek(worker.id, week);
                toast.success(t("toast.submitted", { hours: numberFormat.format(total) }));
              }}
            >
              <Send aria-hidden="true" />
              {t("submit")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
