import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Download, ScrollText } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState, ListToolbar } from "@/components/list-kit";
import { NativeSelect } from "@/components/controls";
import { TREE } from "@/lib/permissions";
import { record, useAudit, type AuditEntry } from "@/prototype/audit";

// The event log of the firm: who did what, and when. Lines are written by the app and are not edited or deleted here.
// The owner reads it to see what happened; for the data protection rules (GDPR) the lines that touch personal data are
// marked and can be shown alone, and the whole log (or what the filters show) is exported as a file.

const FILTERS = ["all", "signIns", "people", "data", "personal"] as const;
type FilterId = (typeof FILTERS)[number];
const PERIODS = [
  { id: "day", hours: 24 },
  { id: "week", hours: 24 * 7 },
  { id: "month", hours: 24 * 30 },
  { id: "all", hours: Infinity },
] as const;
const PAGE = 40;

const inFilter = (e: AuditEntry, f: FilterId) =>
  f === "all" ? true : f === "signIns" ? e.action === "signIn" || e.action === "signOut" : f === "people" ? e.module === "business" : f === "data" ? e.module !== undefined && e.module !== "business" : e.personal;

export function AuditPage() {
  const { t, i18n } = useTranslation("access");
  const lng = i18n.language.startsWith("sl") ? "sl" : "en";
  const log = useAudit();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterId>("all");
  const [period, setPeriod] = useState<(typeof PERIODS)[number]["id"]>("month");
  const [person, setPerson] = useState("");
  const [shown, setShown] = useState(PAGE);
  // "Last 24 hours" counts from when the page was opened, so a list does not shift under the reader.
  const [opened] = useState(() => Date.now());

  const people = useMemo(() => [...new Map(log.map((e) => [e.actorId, e.actorName])).entries()].sort((a, b) => a[1].localeCompare(b[1])), [log]);
  const placeOf = (e: AuditEntry) => {
    const m = TREE.find((x) => x.id === e.module);
    const f = m?.features.find((x) => x.id === e.feature);
    return m ? (f ? `${m[lng]} › ${f[lng]}` : m[lng]) : "";
  };
  const actionOf = (e: AuditEntry) => t(`audit.action.${e.action}` as never, { defaultValue: e.action });

  const rows = useMemo(() => {
    const hours = PERIODS.find((p) => p.id === period)?.hours ?? Infinity;
    const since = opened - hours * 3_600_000;
    const needle = query.trim().toLowerCase();
    return log.filter(
      (e) =>
        inFilter(e, filter) &&
        (person === "" || e.actorId === person) &&
        Date.parse(e.at) >= since &&
        (needle === "" || `${e.actorName} ${actionOf(e)} ${placeOf(e)} ${e.target ?? ""}`.toLowerCase().includes(needle)),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the labels follow the language, which re-renders the page
  }, [log, filter, period, person, query, lng]);

  const when = (iso: string) => new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));

  const exportFile = () => {
    const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const header = [t("audit.col.time"), t("audit.col.person"), t("audit.col.action"), t("audit.col.place"), t("audit.col.target"), t("audit.col.personal")].map(cell).join(";");
    const lines = rows.map((e) => [e.at, e.actorName, actionOf(e), placeOf(e), e.target ?? "", e.personal ? t("audit.yes") : t("audit.no")].map(cell).join(";"));
    const blob = new Blob([`\uFEFF${[header, ...lines].join("\r\n")}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dnevnik-dogodkov-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    record({ action: "auditExported", module: "business", feature: "audit" });
    toast.success(t("audit.exported", { count: rows.length }));
  };

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={ScrollText} title={t("audit.title")} description={t("audit.description")}>
        <Button variant="outline" className="min-h-[var(--control-h)] w-full sm:w-auto" onClick={exportFile} disabled={rows.length === 0}>
          <Download aria-hidden="true" />
          {t("audit.export")}
        </Button>
      </EntityPageHeader>

      <ListToolbar
        search={{ value: query, onChange: (v) => { setQuery(v); setShown(PAGE); }, label: t("audit.search"), placeholder: t("audit.searchPlaceholder") }}
        filter={{ value: filter, onChange: (v) => { setFilter(v as FilterId); setShown(PAGE); }, label: t("audit.filter"), options: FILTERS.map((f) => ({ id: f, label: t(`audit.filters.${f}`) })) }}
      >
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>{t("audit.person")}</span>
          <NativeSelect value={person} onChange={(e) => { setPerson(e.target.value); setShown(PAGE); }} className="min-w-44">
            <option value="">{t("audit.everyone")}</option>
            {people.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </NativeSelect>
        </label>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>{t("audit.period")}</span>
          <NativeSelect value={period} onChange={(e) => { setPeriod(e.target.value as typeof period); setShown(PAGE); }} className="min-w-36">
            {PERIODS.map((p) => (
              <option key={p.id} value={p.id}>
                {t(`audit.periods.${p.id}`)}
              </option>
            ))}
          </NativeSelect>
        </label>
      </ListToolbar>

      <p aria-live="polite" className="text-muted-foreground">
        {t("audit.count", { count: rows.length })}
      </p>

      {rows.length === 0 ? (
        <EmptyState title={t("audit.empty.title")} hint={t("audit.empty.hint")} />
      ) : (
        <>
          <DataList>
            {rows.slice(0, shown).map((e) => (
              <DataRow
                key={e.id}
                title={actionOf(e)}
                badge={e.personal ? <Badge variant="warning">{t("audit.personalBadge")}</Badge> : undefined}
                meta={[e.actorName, placeOf(e), e.target].filter(Boolean).join(" · ")}
                aside={<time dateTime={e.at} className="text-sm text-muted-foreground">{when(e.at)}</time>}
              />
            ))}
          </DataList>
          {shown < rows.length && (
            <Button variant="outline" className="min-h-[var(--control-h)]" onClick={() => setShown(shown + PAGE)}>
              {t("audit.more", { count: Math.min(PAGE, rows.length - shown) })}
            </Button>
          )}
        </>
      )}
    </div>
  );
}
