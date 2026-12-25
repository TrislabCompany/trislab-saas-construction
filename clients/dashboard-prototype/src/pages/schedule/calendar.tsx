import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { Button, cn } from "@trislabcompany/framework-ui";
import { Panel } from "@/components/charts";
import { FormPage, TextField, useTried } from "@/components/form-kit";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState, RowAction } from "@/components/list-kit";
import { useFormat } from "@/hooks/use-format";
import { closureOn, holidayOn, holidaysOf, removeClosure, saveClosure, useCalendar, workDaysBetween } from "@/mocks/calendar";
import { onLeave, useLeave } from "@/mocks/leave";
import { addDays, today } from "@/mocks/util";

const monthStart = (date: string) => `${date.slice(0, 7)}-01`;
const shiftMonth = (date: string, by: number) => {
  const d = new Date(`${monthStart(date)}T12:00:00`);
  d.setMonth(d.getMonth() + by);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
};

// The firm's calendar: the public holidays of Slovenia, the days everyone is closed, and who is on leave. It is what the
// planner shades and what a leave request counts its days against. A closure is added on its own page.
export function CalendarPage() {
  const { t, i18n } = useTranslation("schedule");
  const { date } = useFormat();
  const calendar = useCalendar();
  const leave = useLeave();
  const [month, setMonth] = useState(monthStart(today()));
  const year = Number(month.slice(0, 4));

  const first = new Date(`${month}T12:00:00`);
  const lead = (first.getDay() + 6) % 7;
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length }, (_, i) => addDays(month, i))];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  const weekdays = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(i18n.language, { weekday: "short" }).format(new Date(`2024-01-0${i + 1}T12:00:00`)));
  const workDays = workDaysBetween(calendar, month, addDays(month, length - 1));

  const special = Array.from({ length }, (_, i) => addDays(month, i)).filter((d) => holidayOn(d) || closureOn(calendar, d) || onLeave(leave, d).length > 0);
  const dayName = new Intl.DateTimeFormat(i18n.language, { weekday: "long", day: "numeric", month: "long" });

  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to="/schedule/calendar/new">
        <Plus aria-hidden="true" />
        {t("calendar.addClosure")}
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={CalendarDays} title={t("calendar.title")} description={t("calendar.description")}>
        {add}
      </EntityPageHeader>

      <section aria-labelledby="cal-month" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 max-sm:w-full">
            <Button variant="outline" size="icon" aria-label={t("calendar.previous")} onClick={() => setMonth(shiftMonth(month, -1))}>
              <ChevronLeft aria-hidden="true" />
            </Button>
            <h2 id="cal-month" className="flex-1 text-center font-display text-xl font-bold first-letter:uppercase sm:min-w-44" aria-live="polite">
              {new Intl.DateTimeFormat(i18n.language, { month: "long", year: "numeric" }).format(first)}
            </h2>
            <Button variant="outline" size="icon" className="size-[var(--control-h)]" aria-label={t("calendar.next")} onClick={() => setMonth(shiftMonth(month, 1))}>
              <ChevronRight aria-hidden="true" />
            </Button>
            <Button variant="ghost" className="min-h-[var(--control-h)]" onClick={() => setMonth(monthStart(today()))}>
              {t("today")}
            </Button>
          </div>
          <p className="text-base text-muted-foreground tabular-nums">{t("calendar.workDays", { count: workDays })}</p>
        </div>

        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
        <div className="data-grid overflow-x-auto max-sm:hidden" role="region" aria-label={t("calendar.title")} tabIndex={0}>
          <table className="w-full min-w-[40rem] table-fixed border-collapse text-left">
            <caption className="sr-only">{t("calendar.title")}</caption>
            <thead>
              <tr>
                {weekdays.map((w) => (
                  <th key={w} scope="col" className="p-2 text-sm font-semibold capitalize">
                    {w}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.map((week, wi) => (
                <tr key={wi} className="align-top">
                  {week.map((d, di) => {
                    if (!d) return <td key={di} className="h-24 border border-border" />;
                    const holiday = holidayOn(d);
                    const closed = closureOn(calendar, d);
                    const away = onLeave(leave, d);
                    const weekend = di >= 5;
                    return (
                      <td
                        key={d}
                        className={cn("h-24 border border-border p-1.5 text-sm", closed ? "hatch" : (holiday || weekend) && "day-off", d === today() && "outline outline-2 -outline-offset-2 outline-ring")}
                      >
                        <span className={cn("font-display text-base font-semibold tabular-nums", d === today() && "text-primary-text")}>{Number(d.slice(8))}</span>
                        {holiday && <p className="mt-0.5 font-medium leading-tight">{t(`holiday.${holiday.key}`)}</p>}
                        {closed && <p className="mt-0.5 font-medium leading-tight">{closed.label}</p>}
                        {away.length > 0 && <p className="mt-0.5 leading-tight text-muted-foreground">{t("calendar.onLeave", { count: away.length })}</p>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* On a phone a month of squares holds no words: the same month as a list of the days that are not ordinary. */}
        <div className="sm:hidden">
          {special.length === 0 ? (
            <p className="border-y border-border py-6 text-base text-muted-foreground">{t("calendar.ordinary")}</p>
          ) : (
            <DataList>
              {special.map((d) => {
                const holiday = holidayOn(d);
                const closed = closureOn(calendar, d);
                const away = onLeave(leave, d);
                const what = [holiday && t(`holiday.${holiday.key}`), closed?.label, away.length > 0 && t("calendar.onLeave", { count: away.length })].filter(Boolean).join(", ");
                return <DataRow key={d} title={dayName.format(new Date(`${d}T12:00:00`))} meta={what} />;
              })}
            </DataList>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel id="cal-closures" title={t("calendar.closures")}>
          {calendar.closures.length === 0 ? (
            <EmptyState title={t("calendar.noClosures")} hint={t("calendar.noClosuresHint")} />
          ) : (
            <DataList>
              {calendar.closures.map((c) => (
                <DataRow
                  key={c.id}
                  title={c.label}
                  meta={`${date(c.from)} – ${date(c.to)}, ${t("days", { count: workDaysBetween({ closures: [] }, c.from, c.to) })}`}
                  actions={
                    <RowAction
                      label={t("calendar.removeClosure", { name: c.label })}
                      onClick={() => {
                        removeClosure(c.id);
                        toast(t("calendar.closureRemoved", { name: c.label }));
                      }}
                    >
                      <Trash2 aria-hidden="true" />
                    </RowAction>
                  }
                />
              ))}
            </DataList>
          )}
        </Panel>
        <Panel id="cal-holidays" title={t("calendar.holidays", { year })}>
          <DataList>
            {holidaysOf(year).map((h) => (
              <DataRow key={h.date} title={t(`holiday.${h.key}`)} meta={new Intl.DateTimeFormat(i18n.language, { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${h.date}T12:00:00`))} />
            ))}
          </DataList>
        </Panel>
      </div>
    </div>
  );
}

export function ClosureFormPage() {
  const { t } = useTranslation("schedule");
  const { t: tc } = useTranslation("common");
  const navigate = useNavigate();
  const { tried, attempt } = useTried();
  const [form, setForm] = useState({ label: "", from: addDays(today(), 7), to: addDays(today(), 9) });
  const missing = form.label.trim() === "";
  const order = form.to < form.from;

  return (
    <FormPage
      title={t("calendar.form.title")}
      description={t("calendar.form.hint")}
      backTo="/schedule/calendar"
      backLabel={t("calendar.title")}
      submitLabel={t("calendar.form.save")}
      onSubmit={() => {
        attempt();
        if (missing || order) return false;
        saveClosure({ label: form.label.trim(), from: form.from, to: form.to });
        toast.success(t("calendar.form.saved"));
        void navigate("/schedule/calendar");
      }}
    >
      <TextField label={t("calendar.form.name")} required value={form.label} onChange={(label) => setForm({ ...form, label })} error={tried && missing && tc("form.required")} autoFocus />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={t("form.startOn")} type="date" required value={form.from} onChange={(from) => setForm({ ...form, from })} />
        <TextField label={t("form.endOn")} type="date" required value={form.to} onChange={(to) => setForm({ ...form, to })} error={tried && order && t("form.datesOrder")} />
      </div>
    </FormPage>
  );
}
