import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Plus, Users } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState, ListToolbar } from "@/components/list-kit";
import { useCrm, type CustomerKind } from "@/mocks/crm";
import { useDb } from "@/mocks/store";

type Filter = "all" | CustomerKind;
const FILTERS: Filter[] = ["all", "private", "company", "public"];

export function CustomersPage() {
  const { t } = useTranslation("crm");
  const { customers } = useCrm();
  const { projects } = useDb();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return customers.filter((c) => (filter === "all" || c.kind === filter) && (needle === "" || `${c.name} ${c.email} ${c.address}`.toLowerCase().includes(needle)));
  }, [customers, query, filter]);

  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to="/crm/customers/new">
        <Plus aria-hidden="true" />
        {t("new")}
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={Users} title={t("title")} description={<span aria-live="polite">{t("count", { count: visible.length })}</span>}>
        {add}
      </EntityPageHeader>
      <ListToolbar
        search={{ value: query, onChange: setQuery, label: t("search.label"), placeholder: t("search.placeholder") }}
        filter={{ value: filter, onChange: (v) => setFilter(v as Filter), label: t("filter.label"), options: FILTERS.map((f) => ({ id: f, label: f === "all" ? t("filter.all") : t(`kind.${f}`) })) }}
      />
      {customers.length === 0 ? (
        <EmptyState title={t("empty.title")} hint={t("empty.hint")} action={add} />
      ) : visible.length === 0 ? (
        <EmptyState title={t("noResults.title")} hint={t("noResults.hint")} />
      ) : (
        <DataList>
          {visible.map((c) => (
            <DataRow
              key={c.id}
              to={`/crm/customers/${c.id}`}
              title={c.name}
              badge={<Badge variant="outline">{t(`kind.${c.kind}`)}</Badge>}
              meta={`${c.address}${c.email ? ` · ${c.email}` : ""}`}
              aside={<span className="text-sm text-muted-foreground">{t("row.projects", { count: projects.filter((p) => p.customerId === c.id).length })}</span>}
            />
          ))}
        </DataList>
      )}
    </div>
  );
}
