import { useNavigate } from "react-router-dom";
import { GLink as Link } from "@/components/gated";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Check, Pencil, Play, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { DataList, DataRow, RowAction } from "@/components/list-kit";
import { useFormat } from "@/hooks/use-format";
import { deleteTask, isLate, setTaskStatus, useTasks, type Task, type TaskStatus } from "@/mocks/tasks";

/** One row of a task: what, for whom, where, by when, with the one button that moves it on. */
export function TaskRow({ task }: { task: Task }) {
  const { t } = useTranslation("construction");
  const { date } = useFormat();
  const navigate = useNavigate();
  const late = isLate(task);
  const next: TaskStatus | null = task.status === "open" ? "doing" : task.status === "doing" ? "done" : null;
  const meta = [task.assignee?.name ?? t("tasks.everyone"), task.site?.name, task.due ? t("tasks.dueOn", { date: date(task.due) }) : null].filter(Boolean).join(" · ");
  return (
    <DataRow
      title={task.title}
      badge={
        <>
          <Badge variant={task.status === "done" ? "success" : task.status === "doing" ? "brand" : "outline"}>{t(`tasks.status.${task.status}`)}</Badge>
          {task.priority === "high" && task.status !== "done" && <Badge variant="outline">{t("tasks.priority.high")}</Badge>}
          {late && <Badge variant="outline">{t("tasks.late")}</Badge>}
        </>
      }
      meta={meta}
      body={task.note ? <p className="text-base">{task.note}</p> : undefined}
      marked={late}
      actions={
        <>
          {next ? (
            <RowAction
              label={t(next === "doing" ? "tasks.start" : "tasks.finish", { name: task.title })}
              onClick={() => {
                setTaskStatus(task.id, next);
                toast.success(t(next === "doing" ? "tasks.started" : "tasks.finished", { name: task.title }));
              }}
            >
              {next === "doing" ? <Play aria-hidden="true" /> : <Check aria-hidden="true" />}
            </RowAction>
          ) : (
            <RowAction
              label={t("tasks.reopen", { name: task.title })}
              onClick={() => {
                setTaskStatus(task.id, "open");
                toast(t("tasks.reopened", { name: task.title }));
              }}
            >
              <RotateCcw aria-hidden="true" />
            </RowAction>
          )}
          <RowAction label={t("tasks.edit", { name: task.title })} onClick={() => void navigate(`/construction/tasks/${task.id}`)}>
            <Pencil aria-hidden="true" />
          </RowAction>
          <RowAction
            label={t("tasks.remove", { name: task.title })}
            onClick={() => {
              deleteTask(task.id);
              toast(t("tasks.removed", { name: task.title }));
            }}
          >
            <Trash2 aria-hidden="true" />
          </RowAction>
        </>
      }
    />
  );
}

/** The open tasks of one site or one person, on the page of that site or person, with a link to add one for them. */
export function TasksPanel({ siteId, workerId }: { siteId?: string; workerId?: string }) {
  const { t } = useTranslation("construction");
  const { tasks } = useTasks();
  const own = tasks.filter((x) => (siteId ? x.site?.id === siteId : x.assignee?.id === workerId)).filter((x) => x.status !== "done");
  const query = siteId ? `?site=${siteId}` : `?assignee=${workerId}`;
  return (
    <section aria-labelledby="tasks-panel" className="space-y-3 rounded-md border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="tasks-panel" className="font-display text-xl font-semibold">
          {t("tasks.panel")}
        </h2>
        <Button asChild variant="outline" className="min-h-[var(--control-h)]">
          <Link to={`/construction/tasks/new${query}`}>
            <Plus aria-hidden="true" />
            {t("tasks.new")}
          </Link>
        </Button>
      </div>
      {own.length === 0 ? (
        <p className="text-base text-muted-foreground">{t("tasks.panelEmpty")}</p>
      ) : (
        <DataList>
          {own.map((x) => (
            <TaskRow key={x.id} task={x} />
          ))}
        </DataList>
      )}
    </section>
  );
}
