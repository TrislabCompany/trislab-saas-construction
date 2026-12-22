import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, FileText, Image, Plus, ScanSearch } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { NextStep } from "@/components/next-step";
import { StatusBadge } from "@/components/status-badge";
import { useFormat } from "@/hooks/use-format";
import { projectById } from "@/mocks/projects";
import { NotFoundPage } from "@/pages/not-found";

export function ProjectPage() {
  const { t } = useTranslation("projects");
  const { money, number, date } = useFormat();
  const { projectId } = useParams();
  const project = projectById(projectId);

  if (!project) return <NotFoundPage />;

  return (
    <div className="space-y-10">
      <div className="space-y-4">
        <Link
          to="/projects"
          className="inline-flex min-h-11 items-center gap-2 text-base font-medium text-primary-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
          {t("detail.back")}
        </Link>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="font-display text-4xl font-semibold tracking-tight">{project.name}</h1>
          <StatusBadge status={project.status} />
        </div>
        <dl className="grid gap-x-10 gap-y-2 text-base sm:grid-cols-2">
          <div>
            <dt className="text-sm text-muted-foreground">{t("detail.client")}</dt>
            <dd className="font-medium">{project.client}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">{t("detail.address")}</dt>
            <dd className="font-medium">{project.address}</dd>
          </div>
        </dl>
      </div>

      <section aria-labelledby="next-step" className="space-y-3 border-y border-border py-5">
        <h2 id="next-step" className="font-display text-2xl font-semibold">
          {t("detail.nextStep")}
        </h2>
        <NextStep project={project} />
        {project.next === "review" && (
          <div>
            <Button asChild size="lg" className="min-h-11 w-full sm:w-auto">
              <Link to={`/projects/${project.id}/review`}>
                <ScanSearch aria-hidden="true" />
                {t("detail.checkLines")}
              </Link>
            </Button>
          </div>
        )}
      </section>

      <section aria-labelledby="files" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="files" className="font-display text-2xl font-semibold">
            {t("detail.files")}
          </h2>
          <Button variant="outline" className="min-h-11">
            <Plus aria-hidden="true" />
            {t("detail.files.add")}
          </Button>
        </div>
        {project.files.length === 0 ? (
          <p className="text-muted-foreground">{t("detail.files.empty")}</p>
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {project.files.map((file) => (
              <li key={file.id} className="flex items-center gap-3 py-3">
                {file.name.endsWith(".jpg") ? (
                  <Image className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                ) : (
                  <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                )}
                <span className="min-w-0 flex-1 truncate text-base font-medium">{file.name}</span>
                <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                  {file.linesRead === null ? t("detail.files.size", { size: number(file.sizeKb) }) : t("detail.files.read", { count: file.linesRead })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {project.quotes.length > 0 && (
        <section aria-labelledby="quotes" className="space-y-3">
          <h2 id="quotes" className="font-display text-2xl font-semibold">
            {t("detail.quotes")}
          </h2>
          <ul className="divide-y divide-border border-y border-border">
            {project.quotes.map((quote) => (
              <li key={quote.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <span className="text-base font-medium">{t("detail.quotes.version", { number: quote.version })}</span>
                {quote.draft && <Badge variant="outline">{t("detail.quotes.draft")}</Badge>}
                <span className="ml-auto text-right tabular-nums">
                  <span className="font-display text-xl font-semibold">{money(quote.totalWithVat)}</span>
                  <span className="ml-2 text-sm text-muted-foreground">{t("detail.quotes.total")}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="hours" className="space-y-2">
          <h2 id="hours" className="font-display text-2xl font-semibold">
            {t("detail.hours")}
          </h2>
          <p className="text-base">
            {project.hoursThisMonth.people === 0
              ? t("detail.hours.none")
              : t("detail.hours.total", {
                  hours: number(project.hoursThisMonth.hours),
                  count: project.hoursThisMonth.people,
                })}
          </p>
        </section>
        <section aria-labelledby="diary" className="space-y-2">
          <h2 id="diary" className="font-display text-2xl font-semibold">
            {t("detail.diary")}
          </h2>
          <p className="text-base">
            {project.lastDiaryEntry === null ? t("detail.diary.none") : t("detail.diary.last", { date: date(project.lastDiaryEntry) })}
          </p>
        </section>
      </div>
    </div>
  );
}
