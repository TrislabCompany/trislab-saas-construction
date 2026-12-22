import { useId, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Copy, Lock, LockOpen, Plus, Send, Timer } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { NativeSelect } from "@/components/controls";
import { NumberInput } from "@/components/number-input";
import { EntityPageHeader } from "@/components/list";
import {
  addDays,
  addHoursProject,
  copyWeek,
  reopenWeek,
  setHours,
  submitWeek,
  today,
  useDb,
  weekStart,
} from "@/mocks/store";

// The hours of one person, a week at a time: a row for each project, a cell for each day. The same markup is a table on a
// desktop and a stack on a phone, because a cell is a labelled field with a 44 px target either way.
export function HoursPage() {
  const { t, i18n } = useTranslation("hours");
  const uid = useId();
  const [params] = useSearchParams();
  const db = useDb();
  const [week, setWeek] = useState(() => weekStart(today()));
  const [pick, setPick] = useState("");

  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const submitted = db.submittedWeeks.includes(week);
  const inWeek = db.hours.filter((h) => h.date >= week && h.date < addDays(week, 7));
  const fromLink = params.get("project");
  const shownIds = [...new Set([...inWeek.map((h) => h.projectId), ...db.hoursProjects, ...(fromLink ? [fromLink] : [])])].filter((id) =>
    db.projects.some((p) => p.id === id),
  );
  const shown = shownIds.map((id) => db.projects.find((p) => p.id === id)!);
  const candidates = db.projects.filter((p) => !shownIds.includes(p.id) && (p.status === "accepted" || p.status === "building" || p.status === "sent"));

  const hoursOf = (projectId: string, date: string) => inWeek.find((h) => h.projectId === projectId && h.date === date)?.hours ?? 0;
  const dayTotal = (date: string) => inWeek.filter((h) => h.date === date).reduce((sum, h) => sum + h.hours, 0);
  const total = inWeek.reduce((sum, h) => sum + h.hours, 0);

  const dayLabel = new Intl.DateTimeFormat(i18n.language, { weekday: "short", day: "numeric" });
  const dayLong = new Intl.DateTimeFormat(i18n.language, { weekday: "long", day: "numeric", month: "long" });
  const range = new Intl.DateTimeFormat(i18n.language, { day: "numeric", month: "short" });
  const numberFormat = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 });
  const at = (date: string) => new Date(`${date}T12:00:00`);
  const thisWeek = weekStart(today());
  const previousWeek = addDays(week, -7);
  const previousHasHours = db.hours.some((h) => h.date >= previousWeek && h.date < week);

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={Timer} title={t("title")} description={t("description")} />

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="icon" className="size-11" aria-label={t("week.previous")} onClick={() => setWeek(addDays(week, -7))}>
          <ChevronLeft aria-hidden="true" />
        </Button>
        <h2 className="min-w-48 text-center font-display text-2xl font-semibold" aria-live="polite">
          {range.format(at(week))} – {range.format(at(addDays(week, 6)))} {at(week).getFullYear()}
        </h2>
        <Button variant="outline" size="icon" className="size-11" aria-label={t("week.next")} onClick={() => setWeek(addDays(week, 7))}>
          <ChevronRight aria-hidden="true" />
        </Button>
        {week !== thisWeek && (
          <Button variant="ghost" className="min-h-11" onClick={() => setWeek(thisWeek)}>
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

      {shown.length === 0 ? (
        <div className="rounded-md border border-dashed border-border-strong px-6 py-12 text-center">
          <h2 className="font-display text-2xl font-semibold">{t("empty.title")}</h2>
          <p className="mt-1 text-muted-foreground">{t("empty.hint")}</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {shown.map((project) => {
            const rowTotal = days.reduce((sum, d) => sum + hoursOf(project.id, d), 0);
            return (
              <li key={project.id} className="space-y-2 rounded-md border border-border-strong bg-card p-3 lg:p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="min-w-0 font-display text-xl font-semibold leading-tight">{project.name}</p>
                  <p className="shrink-0 text-base font-medium tabular-nums">{t("rowTotal", { hours: numberFormat.format(rowTotal) })}</p>
                </div>
                <div className="grid grid-cols-7 gap-1 lg:gap-3">
                  {days.map((date) => (
                    <div key={date} className="min-w-0 space-y-1">
                      <p className="truncate text-center text-xs font-medium text-muted-foreground lg:text-sm" aria-hidden="true">
                        {dayLabel.format(at(date))}
                      </p>
                      <NumberInput
                        value={hoursOf(project.id, date)}
                        disabled={submitted}
                        blankZero
                        label={t("cell", { project: project.name, day: dayLong.format(at(date)) })}
                        onCommit={(value) => setHours(project.id, date, Math.min(value, 24))}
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
          <div className="flex items-end gap-2">
            <div>
              <label htmlFor={`${uid}-add`} className="mb-1 block text-sm font-medium text-muted-foreground">
                {t("add.label")}
              </label>
              <NativeSelect id={`${uid}-add`} value={pick} onChange={(e) => setPick(e.target.value)} className="w-64 max-w-full">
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
              className="min-h-11"
              disabled={pick === ""}
              onClick={() => {
                addHoursProject(pick);
                setPick("");
              }}
            >
              <Plus aria-hidden="true" />
              {t("add.button")}
            </Button>
          </div>
        )}
        <div className="ml-auto flex flex-wrap gap-3">
          {!submitted && previousHasHours && (
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => {
                copyWeek(previousWeek, week);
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
              size="lg"
              className="min-h-11"
              onClick={() => {
                reopenWeek(week);
                toast(t("toast.reopened"));
              }}
            >
              <LockOpen aria-hidden="true" />
              {t("reopen")}
            </Button>
          ) : (
            <Button
              size="lg"
              className="min-h-11"
              disabled={total === 0}
              onClick={() => {
                submitWeek(week);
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
