import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { MapPin, Plus } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState, ListToolbar } from "@/components/list-kit";
import { SiteStatusBadge } from "@/components/site-status-badge";
import { useFormat } from "@/hooks/use-format";
import { SITE_STATUSES, useConstruction, type SiteStatus } from "@/mocks/construction";

type Filter = "all" | SiteStatus;

export function SitesPage() {
  const { t } = useTranslation("construction");
  const { date } = useFormat();
  const { sites, defects } = useConstruction();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return sites.filter((s) => (filter === "all" || s.status === filter) && (needle === "" || `${s.name} ${s.address} ${s.customer?.name ?? ""}`.toLowerCase().includes(needle)));
  }, [sites, query, filter]);

  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to="/construction/sites/new">
        <Plus aria-hidden="true" />
        {t("sites.new")}
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={MapPin} title={t("sites.title")} description={<span aria-live="polite">{t("sites.count", { count: visible.length })}</span>}>
        {add}
      </EntityPageHeader>
      <ListToolbar
        search={{ value: query, onChange: setQuery, label: t("sites.search.label"), placeholder: t("sites.search.placeholder") }}
        filter={{ value: filter, onChange: (v) => setFilter(v as Filter), label: t("sites.filter.label"), options: [{ id: "all", label: t("sites.filter.all") }, ...SITE_STATUSES.map((s) => ({ id: s, label: t(`siteStatus.${s}`) }))] }}
      />
      {sites.length === 0 ? (
        <EmptyState title={t("sites.empty.title")} hint={t("sites.empty.hint")} action={add} />
      ) : visible.length === 0 ? (
        <EmptyState title={t("sites.noResults.title")} hint={t("sites.noResults.hint")} />
      ) : (
        <DataList>
          {visible.map((s) => {
            const openDefects = defects.filter((d) => d.siteId === s.id && d.status !== "confirmed");
            const open = openDefects.length;
            return (
              <DataRow
                key={s.id}
                to={`/construction/sites/${s.id}`}
                title={s.name}
                badge={<SiteStatusBadge status={s.status} />}
                meta={
                  <>
                    {s.customer?.name ?? t("sites.noCustomer")} · {s.address}
                  </>
                }
                body={<span className="text-sm text-muted-foreground">{t("sites.dates", { from: date(s.startOn), to: date(s.endOn) })}</span>}
                // Almost every site has some open defect; only one with a critical defect is marked, or the mark says nothing.
                sign={openDefects.some((d) => d.severity === "critical") ? "stop" : undefined}
                aside={open > 0 ? <span className="text-sm font-medium">{t("sites.openDefects", { count: open })}</span> : undefined}
              />
            );
          })}
        </DataList>
      )}
    </div>
  );
}
