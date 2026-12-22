import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, FileText, ScanSearch } from "lucide-react";
import { Button, cn } from "@trislabcompany/framework-ui";
import { ReviewLine, type Decision } from "@/components/review-line";
import { useFormat } from "@/hooks/use-format";
import { projectById } from "@/mocks/projects";
import { REVIEW_LINES, REVIEW_PAGES } from "@/mocks/review";
import { NotFoundPage } from "@/pages/not-found";

// Check the lines the product read from the investor's bill of quantities. The quote cannot be created while a line
// the product was unsure of, or could not price, has not been looked at: that rule is the point of this screen.
export function ReviewPage() {
  const { t } = useTranslation("review");
  const { money } = useFormat();
  const { projectId } = useParams();
  const project = projectById(projectId);

  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [selectedId, setSelectedId] = useState(
    () => (REVIEW_LINES.find((line) => line.status !== "matched") ?? REVIEW_LINES[0]).id,
  );

  if (!project || project.next !== "review") return <NotFoundPage />;

  const unresolved = REVIEW_LINES.filter((line) => line.status !== "matched" && !decisions[line.id]);

  const priceOf = (id: string) => {
    const line = REVIEW_LINES.find((candidate) => candidate.id === id);
    if (!line) return undefined;
    return decisions[id]?.unitPrice ?? (line.status === "matched" ? line.match?.unitPrice : undefined);
  };
  const priced = REVIEW_LINES.filter((line) => priceOf(line.id) !== undefined);
  const total = priced.reduce((sum, line) => sum + line.quantity * (priceOf(line.id) ?? 0), 0);

  const selected = REVIEW_LINES.find((line) => line.id === selectedId) ?? REVIEW_LINES[0];
  const pageLines = REVIEW_LINES.filter((line) => line.page === selected.page);

  const decide = (id: string, decision: Decision) => setDecisions((current) => ({ ...current, [id]: decision }));
  // Focus, not only scroll: a keyboard user lands on the line.
  const goToNext = () => document.querySelector<HTMLElement>("[data-needs-look] button")?.focus();

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          to={`/projects/${project.id}`}
          className="inline-flex min-h-11 items-center gap-2 text-base font-medium text-primary-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
          {t("back")}
        </Link>
        <h1 className="font-display text-4xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-base text-muted-foreground">{project.name}</p>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        {/* The investor's file: where the selected line was read. Desktop only; on a phone every line says its page. */}
        <section aria-labelledby="source" className="sticky top-8 hidden space-y-3 lg:block">
          <h2 id="source" className="font-display text-2xl font-semibold">
            {t("document.title")}
          </h2>
          <div aria-hidden="true" className="space-y-3 rounded-sm border border-border-strong bg-card p-5 shadow-sm">
            <p className="flex items-center gap-2 border-b border-border pb-2 text-sm text-muted-foreground">
              <FileText className="size-4" />
              {t("document.page", { page: selected.page, pages: REVIEW_PAGES })}
            </p>
            {pageLines.map((line) => (
              <p
                key={line.id}
                className={cn("rounded-sm px-2 py-1 text-sm leading-snug", line.id === selected.id && "mark-stroke font-medium")}
              >
                <span className="mr-2 font-semibold tabular-nums">{line.number}</span>
                {line.description}
              </p>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">{t("document.preview")}</p>
        </section>

        <section aria-labelledby="lines" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="lines" className="font-display text-2xl font-semibold">
              {t("lines.title")}
            </h2>
            <p className="text-base text-muted-foreground" aria-live="polite">
              {t("lines.summary", { matched: REVIEW_LINES.length - unresolved.length, check: unresolved.length })}
            </p>
          </div>

          <ul className="border-t border-border">
            {REVIEW_LINES.map((line) => (
              <ReviewLine
                key={line.id}
                line={line}
                decision={decisions[line.id]}
                selected={line.id === selected.id}
                onSelect={setSelectedId}
                onDecide={decide}
              />
            ))}
          </ul>

          {/* The gate: what the quote comes to, why it cannot be created yet, and the way to the next line. */}
          <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t-2 border-foreground bg-background py-3 lg:bottom-0">
            <div className="min-w-0 flex-1 basis-64">
              <p id="gate-message" className="text-base font-medium" aria-live="polite">
                {unresolved.length > 0 ? t("gate.blocked", { count: unresolved.length }) : t("gate.ready")}
              </p>
              <p className="text-sm text-muted-foreground">{t("total.priced", { count: priced.length, all: REVIEW_LINES.length })}</p>
            </div>
            <p className="font-display text-2xl font-semibold tabular-nums">
              <span className="mr-2 text-sm font-medium text-muted-foreground">{t("total.label")}</span>
              {money(total)}
            </p>
            <div className="flex gap-3">
              <Button size="lg" className="min-h-11" disabled={unresolved.length > 0} aria-describedby="gate-message">
                {t("gate.create")}
              </Button>
              {unresolved.length > 0 && (
                <Button size="lg" variant="outline" className="min-h-11" onClick={goToNext}>
                  <ScanSearch aria-hidden="true" />
                  {t("gate.next")}
                </Button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
