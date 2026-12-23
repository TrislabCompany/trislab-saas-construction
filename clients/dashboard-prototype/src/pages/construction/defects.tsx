import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Check, Plus, ShieldAlert } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { NativeSelect } from "@/components/controls";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState, ListToolbar, RowAction } from "@/components/list-kit";
import { useFormat } from "@/hooks/use-format";
import { Crumbs } from "@/components/form-kit";
import { useSiteTrail } from "@/components/site-trail";
import { DEFECT_STATUSES, setDefectStatus, useConstruction, type DefectStatus } from "@/mocks/construction";

type Filter = "all" | DefectStatus;

// Defects of the sites: what was found, how bad, who fixes it and until when, followed until the investor confirms it.
export function DefectsPage() {
  const { t } = useTranslation("construction");
  const { date } = useFormat();
  const [params, setParams] = useSearchParams();
  const { defects, sites } = useConstruction();
  const site = params.get("site") ?? "all";
  const { trail, query: siteQuery } = useSiteTrail("defects");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return defects
      .filter((d) => (site === "all" || d.siteId === site) && (filter === "all" || d.status === filter))
      .filter((d) => needle === "" || `${d.title} ${d.description} ${d.assignee?.name ?? ""}`.toLowerCase().includes(needle))
      .sort((a, b) => b.reportedOn.localeCompare(a.reportedOn));
  }, [defects, site, query, filter]);

  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to={site === "all" ? "/construction/defects/new" : `/construction/defects/new?site=${site}`}>
        <Plus aria-hidden="true" />
        {t("defects.new")}
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      {trail && <Crumbs items={trail} />}
      <EntityPageHeader icon={ShieldAlert} title={t("defects.title")} description={t("defects.description")}>
        {add}
      </EntityPageHeader>
      <ListToolbar
        search={{ value: query, onChange: setQuery, label: t("defects.search.label"), placeholder: t("defects.search.placeholder") }}
        filter={{ value: filter, onChange: (v) => setFilter(v as Filter), label: t("defects.filter.label"), options: [{ id: "all", label: t("defects.filter.all") }, ...DEFECT_STATUSES.map((s) => ({ id: s, label: t(`defectStatus.${s}`) }))] }}
      >
        <NativeSelect aria-label={t("filter.site")} value={site} onChange={(e) => (e.target.value === "all" ? setParams({}) : setParams({ site: e.target.value }))} className="w-full sm:w-auto sm:max-w-72">
          <option value="all">{t("filter.allSites")}</option>
          {sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </NativeSelect>
      </ListToolbar>
      {visible.length === 0 ? (
        <EmptyState title={t("defects.empty.title")} hint={t("defects.empty.hint")} action={add} />
      ) : (
        <DataList>
          {visible.map((d) => (
            <DataRow
              key={d.id}
              to={`/construction/defects/${d.id}${siteQuery}`}
              title={d.title}
              badge={
                <>
                  <Badge variant={d.severity === "critical" ? "danger" : d.severity === "major" ? "warning" : "outline"}>{t(`severity.${d.severity}`)}</Badge>
                  <Badge variant="outline">{t(`defectStatus.${d.status}`)}</Badge>
                </>
              }
              meta={`${sites.find((s) => s.id === d.siteId)?.name ?? ""} · ${t("defects.reported", { date: date(d.reportedOn) })}${d.assignee ? ` · ${d.assignee.name}` : ""}`}
              marked={d.severity === "critical" && d.status !== "confirmed"}
              aside={
                d.status === "fixed" ? (
                  <RowAction
                    label={t("defects.confirm", { title: d.title })}
                    onClick={() => {
                      setDefectStatus(d.id, "confirmed");
                      toast.success(t("defects.confirmed"));
                    }}
                  >
                    <Check aria-hidden="true" />
                  </RowAction>
                ) : undefined
              }
            />
          ))}
        </DataList>
      )}
    </div>
  );
}
