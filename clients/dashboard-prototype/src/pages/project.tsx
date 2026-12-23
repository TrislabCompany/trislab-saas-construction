import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { GLink as Link } from "@/components/gated";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { CalendarCheck, CircleCheck, CircleX, FileUp, PencilLine, Plus, Receipt, ScanSearch, Trash2 } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { BackLink } from "@/components/form-kit";
import { DataList, DataRow, RowAction } from "@/components/list-kit";
import { NextStep } from "@/components/next-step";
import { SiteStatusBadge } from "@/components/site-status-badge";
import { StatusBadge } from "@/components/status-badge";
import { useFormat } from "@/hooks/use-format";
import { useConstruction } from "@/mocks/construction";
import { invoicedPercent, useFinance } from "@/mocks/finance";
import { ChatTabs } from "@/components/chat-tabs";
import { ensureSiteChats } from "@/mocks/chat";
import { hoursOfSite, useHrm } from "@/mocks/hrm";
import {
  answerQuote,
  deleteProject,
  latestQuote,
  nextStepOf,
  projectOf,
  quoteTotal,
  removeFile,
  reviseQuote,
  useDb,
} from "@/mocks/store";
import { NotFoundPage } from "@/pages/not-found";

export function ProjectPage() {
  const { t } = useTranslation("projects");
  const { price: money, number, date } = useFormat();
  const { projectId } = useParams();
  const navigate = useNavigate();
  const db = useDb();
  const project = projectOf(db, projectId);
  const [deleting, setDeleting] = useState(false);
  const construction = useConstruction();
  const finance = useFinance();
  const hrm = useHrm();
  const { t: tChat } = useTranslation("chat");

  const siteOfProject = construction.sites.find((s) => s.projectId === project?.id);
  // Before the site exists the owners talk to the investor about the project: its default conversation.
  useEffect(() => {
    if (project && !siteOfProject) ensureSiteChats({ scope: project.id, name: project.name, customer: project.customerId ? { id: project.customerId, name: project.client } : null });
  }, [project, siteOfProject]);

  if (!project) return <NotFoundPage />;

  const next = nextStepOf(project);
  const quote = latestQuote(project);
  // What the other modules know of this project: the site made from the accepted quote, its hours, what is invoiced.
  const site = construction.sites.find((s) => s.projectId === project.id);
  const hours = site ? hoursOfSite(hrm, site.id).reduce((sum, h) => sum + h.hours, 0) : 0;
  const lastDiary = site ? construction.diary.filter((d) => d.siteId === site.id).sort((a, b) => b.date.localeCompare(a.date))[0] : undefined;
  const invoiced = invoicedPercent(finance, project.id);

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <BackLink to="/quotes/projects">{t("detail.back")}</BackLink>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="font-display text-3xl font-bold">{project.name}</h1>
          <StatusBadge status={project.status} />
        </div>
        <dl className="grid gap-x-10 gap-y-2 text-base sm:grid-cols-2">
          <div>
            <dt className="text-sm text-muted-foreground">{t("detail.client")}</dt>
            <dd className="font-medium">
              {project.customerId ? (
                <Link plain to={`/crm/customers/${project.customerId}`} className="text-primary-text hover:underline">
                  {project.client}
                </Link>
              ) : (
                project.client
              )}
              {project.clientEmail && <span className="block text-sm font-normal text-muted-foreground">{project.clientEmail}</span>}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">{t("detail.address")}</dt>
            <dd className="font-medium">{project.address || "–"}</dd>
          </div>
        </dl>
      </div>

      <section aria-labelledby="next-step" className="space-y-3 border-y border-border py-5">
        <h2 id="next-step" className="font-display text-2xl font-semibold">
          {t("detail.nextStep")}
        </h2>
        <NextStep project={project} />
        <div className="flex flex-wrap gap-3">
          {next === "files" && (
            <Button asChild size="lg" className="min-h-11 w-full sm:w-auto">
              <Link to={`/quotes/projects/${project.id}/files/new`}>
                <FileUp aria-hidden="true" />
                {t("action.addBill")}
              </Link>
            </Button>
          )}
          {next === "review" && (
            <Button asChild size="lg" className="min-h-11 w-full sm:w-auto">
              <Link to={`/quotes/projects/${project.id}/review`}>
                <ScanSearch aria-hidden="true" />
                {t("detail.checkLines")}
              </Link>
            </Button>
          )}
          {next === "send" && (
            <Button asChild size="lg" className="min-h-11 w-full sm:w-auto">
              <Link to={`/quotes/projects/${project.id}/quote`}>
                <PencilLine aria-hidden="true" />
                {t("action.openQuote")}
              </Link>
            </Button>
          )}
          {next === "waiting" && quote && (
            <>
              <Button
                size="lg"
                className="min-h-11"
                onClick={() => {
                  answerQuote(project.id, quote.id, "accepted");
                  toast.success(t("toast.accepted", { client: project.client }));
                }}
              >
                <CircleCheck aria-hidden="true" />
                {t("action.accepted")}
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="min-h-11"
                onClick={() => {
                  answerQuote(project.id, quote.id, "declined");
                  toast(t("toast.declined", { client: project.client }));
                }}
              >
                <CircleX aria-hidden="true" />
                {t("action.declined")}
              </Button>
            </>
          )}
          {next === "revise" && quote && (
            <Button
              size="lg"
              className="min-h-11 w-full sm:w-auto"
              onClick={() => {
                reviseQuote(project.id, quote.id);
                toast.success(t("toast.revised"));
                void navigate(`/quotes/projects/${project.id}/quote`);
              }}
            >
              <PencilLine aria-hidden="true" />
              {t("action.revise")}
            </Button>
          )}
          {next === "start" && site && (
            <Button asChild size="lg" className="min-h-11 w-full sm:w-auto">
              <Link to={`/construction/sites/${site.id}`}>
                <CalendarCheck aria-hidden="true" />
                {t("action.start")}
              </Link>
            </Button>
          )}
          {(next === "invoice" || next === "start") && (
            <Button asChild size="lg" variant={next === "invoice" ? "default" : "outline"} className="min-h-11 w-full sm:w-auto">
              <Link to={`/finance/invoices/new?project=${project.id}`}>
                <Receipt aria-hidden="true" />
                {t("action.invoice")}
              </Link>
            </Button>
          )}
        </div>
      </section>

      <section aria-labelledby="files" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="files" className="font-display text-2xl font-semibold">
            {t("detail.files")}
          </h2>
          <Button asChild variant="outline" className="min-h-11">
            <Link to={`/quotes/projects/${project.id}/files/new`}>
              <Plus aria-hidden="true" />
              {t("detail.files.add")}
            </Link>
          </Button>
        </div>
        {project.files.length === 0 ? (
          <p className="text-muted-foreground">{t("detail.files.empty")}</p>
        ) : (
          <DataList>
            {project.files.map((file) => (
              <DataRow
                key={file.id}
                title={file.name}
                meta={file.linesRead === null ? t("detail.files.size", { size: number(file.sizeKb) }) : t("detail.files.read", { count: file.linesRead })}
                actions={
                  <RowAction
                    label={t("detail.files.remove", { name: file.name })}
                    onClick={() => {
                      removeFile(project.id, file.id);
                      toast(t("toast.fileRemoved", { name: file.name }));
                    }}
                  >
                    <Trash2 aria-hidden="true" />
                  </RowAction>
                }
              />
            ))}
          </DataList>
        )}
      </section>

      {project.quotes.length > 0 && (
        <section aria-labelledby="quotes" className="space-y-3">
          <h2 id="quotes" className="font-display text-2xl font-semibold">
            {t("detail.quotes")}
          </h2>
          <DataList>
            {[...project.quotes].reverse().map((q) => (
              <DataRow
                key={q.id}
                to={`/quotes/projects/${project.id}/quote?version=${q.version}`}
                title={t("detail.quotes.version", { number: q.version })}
                badge={<Badge variant={q.status === "accepted" ? "success" : q.status === "sent" ? "info" : "outline"}>{t(`detail.quotes.${q.status}`)}</Badge>}
                aside={`${money(quoteTotal(q))} ${t("detail.quotes.total")}`}
              />
            ))}
          </DataList>
        </section>
      )}

      <div className="grid gap-10 lg:grid-cols-3">
        <section aria-labelledby="site" className="space-y-2">
          <h2 id="site" className="font-display text-2xl font-semibold">
            {t("detail.site")}
          </h2>
          {site ? (
            <>
              <SiteStatusBadge status={site.status} />
              <Link to={`/construction/sites/${site.id}`} className="text-link">
                {t("detail.site.open")}
              </Link>
            </>
          ) : (
            <p className="text-base">{t("detail.site.none")}</p>
          )}
        </section>
        <section aria-labelledby="hours" className="space-y-2">
          <h2 id="hours" className="font-display text-2xl font-semibold">
            {t("detail.hours")}
          </h2>
          <p className="text-base">{hours === 0 ? t("detail.hours.none") : t("detail.hours.total", { hours: number(hours) })}</p>
          <p className="text-base text-muted-foreground">{lastDiary ? t("detail.diary.last", { date: date(lastDiary.date) }) : t("detail.diary.none")}</p>
          {site && (
            <Link to={`/construction/diary?site=${site.id}`} className="text-link">
              {t("detail.diary.open")}
            </Link>
          )}
        </section>
        <section aria-labelledby="invoiced" className="space-y-2">
          <h2 id="invoiced" className="font-display text-2xl font-semibold">
            {t("detail.invoiced")}
          </h2>
          <p className="text-base">{t("detail.invoiced.percent", { percent: invoiced })}</p>
          <Link to="/finance/invoices" className="text-link">
            {t("detail.invoiced.open")}
          </Link>
        </section>
      </div>


      {/* Once the site exists the investor talks to the firm on the site page; before it, the talk is about the project. */}
      {!site && (
        <section aria-labelledby="project-chat" className="space-y-2">
          <h2 id="project-chat" className="font-display text-xl font-semibold">
            {tChat("investor.title", { site: project.name })}
          </h2>
          <ChatTabs scope={project.id} />
        </section>
      )}

      <section className="border-t border-border pt-6">
        <Button variant="outline" className="min-h-11 text-destructive" onClick={() => setDeleting(true)}>
          <Trash2 aria-hidden="true" />
          {t("action.delete")}
        </Button>
        <ConfirmDialog
          open={deleting}
          onOpenChange={setDeleting}
          title={t("delete.title", { name: project.name })}
          description={t("delete.hint")}
          confirmLabel={t("action.delete")}
          onConfirm={() => {
            deleteProject(project.id);
            toast(t("toast.deleted", { name: project.name }));
            void navigate("/quotes/projects");
          }}
        />
      </section>
    </div>
  );
}
