import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowLeft, CalendarCheck, CircleCheck, CircleX, FileText, FileUp, HardHat, Image, PencilLine, Plus, Receipt, Ruler, ScanSearch, Trash2, X } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { AddFileDialog } from "@/components/add-file-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { NextStep } from "@/components/next-step";
import { StatusBadge } from "@/components/status-badge";
import { useFormat } from "@/hooks/use-format";
import {
  answerQuote,
  deleteProject,
  latestQuote,
  nextStepOf,
  projectOf,
  quoteTotal,
  removeFile,
  reviseQuote,
  sendInvoice,
  startBuilding,
  today,
  useDb,
} from "@/mocks/store";
import { NotFoundPage } from "@/pages/not-found";

const linkClass =
  "inline-flex min-h-11 items-center gap-2 text-base font-medium text-primary-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export function ProjectPage() {
  const { t } = useTranslation("projects");
  const { money, number, date } = useFormat();
  const { projectId } = useParams();
  const navigate = useNavigate();
  const db = useDb();
  const project = projectOf(db, projectId);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!project) return <NotFoundPage />;

  const next = nextStepOf(project);
  const quote = latestQuote(project);
  const monthFrom = `${today().slice(0, 7)}-01`;
  const hours = db.hours.filter((h) => h.projectId === project.id && h.date >= monthFrom).reduce((sum, h) => sum + h.hours, 0);
  const lastDiary = db.diary.filter((d) => d.projectId === project.id).sort((a, b) => b.date.localeCompare(a.date))[0];

  return (
    <div className="space-y-10">
      <div className="space-y-4">
        <Link to="/projects" className={linkClass}>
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
            <dd className="font-medium">
              {project.client}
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
            <Button size="lg" className="min-h-11 w-full sm:w-auto" onClick={() => setAdding(true)}>
              <FileUp aria-hidden="true" />
              {t("action.addBill")}
            </Button>
          )}
          {next === "review" && (
            <Button asChild size="lg" className="min-h-11 w-full sm:w-auto">
              <Link to={`/projects/${project.id}/review`}>
                <ScanSearch aria-hidden="true" />
                {t("detail.checkLines")}
              </Link>
            </Button>
          )}
          {next === "send" && (
            <Button asChild size="lg" className="min-h-11 w-full sm:w-auto">
              <Link to={`/projects/${project.id}/quote`}>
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
                void navigate(`/projects/${project.id}/quote`);
              }}
            >
              <PencilLine aria-hidden="true" />
              {t("action.revise")}
            </Button>
          )}
          {next === "start" && (
            <Button
              size="lg"
              className="min-h-11 w-full sm:w-auto"
              onClick={() => {
                startBuilding(project.id);
                toast.success(t("toast.started"));
              }}
            >
              <CalendarCheck aria-hidden="true" />
              {t("action.start")}
            </Button>
          )}
          {next === "invoice" && (
            <Button
              size="lg"
              className="min-h-11 w-full sm:w-auto"
              onClick={() => {
                sendInvoice(project.id);
                toast.success(t("toast.invoiced"));
              }}
            >
              <Receipt aria-hidden="true" />
              {t("action.invoice")}
            </Button>
          )}
        </div>
      </section>

      <section aria-labelledby="files" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="files" className="font-display text-2xl font-semibold">
            {t("detail.files")}
          </h2>
          <Button variant="outline" className="min-h-11" onClick={() => setAdding(true)}>
            <Plus aria-hidden="true" />
            {t("detail.files.add")}
          </Button>
        </div>
        <AddFileDialog projectId={project.id} open={adding} onOpenChange={setAdding} />
        {project.files.length === 0 ? (
          <p className="text-muted-foreground">{t("detail.files.empty")}</p>
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {project.files.map((file) => {
              const Icon = file.kind === "photo" ? Image : file.kind === "drawing" ? Ruler : FileText;
              return (
                <li key={file.id} className="flex items-center gap-3 py-2">
                  <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-base font-medium">{file.name}</span>
                  <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                    {file.linesRead === null ? t("detail.files.size", { size: number(file.sizeKb) }) : t("detail.files.read", { count: file.linesRead })}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11 shrink-0"
                    aria-label={t("detail.files.remove", { name: file.name })}
                    onClick={() => {
                      removeFile(project.id, file.id);
                      toast(t("toast.fileRemoved", { name: file.name }));
                    }}
                  >
                    <X aria-hidden="true" />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {project.quotes.length > 0 && (
        <section aria-labelledby="quotes" className="space-y-3">
          <h2 id="quotes" className="font-display text-2xl font-semibold">
            {t("detail.quotes")}
          </h2>
          <ul className="divide-y divide-border border-y border-border">
            {[...project.quotes].reverse().map((q) => (
              <li key={q.id}>
                <Link
                  to={`/projects/${project.id}/quote?version=${q.version}`}
                  className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-surface-4/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                >
                  <span className="text-base font-medium">{t("detail.quotes.version", { number: q.version })}</span>
                  <Badge variant={q.status === "accepted" ? "success" : q.status === "sent" ? "info" : "outline"}>{t(`detail.quotes.${q.status}`)}</Badge>
                  <span className="ml-auto text-right tabular-nums">
                    <span className="font-display text-xl font-semibold">{money(quoteTotal(q))}</span>
                    <span className="ml-2 text-sm text-muted-foreground">{t("detail.quotes.total")}</span>
                  </span>
                </Link>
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
          <p className="text-base">{hours === 0 ? t("detail.hours.none") : t("detail.hours.total", { hours: number(hours) })}</p>
          <Link to={`/hours?project=${project.id}`} className={linkClass}>
            <HardHat className="size-5" aria-hidden="true" />
            {t("detail.hours.open")}
          </Link>
        </section>
        <section aria-labelledby="diary" className="space-y-2">
          <h2 id="diary" className="font-display text-2xl font-semibold">
            {t("detail.diary")}
          </h2>
          <p className="text-base">{lastDiary ? t("detail.diary.last", { date: date(lastDiary.date) }) : t("detail.diary.none")}</p>
          <Link to={`/diary?project=${project.id}`} className={linkClass}>
            <PencilLine className="size-5" aria-hidden="true" />
            {t("detail.diary.open")}
          </Link>
        </section>
      </div>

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
            void navigate("/projects");
          }}
        />
      </section>
    </div>
  );
}
