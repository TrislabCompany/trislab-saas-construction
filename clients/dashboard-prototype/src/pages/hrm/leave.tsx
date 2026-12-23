import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { CalendarOff, Check, Plus, Trash2, X } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { Panel } from "@/components/charts";
import { FormPage, SelectField, TextField, useTried } from "@/components/form-kit";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState, ListToolbar, RowAction } from "@/components/list-kit";
import { useFormat } from "@/hooks/use-format";
import { useCalendar, workDaysBetween } from "@/mocks/calendar";
import { ME, useHrm } from "@/mocks/hrm";
import { LEAVE_KINDS, cancelRequest, decideRequest, leftIn, saveRequest, takenIn, useLeave, type LeaveKind, type LeaveStatus } from "@/mocks/leave";
import { addDays, today } from "@/mocks/util";
import { Pager } from "@/components/pager";
import { usePaged } from "@/lib/use-paged";

const STATUSES: ("all" | LeaveStatus)[] = ["all", "pending", "approved", "rejected"];

// Leave of the people of the firm: what each has and has left this year, and the requests with who decides on them. A
// request counts working days only: weekends, public holidays and the days the firm is closed are not taken from a person.
export function LeavePage() {
  const { t } = useTranslation("hrm");
  const { date, number, canSee } = useFormat();
  // Leave is private (a reason can be an illness): without the "everyone" component a person sees their own balance and requests, and decides nothing.
  const everyone = canSee("hrm.leave.everyone");
  const leave = useLeave();
  const { workers } = useHrm();
  const [status, setStatus] = useState<"all" | LeaveStatus>("all");
  const [query, setQuery] = useState("");
  const year = new Date().getFullYear();
  const crew = workers.filter((w) => w.active && w.kind === "employee" && (everyone || w.id === ME));
  const visible = leave.requests.filter((r) => everyone || r.workerId === ME);
  const shown = visible.filter((r) => (status === "all" || r.status === status) && r.workerName.toLowerCase().includes(query.trim().toLowerCase()));
  const balances = usePaged(crew);
  const pending = visible.filter((r) => r.status === "pending").length;

  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to="/hrm/leave/new">
        <Plus aria-hidden="true" />
        {t("leave.new")}
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={CalendarOff} title={t("leave.title")} description={<span aria-live="polite">{t("leave.pending", { count: pending })}</span>}>
        {add}
      </EntityPageHeader>

      <Panel id="leave-balance" title={t("leave.balance", { year })}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[28rem] text-left text-base tabular-nums">
            <thead>
              <tr className="border-b border-border-strong text-sm text-muted-foreground">
                <th scope="col" className="py-2 pr-3 font-medium">
                  {t("leave.person")}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  {t("leave.entitled")}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  {t("leave.taken")}
                </th>
                <th scope="col" className="py-2 pl-3 text-right font-medium">
                  {t("leave.left")}
                </th>
              </tr>
            </thead>
            <tbody className="zebra">
              {balances.rows.map((w) => (
                <tr key={w.id}>
                  <th scope="row" className="py-2 pr-3 font-medium">
                    <Link to={`/hrm/employees/${w.id}`} className="hover:underline">
                      {w.name}
                    </Link>
                  </th>
                  <td className="px-3 py-2 text-right">{number(leave.entitlement[w.id] ?? 0)}</td>
                  <td className="px-3 py-2 text-right">{number(takenIn(leave, w.id, year))}</td>
                  <td className="py-2 pl-3 text-right font-semibold">{number(leftIn(leave, w.id, year))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager {...balances.pager} />
        </div>
      </Panel>

      <ListToolbar
        search={{ value: query, onChange: setQuery, label: t("leave.search"), placeholder: t("leave.searchPlaceholder") }}
        filter={{ value: status, onChange: (v) => setStatus(v as "all" | LeaveStatus), label: t("leave.statusFilter"), options: STATUSES.map((s) => ({ id: s, label: t(`leave.status.${s}`) })) }}
      />
      {visible.length === 0 ? (
        <EmptyState title={t("leave.empty.title")} hint={t("leave.empty.hint")} action={add} />
      ) : shown.length === 0 ? (
        <EmptyState title={t("noResults.title")} hint={t("noResults.hint")} />
      ) : (
        <DataList>
          {shown.map((r) => (
            <DataRow
              key={r.id}
              title={r.workerName}
              badge={
                <>
                  <Badge variant="outline">{t(`leave.kind.${r.kind}`)}</Badge>
                  <Badge variant={r.status === "approved" ? "success" : r.status === "pending" ? "info" : "outline"}>{t(`leave.status.${r.status}`)}</Badge>
                </>
              }
              meta={`${date(r.from)} – ${date(r.to)} · ${t("leave.days", { count: r.days })}${r.note ? ` · ${r.note}` : ""}`}
              actions={
                <>
                  {r.status === "pending" && everyone && (
                    <>
                      <RowAction
                        label={t("leave.approve", { name: r.workerName })}
                        onClick={() => {
                          decideRequest(r.id, "approved");
                          toast.success(t("leave.approved", { name: r.workerName }));
                        }}
                      >
                        <Check aria-hidden="true" />
                      </RowAction>
                      <RowAction
                        label={t("leave.reject", { name: r.workerName })}
                        onClick={() => {
                          decideRequest(r.id, "rejected");
                          toast(t("leave.rejected", { name: r.workerName }));
                        }}
                      >
                        <X aria-hidden="true" />
                      </RowAction>
                    </>
                  )}
                  <RowAction
                    label={t("leave.cancel", { name: r.workerName })}
                    onClick={() => {
                      cancelRequest(r.id);
                      toast(t("leave.cancelled", { name: r.workerName }));
                    }}
                  >
                    <Trash2 aria-hidden="true" />
                  </RowAction>
                </>
              }
            />
          ))}
        </DataList>
      )}
    </div>
  );
}

export function LeaveFormPage() {
  const { t } = useTranslation("hrm");
  const { t: tc } = useTranslation("common");
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { workers } = useHrm();
  const { canSee } = useFormat();
  const everyone = canSee("hrm.leave.everyone");
  const calendar = useCalendar();
  const { tried, attempt } = useTried();
  const people = workers.filter((w) => w.active && w.kind !== "subcontractor" && (everyone || w.id === ME));
  const [form, setForm] = useState({ workerId: everyone ? (params.get("worker") ?? "") : ME, kind: "annual" as LeaveKind, from: addDays(today(), 14), to: addDays(today(), 18), note: "" });
  const days = form.to < form.from ? 0 : workDaysBetween(calendar, form.from, form.to);
  const missing = form.workerId === "";
  const order = form.to < form.from;

  return (
    <FormPage
      title={t("leave.form.title")}
      description={t("leave.form.hint")}
      backTo="/hrm/leave"
      backLabel={t("leave.title")}
      submitLabel={t("leave.form.save")}
      onSubmit={() => {
        attempt();
        const person = people.find((w) => w.id === form.workerId);
        if (!person || order || days === 0) return false;
        saveRequest({ workerId: person.id, workerName: person.name, kind: form.kind, from: form.from, to: form.to, days, note: form.note.trim() });
        toast.success(t("leave.form.saved"));
        void navigate("/hrm/leave");
      }}
    >
      <SelectField label={t("leave.person")} required value={form.workerId} onChange={(workerId) => setForm({ ...form, workerId })} options={people.map((w) => ({ id: w.id, label: w.name }))} placeholder={t("leave.choosePerson")} error={tried && missing && tc("form.required")} />
      <SelectField label={t("leave.form.kind")} value={form.kind} onChange={(kind) => setForm({ ...form, kind: kind as LeaveKind })} options={LEAVE_KINDS.map((k) => ({ id: k, label: t(`leave.kind.${k}`) }))} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={t("leave.form.from")} type="date" required value={form.from} onChange={(from) => setForm({ ...form, from })} />
        <TextField label={t("leave.form.to")} type="date" required value={form.to} onChange={(to) => setForm({ ...form, to })} error={tried && order && t("leave.form.order")} />
      </div>
      <p className="rounded-md bg-surface-4 px-3 py-2 text-base" aria-live="polite">
        {days === 0 && !order ? t("leave.form.noDays") : t("leave.form.count", { count: days })}
      </p>
      <TextField label={t("leave.form.note")} value={form.note} onChange={(note) => setForm({ ...form, note })} />
    </FormPage>
  );
}
