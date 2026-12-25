import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { GraduationCap, Plus, UserRound, Wrench, type LucideIcon } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { ExpiryLine } from "@/components/expiry-line";
import { EntityPageHeader } from "@/components/list";
import { firstToWatch } from "@/lib/expiry";
import { DataList, DataRow, EmptyState, ListToolbar } from "@/components/list-kit";
import type { WorkerKind } from "@/mocks/contracts";
import { useHrm } from "@/mocks/hrm";
import { slugOf } from "@/pages/hrm/kinds";

const ICON: Record<WorkerKind, LucideIcon> = { employee: UserRound, subcontractor: Wrench, student: GraduationCap };

// One list for the three kinds of people of the firm: the employees, the subcontractors and the students. The kind is the
// address (/hrm/employees); the rows, the search and the form are the same, so a kind is one line of data, not a new screen.
export function PeoplePage({ kind }: { kind: WorkerKind }) {
  const { t } = useTranslation("hrm");
  const { workers } = useHrm();
  const [query, setQuery] = useState("");
  const base = `/hrm/${slugOf(kind)}`;
  const ofKind = workers.filter((w) => w.kind === kind);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return ofKind.filter((w) => needle === "" || `${w.name} ${w.role} ${w.organisation}`.toLowerCase().includes(needle));
  }, [ofKind, query]);

  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to={`${base}/new`}>
        <Plus aria-hidden="true" />
        {t(`${kind}.new`)}
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={ICON[kind]} title={t(`${kind}.title`)} description={<span aria-live="polite">{t(`${kind}.count`, { count: visible.length })}</span>}>
        {add}
      </EntityPageHeader>
      <ListToolbar search={{ value: query, onChange: setQuery, label: t("search.label"), placeholder: t("search.placeholder") }} />
      {ofKind.length === 0 ? (
        <EmptyState title={t(`${kind}.empty.title`)} hint={t(`${kind}.empty.hint`)} action={add} />
      ) : visible.length === 0 ? (
        <EmptyState title={t("noResults.title")} hint={t("noResults.hint")} />
      ) : (
        <DataList>
          {visible.map((w) => {
            const watch = firstToWatch(w.expiries);
            return (
              <DataRow
                key={w.id}
                to={`${base}/${w.id}`}
                title={w.name}
                badge={
                  <>
                    {!w.active && <Badge variant="outline">{t("inactive")}</Badge>}
                    {w.expiries.some((e) => e.kind === "workVisa") && <Badge variant="info">{t("expiry.workVisa")}</Badge>}
                  </>
                }
                meta={[w.role, w.organisation, w.phone].filter(Boolean).join(" · ")}
                marked={watch !== null}
                aside={watch ? <ExpiryLine expiry={watch} name={t(`expiry.${watch.kind as "workVisa"}`)} /> : undefined}
              />
            );
          })}
        </DataList>
      )}
    </div>
  );
}
