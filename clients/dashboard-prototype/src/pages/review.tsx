import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { FileText, ScanSearch } from "lucide-react";
import { Button, cn } from "@trislabcompany/framework-ui";
import { BackLink } from "@/components/form-kit";
import { Pager } from "@/components/pager";
import { ReviewLine } from "@/components/review-line";
import { useFormat } from "@/hooks/use-format";
import { usePaged } from "@/lib/use-paged";
import { REVIEW_PAGES } from "@/mocks/review";
import { createQuote, decideLine, lineUnitPrice, linesToCheck, projectOf, useDb } from "@/mocks/store";
import { NotFoundPage } from "@/pages/not-found";

// Check the lines the product read from the investor's bill of quantities. The quote cannot be created while a line
// the product was unsure of, or could not price, has not been looked at: that rule is the point of this screen.
export function ReviewPage() {
  const { t } = useTranslation("review");
  const { price: money } = useFormat();
  const { projectId } = useParams();
  const navigate = useNavigate();
  const project = projectOf(useDb(), projectId);
  const lines = project?.reviewLines ?? [];

  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  // True once the quote is made: the lines are gone then, and the redirect below must not beat the move to the quote.
  const [leaving, setLeaving] = useState(false);
  const paged = usePaged(lines);

  if (!project) return <NotFoundPage />;
  // Nothing to check (any more): the quote has been made, or no bill of quantities has been added yet.
  if (!project.reviewLines && !leaving) return <Navigate to={`/quotes/projects/${project.id}`} replace />;

  const unresolved = linesToCheck(project);
  const priced = lines.filter((line) => lineUnitPrice(project, line) !== undefined);
  const total = priced.reduce((sum, line) => sum + line.quantity * (lineUnitPrice(project, line) ?? 0), 0);

  const firstToCheck = lines.find((line) => line.status !== "matched" && !project.decisions[line.id]);
  const selected = lines.find((line) => line.id === (selectedId ?? firstToCheck?.id ?? lines[0]?.id)) ?? lines[0];
  const pageLines = lines.filter((line) => line.page === selected?.page);

  // Focus, not only scroll: a keyboard user lands on the line, also when it is on another page of the list.
  const goToNext = () => {
    if (!paged.rows.some((line) => line.status !== "matched" && !project.decisions[line.id]) && firstToCheck) paged.pager.onPage(Math.floor(lines.indexOf(firstToCheck) / paged.size));
    setTimeout(() => document.querySelector<HTMLElement>("[data-needs-look] button")?.focus(), 0);
  };

  const create = () => {
    if (createQuote(project.id)) {
      setLeaving(true);
      toast.success(t("gate.created"));
      void navigate(`/quotes/projects/${project.id}/quote`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <BackLink to={`/quotes/projects/${project.id}`}>{t("back")}</BackLink>
        <h1 className="font-display text-3xl font-bold">{t("title")}</h1>
        <p className="text-base text-muted-foreground">{project.name}</p>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        {/* The investor's file: where the selected line was read. Desktop only; on a phone every line says its page. */}
        <section aria-labelledby="source" className="sticky top-8 hidden space-y-3 lg:block">
          <h2 id="source" className="font-display text-2xl font-semibold">
            {t("document.title")}
          </h2>
          <div aria-hidden="true" className="space-y-3 rounded-sm border border-border-strong bg-card p-5">
            <p className="flex items-center gap-2 border-b border-border pb-2 text-sm text-muted-foreground">
              <FileText className="size-4" />
              {t("document.page", { page: selected?.page ?? 1, pages: REVIEW_PAGES })}
            </p>
            {pageLines.map((line) => (
              <p
                key={line.id}
                className={cn("rounded-sm px-2 py-1 text-sm leading-snug", line.id === selected?.id && "mark-stroke font-medium")}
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
              {t("lines.summary", { matched: lines.length - unresolved, check: unresolved })}
            </p>
          </div>

          <ul className="border-t border-border">
            {paged.rows.map((line) => (
              <ReviewLine
                key={line.id}
                line={line}
                decision={project.decisions[line.id]}
                selected={line.id === selected?.id}
                onSelect={setSelectedId}
                onDecide={(id, decision) => decideLine(project.id, id, decision)}
              />
            ))}
          </ul>
          <Pager {...paged.pager} />

          {/* The gate: what the quote comes to, why it cannot be created yet, and the way to the next line. */}
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border-strong pt-4">
            <div className="min-w-0 flex-1 basis-64">
              <p id="gate-message" className="text-base font-medium" aria-live="polite">
                {unresolved > 0 ? t("gate.blocked", { count: unresolved }) : t("gate.ready")}
              </p>
              <p className="text-sm text-muted-foreground">{t("total.priced", { count: priced.length, all: lines.length })}</p>
            </div>
            <p className="font-display text-2xl font-semibold tabular-nums">
              <span className="mr-2 text-sm font-medium text-muted-foreground">{t("total.label")}</span>
              {money(total)}
            </p>
            <div className="flex w-full flex-col gap-3 sm:flex-row">
              <Button size="lg" className="min-h-11" disabled={unresolved > 0} aria-describedby="gate-message" onClick={create}>
                {t("gate.create")}
              </Button>
              {unresolved > 0 && (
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
