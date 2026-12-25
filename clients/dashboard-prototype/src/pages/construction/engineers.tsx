import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ExternalLink, UserSearch } from "lucide-react";
import { Badge } from "@trislabcompany/framework-ui";
import { NativeSelect } from "@/components/controls";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState, ListToolbar } from "@/components/list-kit";
import { ENGINEER_FIELDS, ENGINEER_TITLES, EMPTY_QUERY, searchEngineers, type EngineerField, type EngineerTitle } from "@/mocks/engineers";

// The register of authorised engineers, to look a person up while filling in the site diary or a site: the designer, the
// person responsible for the works, the supervisor. The columns are those of the chamber's public directory.
export function EngineersPage() {
  const { t } = useTranslation("procurement");
  const [query, setQuery] = useState(EMPTY_QUERY);
  const found = searchEngineers(query);

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={UserSearch} title={t("engineers.title")} description={t("engineers.description")} />
      <ListToolbar search={{ value: query.text, onChange: (text) => setQuery({ ...query, text }), label: t("engineers.search.label"), placeholder: t("engineers.search.placeholder") }}>
        <NativeSelect aria-label={t("engineers.filter.title")} value={query.title} onChange={(e) => setQuery({ ...query, title: e.target.value as EngineerTitle | "all" })} className="w-full sm:w-auto sm:max-w-64">
          <option value="all">{t("engineers.filter.allTitles")}</option>
          {ENGINEER_TITLES.map((x) => (
            <option key={x} value={x}>
              {t(`engineers.title.${x}`)}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect aria-label={t("engineers.filter.field")} value={query.field} onChange={(e) => setQuery({ ...query, field: e.target.value as EngineerField | "all" })} className="w-full sm:w-auto sm:max-w-64">
          <option value="all">{t("engineers.filter.allFields")}</option>
          {ENGINEER_FIELDS.map((x) => (
            <option key={x} value={x}>
              {x} · {t(`engineers.field.${x}`)}
            </option>
          ))}
        </NativeSelect>
        <label className="flex min-h-[var(--control-h)] items-center gap-2 text-base font-medium">
          <input type="checkbox" checked={query.activeOnly} onChange={(e) => setQuery({ ...query, activeOnly: e.target.checked })} className="size-5 accent-primary" />
          {t("engineers.filter.activeOnly")}
        </label>
      </ListToolbar>
      {found.length === 0 ? (
        <EmptyState title={t("engineers.empty.title")} hint={t("engineers.empty.hint")} />
      ) : (
        <DataList>
          {found.map((x) => (
            <DataRow
              key={x.id}
              title={x.name}
              badge={
                <>
                  <Badge variant="outline">{x.number}</Badge>
                  <Badge variant={x.active ? "success" : "outline"}>{x.active ? t("engineers.status.active") : t("engineers.status.dormant")}</Badge>
                </>
              }
              meta={`${t(`engineers.title.${x.title}`)} · ${x.field} · ${t(`engineers.field.${x.field}`)}`}
              body={
                <span className="text-sm text-muted-foreground">
                  {x.company}, {x.city}. {x.speciality}
                </span>
              }
            />
          ))}
        </DataList>
      )}
      <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        {t("engineers.source")}
        <a href="https://www.izs.si/imenik/pooblasceni-inzenirji/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary-text hover:underline">
          {t("engineers.sourceName")}
          <ExternalLink className="size-4" aria-hidden="true" />
          <span className="sr-only">{t("engineers.opensNew")}</span>
        </a>
      </p>
    </div>
  );
}
