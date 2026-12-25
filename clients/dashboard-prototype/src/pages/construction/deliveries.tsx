import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PackageCheck, Plus } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { NativeSelect } from "@/components/controls";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState, ListToolbar } from "@/components/list-kit";
import { useFormat } from "@/hooks/use-format";
import { Crumbs } from "@/components/form-kit";
import { useSiteTrail } from "@/components/site-trail";
import { useConstruction } from "@/mocks/construction";

// The delivery notes (dobavnice) of the sites: what a supplier brought, when, and who took it over.
export function DeliveriesPage() {
  const { t } = useTranslation("construction");
  const { date, number, moneyOf, canSee } = useFormat();
  const money = moneyOf("construction.deliveries.amounts");
  const [params, setParams] = useSearchParams();
  const { deliveries, sites } = useConstruction();
  const site = params.get("site") ?? "all";
  const { trail, query: siteQuery } = useSiteTrail("deliveries");
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return deliveries
      .filter((d) => site === "all" || d.siteId === site)
      .filter((d) => needle === "" || `${d.number} ${d.supplier} ${d.lines.map((l) => l.description).join(" ")}`.toLowerCase().includes(needle))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [deliveries, site, query]);

  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to={site === "all" ? "/construction/deliveries/new" : `/construction/deliveries/new?site=${site}`}>
        <Plus aria-hidden="true" />
        {t("deliveries.new")}
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      {trail && <Crumbs items={trail} />}
      <EntityPageHeader icon={PackageCheck} title={t("deliveries.title")} description={t("deliveries.description")}>
        {add}
      </EntityPageHeader>
      <ListToolbar search={{ value: query, onChange: setQuery, label: t("deliveries.search.label"), placeholder: t("deliveries.search.placeholder") }}>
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
        <EmptyState title={t("deliveries.empty.title")} hint={t("deliveries.empty.hint")} action={add} />
      ) : (
        <DataList>
          {visible.map((d) => (
            <DataRow
              key={d.id}
              to={`/construction/deliveries/${d.id}${siteQuery}`}
              title={`${d.number} · ${d.supplier}`}
              meta={`${date(d.date)} · ${sites.find((s) => s.id === d.siteId)?.name ?? ""}`}
              body={<span className="text-sm text-muted-foreground">{d.lines.map((l) => `${l.description}: ${number(l.quantity)} ${l.unit}`).join(" · ")}</span>}
              badge={<Badge variant={d.paidOn ? "success" : "outline"}>{d.paidOn ? t("deliveries.paid") : t("deliveries.unpaid")}</Badge>}
              aside={
                <div>
                  {canSee("construction.deliveries.amounts") && <p className="font-display text-xl font-semibold">{money(d.amount)}</p>}
                  <p className="text-sm text-muted-foreground">{d.receivedBy ? t("deliveries.receivedBy", { name: d.receivedBy.name }) : t("deliveries.noReceiver")}</p>
                </div>
              }
              marked={d.note !== ""}
            />
          ))}
        </DataList>
      )}
    </div>
  );
}
