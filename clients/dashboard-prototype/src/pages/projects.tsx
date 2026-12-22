import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronRight, Plus, Search } from "lucide-react";
import { Button, Input, cn } from "@trislabcompany/framework-ui";
import { NextStep } from "@/components/next-step";
import { StatusBadge } from "@/components/status-badge";
import { useFormat } from "@/hooks/use-format";
import { PROJECTS, type ProjectStatus } from "@/mocks/projects";

type Filter = "all" | ProjectStatus;
const FILTERS: Filter[] = ["all", "quoting", "sent", "accepted", "building", "invoiced"];

export function ProjectsPage() {
  const { t } = useTranslation("projects");
  const { money } = useFormat();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return PROJECTS.filter(
      (project) =>
        (filter === "all" || project.status === filter) &&
        (needle === "" || `${project.name} ${project.client} ${project.address}`.toLowerCase().includes(needle)),
    );
  }, [query, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="mt-1 text-base text-muted-foreground" aria-live="polite">
            {t("count", { count: visible.length })}
          </p>
        </div>
        <Button size="lg" className="min-h-11">
          <Plus aria-hidden="true" />
          {t("new")}
        </Button>
      </div>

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

      {visible.length === 0 ? (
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
          {visible.map((project) => (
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
                    {project.client} · {project.address}
                  </p>
                  {project.quoteTotal !== null && (
                    <p className="text-base font-medium tabular-nums sm:hidden">
                      {money(project.quoteTotal)} <span className="text-sm font-normal text-muted-foreground">{t("row.total")}</span>
                    </p>
                  )}
                  <NextStep project={project} />
                </div>
                <div className="hidden shrink-0 text-right sm:block">
                  {project.quoteTotal === null ? (
                    <span className="text-sm text-muted-foreground">{t("row.noQuote")}</span>
                  ) : (
                    <>
                      <div className="font-display text-xl font-semibold tabular-nums">{money(project.quoteTotal)}</div>
                      <div className="text-sm text-muted-foreground">{t("row.total")}</div>
                    </>
                  )}
                </div>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
