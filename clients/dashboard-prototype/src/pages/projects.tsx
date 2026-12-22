import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FolderKanban, Plus } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState, ListToolbar } from "@/components/list-kit";
import { NewProjectDialog } from "@/components/new-project-dialog";
import { NextStep } from "@/components/next-step";
import { StatusBadge } from "@/components/status-badge";
import { useFormat } from "@/hooks/use-format";
import { latestQuote, quoteExclVat, useDb, type ProjectStatus } from "@/mocks/store";

type Filter = "all" | ProjectStatus;
const FILTERS: Filter[] = ["all", "quoting", "sent", "declined", "accepted", "building", "invoiced"];

export function ProjectsPage() {
  const { t } = useTranslation("projects");
  const { money } = useFormat();
  const { projects } = useDb();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [creating, setCreating] = useState(false);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return projects.filter(
      (project) =>
        (filter === "all" || project.status === filter) &&
        (needle === "" || `${project.name} ${project.client} ${project.address}`.toLowerCase().includes(needle)),
    );
  }, [projects, query, filter]);

  const add = (
    <Button className="min-h-[var(--control-h)]" onClick={() => setCreating(true)}>
      <Plus aria-hidden="true" />
      {t("new")}
    </Button>
  );

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={FolderKanban} title={t("title")} description={<span aria-live="polite">{t("count", { count: visible.length })}</span>}>
        {add}
      </EntityPageHeader>
      <NewProjectDialog open={creating} onOpenChange={setCreating} />

      <ListToolbar
        search={{ value: query, onChange: setQuery, label: t("search.label"), placeholder: t("search.placeholder") }}
        filter={{
          value: filter,
          onChange: (value) => setFilter(value as Filter),
          label: t("filter.label"),
          options: FILTERS.map((value) => ({ id: value, label: value === "all" ? t("filter.all") : t(`status.${value}`) })),
        }}
      />

      {projects.length === 0 ? (
        <EmptyState title={t("empty.title")} hint={t("empty.hint")} action={add} />
      ) : visible.length === 0 ? (
        <EmptyState
          title={t("noResults.title")}
          hint={t("noResults.hint")}
          action={
            <Button
              variant="outline"
              className="min-h-[var(--control-h)]"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
            >
              {t("noResults.clear")}
            </Button>
          }
        />
      ) : (
        <DataList>
          {visible.map((project) => {
            const quote = latestQuote(project);
            const total = quote ? quoteExclVat(quote) : null;
            return (
              <DataRow
                key={project.id}
                to={`/projects/${project.id}`}
                title={project.name}
                badge={<StatusBadge status={project.status} />}
                meta={
                  <>
                    {project.client}
                    {project.address && <> · {project.address}</>}
                  </>
                }
                body={<NextStep project={project} />}
                aside={
                  total === null ? (
                    <span className="text-sm text-muted-foreground">{t("row.noQuote")}</span>
                  ) : (
                    <>
                      <div className="font-display text-xl font-semibold">{money(total)}</div>
                      <div className="text-sm text-muted-foreground">{t("row.total")}</div>
                    </>
                  )
                }
              />
            );
          })}
        </DataList>
      )}
    </div>
  );
}
