import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Plus, Truck, Wrench } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState, ListToolbar } from "@/components/list-kit";
import { useFormat } from "@/hooks/use-format";
import { GROUP_OF, daysToExpiry, useAssets, type AssetGroup } from "@/mocks/assets";

// The assets of the firm in two lists, the fleet (vehicles and machines) and the tools: who holds each, the site it is on,
// and the date it expires (registration, inspection, calibration). One that expires within a month, or has expired, is marked.
export function AssetsPage({ group }: { group: AssetGroup }) {
  const { t } = useTranslation("assets");
  const { date } = useFormat();
  const state = useAssets();
  const [query, setQuery] = useState("");
  const inGroup = state.assets.filter((a) => GROUP_OF[a.kind] === group);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return inGroup.filter((a) => needle === "" || `${a.name} ${a.identifier} ${a.holder?.name ?? ""} ${a.site?.name ?? ""}`.toLowerCase().includes(needle));
  }, [inGroup, query]);

  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to={`/assets/${group}/new`}>
        <Plus aria-hidden="true" />
        {t(`${group}.new`)}
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={group === "fleet" ? Truck : Wrench} title={t(`${group}.title`)} description={<span aria-live="polite">{t(`${group}.count`, { count: visible.length })}</span>}>
        {add}
      </EntityPageHeader>
      <ListToolbar search={{ value: query, onChange: setQuery, label: t("search.label"), placeholder: t("search.placeholder") }} />
      {inGroup.length === 0 ? (
        <EmptyState title={t(`${group}.empty.title`)} hint={t(`${group}.empty.hint`)} action={add} />
      ) : visible.length === 0 ? (
        <EmptyState title={t("noResults.title")} hint={t("noResults.hint")} />
      ) : (
        <DataList>
          {visible.map((a) => {
            const days = daysToExpiry(a);
            const soon = days !== null && days <= 30;
            return (
              <DataRow
                key={a.id}
                to={`/assets/${group}/${a.id}`}
                title={a.name}
                badge={<Badge variant="outline">{t(`kind.${a.kind}`)}</Badge>}
                meta={[a.identifier, a.holder ? t("holder", { name: a.holder.name }) : t("noHolder"), a.site?.name].filter(Boolean).join(" · ")}
                marked={soon}
                aside={
                  a.expiresOn ? (
                    <span className="text-sm">
                      <span className="block text-muted-foreground">{t(`expires.${a.expires}`)}</span>
                      <span className={soon ? "font-medium" : undefined}>{days !== null && days < 0 ? t("expired", { date: date(a.expiresOn) }) : date(a.expiresOn)}</span>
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
