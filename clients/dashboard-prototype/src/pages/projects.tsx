import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronRight, FolderKanban, Plus, Search } from "lucide-react";
import { Button, Input, cn } from "@trislabcompany/framework-ui";
import { EntityPageHeader } from "@/components/list";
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

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={FolderKanban} title={t("title")} description={<span aria-live="polite">{t("count", { count: visible.length })}</span>}>
        <Button size="lg" className="min-h-11 w-full sm:w-auto" onClick={() => setCreating(true)}>
          <Plus aria-hidden="true" />
          {t("new")}
        </Button>
      </EntityPageHeader>
      <NewProjectDialog open={creating} onOpenChange={setCreating} />

      <div className="space-y-3">
        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label={t("search.label")}
            placeholder={t("search.placeholder")}
            className="h-12 pl-10 text-base"
          />
        </div>
        <div role="group" aria-label={t("filter.label")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
          {FILTERS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={cn(
                "min-h-11 shrink-0 rounded-md border px-4 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                filter === value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border-strong bg-card text-foreground hover:bg-accent",
              )}
            >
              {value === "all" ? t("filter.all") : t(`status.${value}`)}
            </button>
          ))}
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-md border border-dashed border-border-strong px-6 py-12 text-center">
          <h2 className="font-display text-2xl font-semibold">{t("empty.title")}</h2>
          <p className="mt-1 text-muted-foreground">{t("empty.hint")}</p>
          <Button className="mt-4 min-h-11" onClick={() => setCreating(true)}>
            <Plus aria-hidden="true" />
            {t("new")}
          </Button>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-md border border-dashed border-border-strong px-6 py-12 text-center">
          <h2 className="font-display text-2xl font-semibold">{t("noResults.title")}</h2>
          <p className="mt-1 text-muted-foreground">{t("noResults.hint")}</p>
          <Button
            variant="outline"
            className="mt-4 min-h-11"
            onClick={() => {
              setQuery("");
              setFilter("all");
            }}
          >
            {t("noResults.clear")}
          </Button>
        </div>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {visible.map((project) => {
            const quote = latestQuote(project);
            const total = quote ? quoteExclVat(quote) : null;
            return (
              <li key={project.id}>
                <Link
                  to={`/projects/${project.id}`}
                  className="group flex items-center gap-4 px-1 py-4 hover:bg-surface-4/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring lg:px-3"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-display text-xl font-semibold leading-tight">{project.name}</span>
                      <StatusBadge status={project.status} />
                    </div>
                    <p className="text-base text-muted-foreground">
                      {project.client}
                      {project.address && <> · {project.address}</>}
                    </p>
                    {total !== null && (
                      <p className="text-base font-medium tabular-nums sm:hidden">
                        {money(total)} <span className="text-sm font-normal text-muted-foreground">{t("row.total")}</span>
                      </p>
                    )}
                    <NextStep project={project} />
                  </div>
                  <div className="hidden shrink-0 text-right sm:block">
                    {total === null ? (
                      <span className="text-sm text-muted-foreground">{t("row.noQuote")}</span>
                    ) : (
                      <>
                        <div className="font-display text-xl font-semibold tabular-nums">{money(total)}</div>
                        <div className="text-sm text-muted-foreground">{t("row.total")}</div>
                      </>
                    )}
                  </div>
                  <ChevronRight className="size-5 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
