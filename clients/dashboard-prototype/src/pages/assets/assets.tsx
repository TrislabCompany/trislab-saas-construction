import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { MapPin, Plus, Truck, Wrench } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { NativeSelect } from "@/components/controls";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState, ListToolbar } from "@/components/list-kit";
import { ExpiryLine } from "@/components/expiry-line";
import { stateOf } from "@/lib/expiry";
import { GROUP_OF, moveAsset, useAssets, type Asset, type AssetGroup } from "@/mocks/assets";
import { listSiteRefs, useConstruction } from "@/mocks/construction";
import { Pager } from "@/components/pager";
import { usePaged } from "@/lib/use-paged";

// The assets of the firm in two lists, the fleet (vehicles and machines) and the tools: who holds each, the site it is on,
// and every date that expires (registration, vignette, inspection, calibration), each with its own reminders. A date within
// its reminder days, or past, is marked. The tools list also says where every tool is now and moves it from site to site.
export function AssetsPage({ group }: { group: AssetGroup }) {
  const { t } = useTranslation("assets");
  const state = useAssets();
  useConstruction();
  const sites = listSiteRefs();
  const [query, setQuery] = useState("");
  const inGroup = state.assets.filter((a) => GROUP_OF[a.kind] === group);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return inGroup.filter((a) => needle === "" || `${a.name} ${a.identifier} ${a.holder?.name ?? ""} ${a.site?.name ?? ""}`.toLowerCase().includes(needle));
  }, [inGroup, query]);
  const paged = usePaged(visible, query);

  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to={`/assets/${group}/new`}>
        <Plus aria-hidden="true" />
        {t(`${group}.new`)}
      </Link>
    </Button>
  );

  const move = (a: Asset, siteId: string) => {
    const site = sites.find((s) => s.id === siteId) ?? null;
    moveAsset(a.id, site);
    toast.success(site ? t("track.moved", { name: a.name, site: site.name }) : t("track.movedYard", { name: a.name }));
  };

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={group === "fleet" ? Truck : Wrench} title={t(`${group}.title`)} description={<span aria-live="polite">{t(`${group}.count`, { count: visible.length })}</span>}>
        {add}
      </EntityPageHeader>
      <ListToolbar search={{ value: query, onChange: setQuery, label: t("search.label"), placeholder: t("search.placeholder") }} />

      {group === "tools" && inGroup.length > 0 && (
        <section aria-labelledby="where" className="space-y-3 rounded-md border border-border bg-card p-4">
          <h2 id="where" className="flex items-center gap-2 font-display text-xl font-semibold">
            <MapPin className="size-5" aria-hidden="true" />
            {t("track.title")}
          </h2>
          <p className="text-sm text-muted-foreground">{t("track.hint")}</p>
          <ul className="zebra divide-y divide-border">
            {paged.rows.map((a) => (
              <li key={a.id} className="grid items-center gap-2 py-2 sm:grid-cols-[1fr_minmax(0,18rem)]">
                <span className="min-w-0">
                  <span className="block truncate text-base font-medium">{a.name}</span>
                  <span className="block truncate text-sm text-muted-foreground">{a.identifier}</span>
                </span>
                <NativeSelect aria-label={t("track.whereIs", { name: a.name })} value={a.site?.id ?? ""} onChange={(e) => move(a, e.target.value)}>
                  <option value="">{t("yard")}</option>
                  {sites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </NativeSelect>
              </li>
            ))}
          </ul>
          <Pager {...paged.pager} />
        </section>
      )}

      {inGroup.length === 0 ? (
        <EmptyState title={t(`${group}.empty.title`)} hint={t(`${group}.empty.hint`)} action={add} />
      ) : visible.length === 0 ? (
        <EmptyState title={t("noResults.title")} hint={t("noResults.hint")} />
      ) : (
        <DataList>
          {visible.map((a) => {
            const watched = a.expiries.some((e) => stateOf(e) !== "ok");
            return (
              <DataRow
                key={a.id}
                to={`/assets/${group}/${a.id}`}
                title={a.name}
                badge={<Badge variant="outline">{t(`kind.${a.kind}`)}</Badge>}
                meta={[a.identifier, a.holder ? t("holder", { name: a.holder.name }) : t("noHolder"), a.site ? a.site.name : t("yard")].filter(Boolean).join(" · ")}
                marked={watched}
                aside={
                  a.expiries.length > 0 ? (
                    <span className="flex flex-col items-end gap-1">
                      {[...a.expiries].sort((x, y) => x.on.localeCompare(y.on)).map((e) => (
                        <ExpiryLine key={e.id} expiry={e} name={t(`expires.${e.kind as "registration"}`)} />
                      ))}
                    </span>
                  ) : undefined
                }
              />
            );
          })}
        </DataList>
      )}
    </div>
  );
}
